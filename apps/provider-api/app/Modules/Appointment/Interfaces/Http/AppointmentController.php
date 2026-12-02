<?php

declare(strict_types=1);

namespace App\Modules\Appointment\Interfaces\Http;

use App\Http\Controllers\Controller;
use App\Modules\Appointment\Infrastructure\Persistence\AppointmentModel;
use App\Modules\Staff\Infrastructure\Persistence\DoctorModel;
use App\Modules\Staff\Infrastructure\Persistence\DoctorScheduleModel;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class AppointmentController extends Controller
{
    public function status(): JsonResponse
    {
        return response()->json([
            'module' => 'Appointment',
            'status' => 'operational',
            'total_appointments' => AppointmentModel::count(),
        ]);
    }

    /**
     * Public endpoint: returns taken slot times for a doctor on a given date.
     */
    public function bookedSlots(Request $request): JsonResponse
    {
        $doctorName = trim((string) $request->query('doctor_name', ''));
        $date = trim((string) $request->query('appointment_date', ''));

        if ($doctorName === '' || $date === '') {
            return response()->json([
                'booked_slots' => [],
                'available_slots' => [],
                'day_of_week' => null,
                'next_token_serial' => 'TK-01',
                'total_booked' => 0,
            ]);
        }

        $activeRows = AppointmentModel::query()
            ->where('doctor_name', $doctorName)
            ->whereDate('appointment_date', $date)
            ->whereNotIn('status', ['Cancelled', 'Cancel'])
            ->get(['slot_time', 'token_serial']);

        $totalCount = AppointmentModel::query()
            ->where('doctor_name', $doctorName)
            ->whereDate('appointment_date', $date)
            ->count();

        $nextSerialNumber = $totalCount + 1;
        $nextToken = 'TK-' . str_pad((string) $nextSerialNumber, 2, '0', STR_PAD_LEFT);

        $dayOfWeek = null;
        try {
            $dayOfWeek = Carbon::parse($date)->format('l');
        } catch (\Throwable) {
            $dayOfWeek = null;
        }

        $availableSlots = [];
        $doctor = DoctorModel::query()->where('name', $doctorName)->first();
        if ($doctor && $dayOfWeek) {
            $schedules = DoctorScheduleModel::query()
                ->where('doctor_id', $doctor->id)
                ->where('day_of_week', $dayOfWeek)
                ->where('status', 'Active')
                ->orderBy('id')
                ->get();

            foreach ($schedules as $schedule) {
                foreach ($schedule->generateTimeSlots() as $slot) {
                    if (! in_array($slot, $availableSlots, true)) {
                        $availableSlots[] = $slot;
                    }
                }
            }
        }

        return response()->json([
            'doctor_name' => $doctorName,
            'appointment_date' => $date,
            'day_of_week' => $dayOfWeek,
            'available_slots' => $availableSlots,
            'booked_slots' => $activeRows->pluck('slot_time')->values(),
            'next_token_serial' => $nextToken,
            'total_booked' => $activeRows->count(),
        ]);
    }

    /**
     * Public endpoint: book an appointment and issue a unique Ticket + sequential Doctor Token.
     */
    public function bookPublic(Request $request): JsonResponse
    {
        $validated = $this->validateBookingPayload($request, isAuthenticated: false);

        $appointment = $this->createAppointmentWithTicket($validated, $request->user()?->id);

        return response()->json([
            'message' => 'Appointment booked and ticket issued successfully.',
            'appointment' => $appointment,
        ], 201);
    }

    /**
     * Public endpoint: lookup a single ticket by ticket_no or phone.
     */
    public function lookupTicket(Request $request, ?string $ticketNo = null): JsonResponse
    {
        $query = trim((string) ($ticketNo ?? $request->query('query', $request->query('ticket_no', ''))));
        $phone = trim((string) $request->query('phone', ''));

        if ($query === '' && $phone === '') {
            return response()->json(['message' => 'Please provide a ticket number or phone number.'], 422);
        }

        $builder = AppointmentModel::query();

        if ($query !== '') {
            $normalized = strtoupper($query);
            $builder->where(function ($q) use ($normalized, $query) {
                $q->whereRaw('UPPER(ticket_no) = ?', [$normalized])
                    ->orWhere('phone', 'like', '%' . $query . '%');
            });
        } elseif ($phone !== '') {
            $builder->where('phone', 'like', '%' . $phone . '%');
        }

        $matches = $builder->orderByDesc('appointment_date')
            ->orderByDesc('id')
            ->limit(10)
            ->get();

        if ($matches->isEmpty()) {
            return response()->json(['message' => 'No appointment ticket found matching your query.'], 404);
        }

        return response()->json([
            'appointment' => $matches->first(),
            'matches' => $matches,
        ]);
    }

    /**
     * Authenticated endpoint: list appointments with role-friendly filters.
     */
    public function index(Request $request): JsonResponse
    {
        $query = $this->accessibleAppointments($request);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('ticket_no', 'ilike', "%{$search}%")
                    ->orWhere('token_serial', 'ilike', "%{$search}%")
                    ->orWhere('patient_name', 'ilike', "%{$search}%")
                    ->orWhere('patient_uhid', 'ilike', "%{$search}%")
                    ->orWhere('phone', 'ilike', "%{$search}%")
                    ->orWhere('doctor_name', 'ilike', "%{$search}%")
                    ->orWhere('department', 'ilike', "%{$search}%");
            });
        }

        if ($doctor = trim((string) $request->query('doctor_name', ''))) {
            if (strtolower($doctor) !== 'all') {
                $query->where('doctor_name', $doctor);
            }
        }

        if ($branch = trim((string) $request->query('branch_name', ''))) {
            if (strtolower($branch) !== 'all') {
                $query->where('branch_name', $branch);
            }
        }

        if ($status = trim((string) $request->query('status', ''))) {
            if (strtolower($status) !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($date = trim((string) $request->query('date', ''))) {
            $query->whereDate('appointment_date', $date);
        }

        $today = now()->toDateString();
        $tab = strtolower(trim((string) $request->query('tab', 'all')));
        if ($tab === 'today') {
            $query->whereDate('appointment_date', $today);
        } elseif ($tab === 'upcoming') {
            $query->whereDate('appointment_date', '>', $today);
        } elseif ($tab === 'past') {
            $query->whereDate('appointment_date', '<', $today);
        }

        $appointments = $query
            ->orderByDesc('appointment_date')
            ->orderBy('token_serial')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'appointments' => $appointments,
            'summary' => $this->buildSummary($appointments),
        ]);
    }

    /**
     * Authenticated endpoint for Doctor Workstation.
     */
    public function doctorIndex(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = AppointmentModel::query();

        $doctorFilter = trim((string) $request->query('doctor_name', ''));
        $doctor = null;
        if ($user->role === 'doctor') {
            $doctor = DoctorModel::where('user_id', $user->id)->firstOrFail();
            $query = $this->doctorAppointments($doctor);
        }
        if ($doctorFilter !== '' && strtolower($doctorFilter) !== 'all') {
            $query->where('doctor_name', $doctorFilter);
        }

        if ($date = trim((string) $request->query('date', ''))) {
            $query->whereDate('appointment_date', $date);
        }

        $appointments = $query
            ->orderByDesc('appointment_date')
            ->orderBy('token_serial')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'doctor' => $doctor?->only(['staff_id', 'name', 'department', 'designation', 'chamber_room', 'bmdc_number', 'opd_fee', 'video_fee', 'branches']),
            'appointments' => $appointments,
            'summary' => $this->buildSummary($appointments),
        ]);
    }

    private function accessibleAppointments(Request $request): \Illuminate\Database\Eloquent\Builder
    {
        if ($request->user()->role !== 'doctor') {
            return AppointmentModel::query();
        }
        return $this->doctorAppointments(DoctorModel::where('user_id', $request->user()->id)->firstOrFail());
    }

    private function doctorAppointments(DoctorModel $doctor): \Illuminate\Database\Eloquent\Builder
    {
        $uniqueName = !DoctorModel::where('name', $doctor->name)->where('id', '!=', $doctor->id)->exists();
        return AppointmentModel::query()->where(function ($q) use ($doctor, $uniqueName) {
            $q->where('doctor_staff_id', $doctor->staff_id);
            if ($uniqueName) {
                $q->orWhere(fn ($legacy) => $legacy->whereNull('doctor_staff_id')->where('doctor_name', $doctor->name));
            }
        });
    }

    public function callNext(Request $request): JsonResponse
    {
        $validated = $request->validate(['next_id' => ['required', 'integer']]);
        $changes = DB::transaction(function () use ($request, $validated) {
            $doctor = DoctorModel::where('user_id', $request->user()->id)->lockForUpdate()->firstOrFail();
            $queue = $this->doctorAppointments($doctor)->whereDate('appointment_date', now('Asia/Dhaka')->toDateString());
            $next = (clone $queue)->whereIn('status', ['Waiting', 'Calling', 'Checked In'])->orderByRaw('length(token_serial)')->orderBy('token_serial')->orderBy('id')->lockForUpdate()->first();
            abort_unless($next, 409, 'No patients are waiting.');
            abort_unless($next->id === (int) $validated['next_id'], 409, 'The queue has changed. Please refresh.');
            $changed = (clone $queue)->whereIn('status', ['In Chamber', 'In Consultation'])->lockForUpdate()->get();
            foreach ($changed as $current) {
                $current->update(['status' => 'Completed']);
            }
            $next->update(['status' => 'In Chamber']);
            return $changed->push($next);
        });
        return response()->json(['appointments' => $changes]);
    }

    /**
     * Authenticated endpoint for Patient Portal.
     */
    public function patientIndex(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = AppointmentModel::query();

        if ($user && $user->role === 'patient') {
            $query->where(function ($q) use ($user) {
                $q->where('patient_user_id', $user->id)
                    ->orWhere('patient_name', $user->name);
                if (!empty($user->phone)) {
                    $q->orWhere('phone', $user->phone);
                }
            });
        }

        $appointments = $query
            ->orderByDesc('appointment_date')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'appointments' => $appointments,
            'summary' => $this->buildSummary($appointments),
        ]);
    }

    /**
     * Authenticated endpoint: create appointment from Patient, Doctor, Reception, or Superadmin portal.
     */
    public function store(Request $request): JsonResponse
    {
        if ($request->user()->role === 'doctor') {
            $doctor = DoctorModel::where('user_id', $request->user()->id)->firstOrFail();
            $request->merge(['doctor_name' => $doctor->name, 'department' => $doctor->department, 'doctor_staff_id' => $doctor->staff_id]);
        }
        $validated = $this->validateBookingPayload($request, isAuthenticated: true);
        $user = $request->user();
        $patientUserId = $validated['patient_user_id'] ?? ($user && $user->role === 'patient' ? $user->id : null);

        $appointment = $this->createAppointmentWithTicket($validated, $patientUserId);

        return response()->json([
            'message' => 'Appointment created and ticket generated.',
            'appointment' => $appointment,
        ], 201);
    }

    /**
     * Authenticated endpoint: update appointment status, priority, or payment_status.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $appointment = $this->accessibleAppointments($request)->find($id);
        if (!$appointment) {
            return response()->json(['message' => 'Appointment not found.'], 404);
        }

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:Pending,Approved,Waiting,Calling,In Chamber,In Consultation,In Diagnostics,Hold,Checked In,Completed,Cancelled,Cancel'],
            'is_present' => ['sometimes', 'boolean'],
            'priority' => ['sometimes', 'string', 'in:Normal,Urgent,Very Urgent,Emergency,Low'],
            'token_serial' => ['sometimes', 'string', 'max:20'],
            'fee_amount' => ['sometimes', 'numeric', 'min:0'],
            'paid_amount' => ['sometimes', 'numeric', 'min:0'],
            'payment_status' => ['sometimes', 'string', 'in:Paid,Pending,Partial,Free'],
            'payment_method' => ['sometimes', 'nullable', 'string', 'max:30'],
            'payment_reference' => ['sometimes', 'nullable', 'string', 'max:80'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'bp' => ['sometimes', 'nullable', 'string', 'max:30'],
            'weight' => ['sometimes', 'nullable', 'string', 'max:30'],
            'pulse' => ['sometimes', 'nullable', 'string', 'max:30'],
            'temperature' => ['sometimes', 'nullable', 'string', 'max:30'],
            'spo2' => ['sometimes', 'nullable', 'string', 'max:30'],
            'initial_complaints' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);

        if (isset($validated['status']) && $validated['status'] === 'Cancel') {
            $validated['status'] = 'Cancelled';
        }
        if (isset($validated['status']) && in_array($validated['status'], ['Checked In', 'Waiting', 'In Chamber', 'In Consultation'], true) && ! array_key_exists('is_present', $validated)) {
            $validated['is_present'] = true;
        }

        $appointment->fill($validated);

        if (isset($validated['payment_status'])) {
            if ($validated['payment_status'] === 'Paid') {
                if (! array_key_exists('paid_amount', $validated)) {
                    $appointment->paid_amount = $appointment->fee_amount;
                }
                $appointment->collected_at = $appointment->collected_at ?? now();
            } elseif ($validated['payment_status'] === 'Partial') {
                $appointment->collected_at = $appointment->collected_at ?? now();
            } else {
                if (! array_key_exists('paid_amount', $validated)) {
                    $appointment->paid_amount = 0;
                }
                $appointment->collected_at = null;
                $appointment->payment_reference = null;
            }
        }

        $appointment->save();

        return response()->json([
            'message' => 'Appointment updated.',
            'appointment' => $appointment->fresh(),
        ]);
    }

    /**
     * Authenticated endpoint: delete appointment record.
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $appointment = $this->accessibleAppointments($request)->find($id);
        if (!$appointment) {
            return response()->json(['message' => 'Appointment not found.'], 404);
        }

        $appointment->delete();

        return response()->json([
            'message' => 'Appointment deleted.',
        ]);
    }

    private function validateBookingPayload(Request $request, bool $isAuthenticated): array
    {
        return $request->validate([
            'patient_user_id' => ['nullable', 'integer'],
            'patient_uhid' => ['nullable', 'string', 'max:40'],
            'patient_name' => ['required', 'string', 'min:2', 'max:120'],
            'phone' => ['required', 'string', 'min:6', 'max:30'],
            'gender' => ['nullable', 'string', 'max:20'],
            'age' => ['nullable', 'integer', 'min:0', 'max:130'],
            'visit_type' => ['nullable', 'string', 'max:40'],
            'branch_name' => ['nullable', 'string', 'max:120'],
            'department' => ['required', 'string', 'max:120'],
            'doctor_name' => ['required', 'string', 'max:120'],
            'doctor_staff_id' => ['nullable', 'string', 'max:40'],
            'chamber_room' => ['nullable', 'string', 'max:60'],
            'appointment_date' => ['required', 'date'],
            'slot_time' => ['required', 'string', 'max:40'],
            'priority' => ['nullable', 'string', 'in:Normal,Urgent,Very Urgent,Emergency,Low'],
            'source' => ['nullable', 'string', 'max:30'],
            'fee_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_status' => ['nullable', 'string', 'in:Paid,Pending,Free'],
            'status' => $isAuthenticated
                ? ['nullable', 'string', 'in:Pending,Approved,Waiting,Calling,In Chamber,In Consultation,Completed,Cancelled']
                : ['nullable', 'string', 'in:Pending,Approved'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);
    }

    private function createAppointmentWithTicket(array $data, ?int $patientUserId): AppointmentModel
    {
        return DB::transaction(function () use ($data, $patientUserId): AppointmentModel {
            $doctorName = trim((string) $data['doctor_name']);
            $appointmentDate = date('Y-m-d', strtotime((string) $data['appointment_date']));
            $slotTime = trim((string) $data['slot_time']);

            // Lock existing rows for this doctor + date so token_serial & slot check are atomic
            $existingForDoctorDay = AppointmentModel::query()
                ->where('doctor_name', $doctorName)
                ->whereDate('appointment_date', $appointmentDate)
                ->lockForUpdate()
                ->get(['id', 'slot_time', 'status', 'token_serial']);

            $slotTaken = $existingForDoctorDay->first(function (AppointmentModel $row) use ($slotTime): bool {
                return strcasecmp((string) $row->slot_time, $slotTime) === 0
                    && !in_array($row->status, ['Cancelled', 'Cancel'], true);
            });

            if ($slotTaken !== null) {
                throw ValidationException::withMessages([
                    'slot_time' => ["The {$slotTime} slot for {$doctorName} on {$appointmentDate} is already booked. Please select another slot."],
                ]);
            }

            $nextSerial = $existingForDoctorDay->count() + 1;
            $tokenSerial = 'TK-' . str_pad((string) $nextSerial, 2, '0', STR_PAD_LEFT);
            $ticketNo = $this->generateUniqueTicketNo($appointmentDate);

            $chamberRoom = $data['chamber_room'] ?? (
                ($data['visit_type'] ?? 'In-Person OPD') === 'Video Teleconsult'
                    ? 'Tele-OPD Virtual Room'
                    : 'OPD Chamber 302'
            );

            return AppointmentModel::create([
                'ticket_no' => $ticketNo,
                'token_serial' => $tokenSerial,
                'patient_user_id' => $patientUserId,
                'patient_uhid' => $data['patient_uhid'] ?? ('UHID-' . date('Y') . '-' . random_int(1000, 9999)),
                'patient_name' => trim((string) $data['patient_name']),
                'phone' => trim((string) $data['phone']),
                'gender' => $data['gender'] ?? null,
                'age' => $data['age'] ?? null,
                'visit_type' => $data['visit_type'] ?? 'In-Person OPD',
                'branch_name' => $data['branch_name'] ?? 'Dhaka Main Campus',
                'department' => trim((string) $data['department']),
                'doctor_name' => $doctorName,
                'doctor_staff_id' => $data['doctor_staff_id'] ?? null,
                'chamber_room' => $chamberRoom,
                'appointment_date' => $appointmentDate,
                'slot_time' => $slotTime,
                'priority' => $data['priority'] ?? 'Normal',
                'source' => $data['source'] ?? 'Online',
                'fee_amount' => $data['fee_amount'] ?? 1200,
                'payment_status' => $data['payment_status'] ?? 'Pending',
                'status' => $data['status'] ?? 'Approved',
                'notes' => $data['notes'] ?? null,
            ]);
        });
    }

    private function generateUniqueTicketNo(string $appointmentDate): string
    {
        $dateCompact = str_replace('-', '', $appointmentDate);

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $suffix = strtoupper(Str::random(4));
            $candidate = "APT-{$dateCompact}-{$suffix}";
            if (!AppointmentModel::where('ticket_no', $candidate)->exists()) {
                return $candidate;
            }
        }

        return 'APT-' . $dateCompact . '-' . strtoupper(Str::random(6));
    }

    private function buildSummary($appointments): array
    {
        $today = now()->toDateString();

        return [
            'total' => $appointments->count(),
            'today' => $appointments->filter(fn ($a) => (string) $a->appointment_date?->format('Y-m-d') === $today)->count(),
            'approved' => $appointments->where('status', 'Approved')->count(),
            'waiting' => $appointments->whereIn('status', ['Waiting', 'Calling', 'In Chamber', 'In Consultation'])->count(),
            'pending' => $appointments->where('status', 'Pending')->count(),
            'completed' => $appointments->where('status', 'Completed')->count(),
            'cancelled' => $appointments->whereIn('status', ['Cancelled', 'Cancel'])->count(),
        ];
    }
}
