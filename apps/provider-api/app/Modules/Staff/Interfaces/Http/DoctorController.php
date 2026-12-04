<?php

declare(strict_types=1);

namespace App\Modules\Staff\Interfaces\Http;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Appointment\Infrastructure\Persistence\AppointmentModel;
use App\Modules\Staff\Infrastructure\Persistence\DoctorModel;
use App\Modules\Staff\Infrastructure\Persistence\DoctorScheduleModel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

final class DoctorController extends Controller
{
    /**
     * Public endpoint: returns active doctors for landing page & online appointment booking.
     */
    public function publicList(Request $request): JsonResponse
    {
        $query = DoctorModel::query()
            ->where('status', 'Active')
            ->where('verification_status', 'Verified');

        if ($department = trim((string) $request->query('department', ''))) {
            $query->where('department', $department);
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'ilike', "%{$search}%")
                    ->orWhere('title', 'ilike', "%{$search}%")
                    ->orWhere('department', 'ilike', "%{$search}%");
            });
        }

        $doctors = $query
            ->with(['schedules' => function ($q): void {
                $q->where('status', 'Active')->orderBy('id');
            }])
            ->orderBy('department')
            ->orderBy('name')
            ->get()
            ->makeHidden(['bmdc_number', 'qualification', 'institution', 'graduation_year']);

        return response()->json([
            'doctors' => $doctors,
            'grouped_by_department' => $doctors->groupBy('department'),
        ]);
    }

    /**
     * Authenticated endpoint: list all doctors with linked Doctor Portal account metadata.
     */
    public function index(Request $request): JsonResponse
    {
        $query = DoctorModel::query()->with('user:id,email,role,status')
            ->select('doctors.*')->addSelect(['has_documents' => DB::table('doctor_documents')
                ->selectRaw('1')->whereColumn('doctor_id', 'doctors.id')->limit(1)]);

        if ($department = trim((string) $request->query('department', ''))) {
            if (strtolower($department) !== 'all') {
                $query->where('department', $department);
            }
        }

        if ($status = trim((string) $request->query('status', ''))) {
            if (strtolower($status) !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'ilike', "%{$search}%")
                    ->orWhere('staff_id', 'ilike', "%{$search}%")
                    ->orWhere('email', 'ilike', "%{$search}%")
                    ->orWhere('department', 'ilike', "%{$search}%");
            });
        }

        $doctors = $query->orderByDesc('id')->get();

        return response()->json([
            'doctors' => $doctors,
            'summary' => [
                'total' => $doctors->count(),
                'active' => $doctors->where('status', 'Active')->count(),
                'on_leave' => $doctors->where('status', 'On Leave')->count(),
                'pending_verification' => $doctors->where('verification_status', 'Pending')->count(),
                'with_accounts' => $doctors->filter(fn ($d) => $d->user_id !== null)->count(),
            ],
        ]);
    }

    /**
     * Public endpoint: Doctor self-registration (pending Admin verification before login & listing).
     */
    public function publicRegister(Request $request): JsonResponse
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }

        if (is_string($request->input('bmdc_number'))) {
            $request->merge(['bmdc_number' => strtoupper(trim($request->input('bmdc_number')))]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'title' => ['nullable', 'string', 'max:160'],
            'designation' => ['required', 'string', 'max:60'],
            'department' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:doctors,email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6', 'max:100'],
            'bmdc_certificate' => ['required', 'file', 'mimetypes:application/pdf,image/jpeg,image/png', 'max:2048'],
            'degree_certificate' => ['required', 'file', 'mimetypes:application/pdf,image/jpeg,image/png', 'max:2048'],
            'bmdc_number' => ['required', 'string', 'max:50', 'unique:doctors,bmdc_number'],
            'qualification' => ['required', 'string', 'max:120'],
            'institution' => ['required', 'string', 'max:160'],
            'graduation_year' => ['required', 'integer', 'between:1900,' . now()->year],
            'phone' => ['required', 'string', 'max:40'],
            'chamber_room' => ['nullable', 'string', 'max:80'],
            'opd_fee' => ['nullable', 'numeric', 'min:0'],
            'video_fee' => ['nullable', 'numeric', 'min:0'],
            'experience_years' => ['required', 'integer', 'min:0', 'max:70'],
        ]);

        $doctor = DB::transaction(function () use ($validated): DoctorModel {
            $deptCode = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $validated['department']) ?: 'DOC', 0, 4));
            $staffId = 'DOC-' . $deptCode . '-' . bin2hex(random_bytes(8));

            $user = User::create([
                'name' => trim($validated['name']),
                'email' => strtolower(trim($validated['email'])),
                'password' => Hash::make($validated['password']),
                'role' => 'doctor',
                'status' => 'pending',
                'phone' => $validated['phone'] ?? null,
                'email_verified_at' => null,
            ]);

            $doctor = DoctorModel::create([
                'user_id' => $user->id,
                'staff_id' => $staffId,
                'name' => trim($validated['name']),
                'title' => $validated['title'] ?? ($validated['designation'] ?? 'Consultant') . ', ' . $validated['department'],
                'designation' => $validated['designation'] ?? 'Consultant',
                'department' => trim($validated['department']),
                'email' => strtolower(trim($validated['email'])),
                'phone' => $validated['phone'] ?? null,
                'chamber_room' => $validated['chamber_room'] ?? 'OPD Chamber (Pending)',
                'branches' => ['Dhanmondi Main'],
                'days' => ['Saturday', 'Monday', 'Wednesday'],
                'opd_fee' => $validated['opd_fee'] ?? 1200,
                'video_fee' => $validated['video_fee'] ?? 1000,
                'experience_years' => $validated['experience_years'],
                'bmdc_number' => $validated['bmdc_number'],
                'qualification' => $validated['qualification'],
                'institution' => $validated['institution'],
                'graduation_year' => $validated['graduation_year'],
                'status' => 'Pending Verification',
                'verification_status' => 'Pending',
            ]);

            foreach (['bmdc_certificate', 'degree_certificate'] as $kind) {
                $file = $validated[$kind];
                DB::table('doctor_documents')->insert([
                    'doctor_id' => $doctor->id,
                    'kind' => $kind,
                    'mime_type' => $file->getMimeType(),
                    'encoded_content' => base64_encode($file->getContent()),
                ]);
            }

            return $doctor;
        });

        return response()->json([
            'message' => 'Doctor registration submitted. Your account is pending Admin verification.',
            'doctor' => $doctor->load('user:id,email,role,status'),
        ], 201);
    }

    public function document(int $id, string $kind): \Illuminate\Http\Response
    {
        $file = DB::table('doctor_documents')->where('doctor_id', $id)->where('kind', $kind)->first();
        abort_if(!$file, 404);
        return response(base64_decode($file->encoded_content), 200, [
            'Content-Type' => $file->mime_type,
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Authenticated Admin endpoint: verify and activate a pending doctor account.
     */
    public function verify(Request $request, int $id): JsonResponse
    {
        $doctor = DB::transaction(function () use ($id, $request): DoctorModel {
            $doctor = DoctorModel::query()->lockForUpdate()->findOrFail($id);
            abort_unless($doctor->verification_status === 'Pending', 409, 'This application has already been reviewed.');
            $doctor->verification_status = 'Verified';
            $doctor->status = 'Active';
            $doctor->verified_by = $request->user()?->id;
            $doctor->verified_at = now();
            $doctor->rejection_reason = null;
            $doctor->save();

            if ($doctor->user_id) {
                User::where('id', $doctor->user_id)->update([
                    'status' => 'active',
                    'email_verified_at' => now(),
                ]);
            }

            return $doctor;
        });

        return response()->json([
            'message' => 'Doctor account verified and activated.',
            'doctor' => $doctor->fresh()->load('user:id,email,role,status'),
        ]);
    }

    /**
     * Authenticated Admin endpoint: reject a pending doctor account.
     */
    public function reject(Request $request, int $id): JsonResponse
    {
        $reason = $request->validate(['reason' => ['nullable', 'string', 'max:255']])['reason']
            ?? 'Credentials could not be verified.';

        $doctor = DB::transaction(function () use ($id, $reason): DoctorModel {
            $doctor = DoctorModel::query()->lockForUpdate()->findOrFail($id);
            abort_unless($doctor->verification_status === 'Pending', 409, 'This application has already been reviewed.');
            $doctor->verification_status = 'Rejected';
            $doctor->status = 'Inactive';
            $doctor->rejection_reason = $reason;
            $doctor->save();

            if ($doctor->user_id) {
                User::where('id', $doctor->user_id)->update(['status' => 'rejected']);
            }

            return $doctor;
        });

        return response()->json([
            'message' => 'Doctor application rejected.',
            'doctor' => $doctor->fresh()->load('user:id,email,role,status'),
        ]);
    }

    /**
     * Authenticated endpoint: create a new Doctor profile and linked Doctor Portal User account.
     */
    public function store(Request $request): JsonResponse
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'staff_id' => ['nullable', 'string', 'max:40', 'unique:doctors,staff_id'],
            'title' => ['nullable', 'string', 'max:160'],
            'designation' => ['nullable', 'string', 'max:60'],
            'department' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:doctors,email', 'unique:users,email'],
            'password' => [\Illuminate\Validation\Rule::requiredIf($request->boolean('create_account', true)), 'nullable', 'string', 'min:6', 'max:100'],
            'phone' => ['nullable', 'string', 'max:40'],
            'chamber_room' => ['nullable', 'string', 'max:80'],
            'branches' => ['nullable', 'array'],
            'days' => ['nullable', 'array'],
            'opd_fee' => ['nullable', 'numeric', 'min:0'],
            'video_fee' => ['nullable', 'numeric', 'min:0'],
            'experience_years' => ['nullable', 'integer', 'min:0', 'max:70'],
            'status' => ['nullable', 'string', 'in:Active,On Leave,Inactive'],
            'create_account' => ['nullable', 'boolean'],
        ]);

        $doctor = DB::transaction(function () use ($validated): DoctorModel {
            $deptCode = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $validated['department']) ?: 'DOC', 0, 4));
            $staffId = $validated['staff_id'] ?? ('DOC-' . $deptCode . '-' . bin2hex(random_bytes(8)));
            $status = $validated['status'] ?? 'Active';
            $shouldCreateAccount = $validated['create_account'] ?? true;

            $userId = null;
            if ($shouldCreateAccount) {
                $user = User::create([
                    'name' => trim($validated['name']),
                    'email' => strtolower(trim($validated['email'])),
                    'password' => Hash::make($validated['password']),
                    'role' => 'doctor',
                    'status' => $status === 'Active' ? 'active' : 'inactive',
                    'phone' => $validated['phone'] ?? null,
                    'email_verified_at' => now(),
                ]);
                $userId = $user->id;
            }

            return DoctorModel::create([
                'user_id' => $userId,
                'staff_id' => $staffId,
                'name' => trim($validated['name']),
                'title' => $validated['title'] ?? ($validated['designation'] ?? 'Consultant') . ', ' . $validated['department'],
                'designation' => $validated['designation'] ?? 'Consultant',
                'department' => trim($validated['department']),
                'email' => strtolower(trim($validated['email'])),
                'phone' => $validated['phone'] ?? null,
                'chamber_room' => $validated['chamber_room'] ?? 'OPD Chamber 301',
                'branches' => $validated['branches'] ?? ['Dhanmondi Main'],
                'days' => $validated['days'] ?? ['Saturday', 'Monday', 'Wednesday'],
                'opd_fee' => $validated['opd_fee'] ?? 1200,
                'video_fee' => $validated['video_fee'] ?? 1000,
                'experience_years' => $validated['experience_years'] ?? 8,
                'status' => $status,
            ]);
        });

        return response()->json([
            'message' => 'Doctor profile and login account created successfully.',
            'doctor' => $doctor->load('user:id,email,role,status'),
        ], 201);
    }

    /**
     * Authenticated endpoint: update Doctor profile & sync linked User account.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $doctor = DoctorModel::find($id);
        if (!$doctor) {
            return response()->json(['message' => 'Doctor not found.'], 404);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'min:3', 'max:120'],
            'title' => ['sometimes', 'string', 'max:160'],
            'designation' => ['sometimes', 'string', 'max:60'],
            'department' => ['sometimes', 'string', 'max:100'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'chamber_room' => ['sometimes', 'string', 'max:80'],
            'branches' => ['sometimes', 'array'],
            'days' => ['sometimes', 'array'],
            'opd_fee' => ['sometimes', 'numeric', 'min:0'],
            'video_fee' => ['sometimes', 'numeric', 'min:0'],
            'experience_years' => ['sometimes', 'integer', 'min:0', 'max:70'],
            'status' => ['sometimes', 'string', 'in:Active,On Leave,Inactive'],
            'password' => ['sometimes', 'nullable', 'string', 'min:6', 'max:100'],
        ]);

        DB::transaction(function () use ($doctor, $validated): void {
            $password = $validated['password'] ?? null;
            unset($validated['password']);

            if (($validated['status'] ?? null) === 'Active') {
                abort_unless($doctor->verification_status === 'Verified', 409, 'Verify the application before activating this account.');
            }
            $doctor->fill($validated);
            $doctor->save();

            if ($doctor->user_id) {
                $user = User::find($doctor->user_id);
                if ($user) {
                    if (isset($validated['name'])) {
                        $user->name = $validated['name'];
                    }
                    if (isset($validated['phone'])) {
                        $user->phone = $validated['phone'];
                    }
                    if (isset($validated['status'])) {
                        $user->status = $validated['status'] === 'Active' ? 'active' : 'inactive';
                    }
                    if (!empty($password)) {
                        $user->password = Hash::make($password);
                    }
                    $user->save();
                }
            }
        });

        return response()->json([
            'message' => 'Doctor updated successfully.',
            'doctor' => $doctor->fresh()->load('user:id,email,role,status'),
        ]);
    }

    /**
     * Authenticated endpoint: delete Doctor profile (and deactivate linked User if present).
     */
    public function destroy(int $id): JsonResponse
    {
        $doctor = DoctorModel::find($id);
        if (!$doctor) {
            return response()->json(['message' => 'Doctor not found.'], 404);
        }

        DB::transaction(function () use ($doctor): void {
            if ($doctor->user_id) {
                User::where('id', $doctor->user_id)->update(['status' => 'inactive']);
            }
            $doctor->delete();
        });

        return response()->json(['message' => 'Doctor removed.']);
    }

    /**
     * Doctor workstation: list all chamber schedule slots for the logged-in doctor.
     */
    public function mySchedules(Request $request): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return response()->json(['schedules' => []]);
        }

        $schedules = DoctorScheduleModel::query()
            ->where('doctor_id', $doctor->id)
            ->orderBy('id')
            ->get();

        $activeAppointments = AppointmentModel::query()
            ->where('doctor_name', $doctor->name)
            ->whereNotIn('status', ['Cancelled', 'Cancel'])
            ->get(['appointment_date']);

        $weekdayCounts = [];
        foreach ($activeAppointments as $apt) {
            if ($apt->appointment_date) {
                $dayName = \Carbon\Carbon::parse($apt->appointment_date)->format('l');
                $weekdayCounts[$dayName] = ($weekdayCounts[$dayName] ?? 0) + 1;
            }
        }

        $enriched = $schedules->map(function (DoctorScheduleModel $slot) use ($weekdayCounts): array {
            return [
                'id' => $slot->id,
                'doctor_id' => $slot->doctor_id,
                'day_of_week' => $slot->day_of_week,
                'session' => $slot->session,
                'branch' => $slot->branch,
                'room' => $slot->room,
                'time_range' => $slot->time_range,
                'slot_duration_minutes' => $slot->slot_duration_minutes,
                'max_patients' => $slot->max_patients,
                'booked_count' => $weekdayCounts[$slot->day_of_week] ?? 0,
                'status' => $slot->status,
                'generated_slots' => $slot->generateTimeSlots(),
            ];
        });

        return response()->json(['schedules' => $enriched]);
    }

    /**
     * Doctor workstation: create a new chamber schedule slot for the logged-in doctor.
     */
    public function storeSchedule(Request $request): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return response()->json(['message' => 'Doctor profile not found for this account.'], 404);
        }

        $data = $request->validate([
            'day_of_week' => ['required', 'string', 'in:Saturday,Sunday,Monday,Tuesday,Wednesday,Thursday,Friday'],
            'session' => ['required', 'string', 'max:60'],
            'branch' => ['required', 'string', 'max:120'],
            'room' => ['nullable', 'string', 'max:120'],
            'time_range' => ['required', 'string', 'max:60'],
            'slot_duration_minutes' => ['nullable', 'integer', 'min:5', 'max:120'],
            'max_patients' => ['nullable', 'integer', 'min:1', 'max:200'],
            'status' => ['nullable', 'string', 'in:Active,On Leave'],
        ]);

        $schedule = DoctorScheduleModel::create([
            'doctor_id' => $doctor->id,
            'day_of_week' => $data['day_of_week'],
            'session' => trim($data['session']),
            'branch' => trim($data['branch']),
            'room' => trim((string) ($data['room'] ?? ($doctor->chamber_room ?: 'Chamber 302'))),
            'time_range' => trim($data['time_range']),
            'slot_duration_minutes' => (int) ($data['slot_duration_minutes'] ?? 10),
            'max_patients' => (int) ($data['max_patients'] ?? 20),
            'status' => $data['status'] ?? 'Active',
        ]);

        $this->syncDoctorDaysFromSchedules($doctor);

        return response()->json([
            'message' => 'Chamber schedule slot created.',
            'schedule' => array_merge($schedule->toArray(), [
                'booked_count' => 0,
                'generated_slots' => $schedule->generateTimeSlots(),
            ]),
        ], 201);
    }

    /**
     * Doctor workstation: update or toggle status on a chamber schedule slot.
     */
    public function updateSchedule(Request $request, int $id): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return response()->json(['message' => 'Doctor profile not found.'], 404);
        }

        $schedule = DoctorScheduleModel::where('id', $id)->where('doctor_id', $doctor->id)->first();
        if (! $schedule) {
            return response()->json(['message' => 'Schedule slot not found.'], 404);
        }

        $data = $request->validate([
            'day_of_week' => ['sometimes', 'string', 'in:Saturday,Sunday,Monday,Tuesday,Wednesday,Thursday,Friday'],
            'session' => ['sometimes', 'string', 'max:60'],
            'branch' => ['sometimes', 'string', 'max:120'],
            'room' => ['nullable', 'string', 'max:120'],
            'time_range' => ['sometimes', 'string', 'max:60'],
            'slot_duration_minutes' => ['sometimes', 'integer', 'min:5', 'max:120'],
            'max_patients' => ['sometimes', 'integer', 'min:1', 'max:200'],
            'status' => ['sometimes', 'string', 'in:Active,On Leave'],
        ]);

        $schedule->update($data);
        $this->syncDoctorDaysFromSchedules($doctor);

        return response()->json([
            'message' => 'Schedule slot updated.',
            'schedule' => array_merge($schedule->fresh()->toArray(), [
                'generated_slots' => $schedule->generateTimeSlots(),
            ]),
        ]);
    }

    /**
     * Doctor workstation: delete a chamber schedule slot.
     */
    public function destroySchedule(Request $request, int $id): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return response()->json(['message' => 'Doctor profile not found.'], 404);
        }

        $schedule = DoctorScheduleModel::where('id', $id)->where('doctor_id', $doctor->id)->first();
        if (! $schedule) {
            return response()->json(['message' => 'Schedule slot not found.'], 404);
        }

        $schedule->delete();
        $this->syncDoctorDaysFromSchedules($doctor);

        return response()->json(['message' => 'Schedule slot deleted.']);
    }

    private function syncDoctorDaysFromSchedules(DoctorModel $doctor): void
    {
        $activeDays = DoctorScheduleModel::query()
            ->where('doctor_id', $doctor->id)
            ->where('status', 'Active')
            ->pluck('day_of_week')
            ->unique()
            ->values()
            ->all();

        $doctor->days = $activeDays;
        $doctor->save();
    }
}
