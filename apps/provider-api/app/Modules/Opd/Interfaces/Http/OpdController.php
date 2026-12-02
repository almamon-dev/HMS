<?php

declare(strict_types=1);

namespace App\Modules\Opd\Interfaces\Http;

use App\Http\Controllers\Controller;
use App\Modules\Opd\Application\Ports\OpdRepositoryPort;
use App\Modules\Opd\Infrastructure\Persistence\DoctorPrescriptionModel;
use App\Modules\Opd\Infrastructure\Persistence\OpdModel;
use App\Modules\Staff\Infrastructure\Persistence\DoctorModel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class OpdController extends Controller
{
    public function __construct(private readonly OpdRepositoryPort $repository) {}

    public function status(): JsonResponse
    {
        return new JsonResponse([
            'module' => 'Opd',
            'status' => 'active',
            'adapter' => get_class($this->repository),
        ]);
    }

    public function doctorIndex(Request $request): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return new JsonResponse(['consultations' => []]);
        }

        $rows = OpdModel::query()
            ->where(function ($q) use ($doctor): void {
                $q->where('doctor_id', $doctor->id)
                    ->orWhere('doctor_name', $doctor->name);
            })
            ->orderByDesc('consulted_at')
            ->orderByDesc('id')
            ->get();

        return new JsonResponse([
            'consultations' => $rows->map(fn (OpdModel $row) => $this->formatConsultation($row))->values(),
        ]);
    }

    public function doctorStore(Request $request): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return new JsonResponse(['message' => 'Doctor profile not found for this account.'], 404);
        }

        $data = $request->validate([
            'appointment_id' => ['nullable', 'integer', 'exists:appointments,id'],
            'patient_uhid' => ['nullable', 'string', 'max:50'],
            'patient_name' => ['required', 'string', 'max:120'],
            'age' => ['nullable', 'integer', 'min:0', 'max:150'],
            'gender' => ['nullable', 'string', 'max:20'],
            'chief_complaints' => ['nullable', 'string'],
            'history_of_present_illness' => ['nullable', 'string'],
            'vitals' => ['nullable', 'array'],
            'clinical_findings' => ['nullable', 'string'],
            'diagnosis' => ['nullable', 'string'],
            'investigations_ordered' => ['nullable', 'array'],
            'treatment_plan' => ['nullable', 'string'],
            'follow_up_days' => ['nullable', 'string', 'max:40'],
        ]);

        $record = OpdModel::create([
            'doctor_id' => $doctor->id,
            'doctor_name' => $doctor->name,
            'appointment_id' => $data['appointment_id'] ?? null,
            'patient_uhid' => trim((string) ($data['patient_uhid'] ?? '')) ?: ('UHID-' . now()->format('Y') . '-' . random_int(1000, 9999)),
            'patient_name' => trim($data['patient_name']),
            'age' => $data['age'] ?? null,
            'gender' => $data['gender'] ?? 'Male',
            'consulted_at' => now(),
            'chief_complaints' => $data['chief_complaints'] ?? '',
            'history_of_present_illness' => $data['history_of_present_illness'] ?? '',
            'vitals' => $data['vitals'] ?? [
                'bp' => '120/80 mmHg',
                'pulse' => '76 bpm',
                'temperature' => '98.4 °F',
                'spo2' => '98%',
                'weight' => '70 kg',
                'bmi' => '24.2',
            ],
            'clinical_findings' => $data['clinical_findings'] ?? '',
            'diagnosis' => $data['diagnosis'] ?? '',
            'investigations_ordered' => $data['investigations_ordered'] ?? [],
            'treatment_plan' => $data['treatment_plan'] ?? '',
            'follow_up_days' => $data['follow_up_days'] ?? '7 Days',
        ]);

        return new JsonResponse([
            'message' => 'Consultation note saved.',
            'consultation' => $this->formatConsultation($record),
        ], 201);
    }

    public function doctorDestroy(Request $request, int $id): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return new JsonResponse(['message' => 'Doctor profile not found.'], 404);
        }

        $record = OpdModel::where('id', $id)
            ->where(function ($q) use ($doctor): void {
                $q->where('doctor_id', $doctor->id)
                    ->orWhere('doctor_name', $doctor->name);
            })
            ->first();

        if (! $record) {
            return new JsonResponse(['message' => 'Consultation note not found.'], 404);
        }

        $record->delete();

        return new JsonResponse(['message' => 'Consultation note deleted.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatConsultation(OpdModel $row): array
    {
        $dt = $row->consulted_at ?? $row->created_at ?? now();

        return [
            'id' => (string) $row->id,
            'appointment_id' => $row->appointment_id,
            'uhid' => $row->patient_uhid ?: '—',
            'patientName' => $row->patient_name,
            'age' => $row->age ?? 0,
            'gender' => $row->gender ?? '—',
            'date' => $dt->format('d M Y'),
            'time' => $dt->format('h:i A'),
            'chiefComplaints' => $row->chief_complaints ?? '',
            'historyOfPresentIllness' => $row->history_of_present_illness ?? '',
            'vitals' => array_merge([
                'bp' => '—',
                'pulse' => '—',
                'temperature' => '—',
                'spo2' => '—',
                'weight' => '—',
                'bmi' => '—',
            ], is_array($row->vitals) ? $row->vitals : []),
            'clinicalFindings' => $row->clinical_findings ?? '',
            'diagnosis' => $row->diagnosis ?? '',
            'investigationsOrdered' => is_array($row->investigations_ordered) ? $row->investigations_ordered : [],
            'treatmentPlan' => $row->treatment_plan ?? '',
            'followUpDays' => $row->follow_up_days ?: '7 Days',
        ];
    }

    public function doctorPrescriptionsIndex(Request $request): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return new JsonResponse(['prescriptions' => []]);
        }

        $rows = DoctorPrescriptionModel::query()
            ->where(function ($q) use ($doctor): void {
                $q->where('doctor_id', $doctor->id)
                    ->orWhere('doctor_name', $doctor->name);
            })
            ->orderByDesc('prescribed_at')
            ->orderByDesc('id')
            ->get();

        return new JsonResponse([
            'prescriptions' => $rows->map(fn (DoctorPrescriptionModel $row) => $this->formatPrescription($row))->values(),
        ]);
    }

    public function doctorPrescriptionsStore(Request $request): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return new JsonResponse(['message' => 'Doctor profile not found for this account.'], 404);
        }

        $data = $request->validate([
            'uhid' => ['nullable', 'string', 'max:50'],
            'patientName' => ['required', 'string', 'max:120'],
            'age' => ['nullable', 'integer', 'min:0', 'max:150'],
            'gender' => ['nullable', 'string', 'max:20'],
            'diagnosis' => ['nullable', 'string'],
            'medicines' => ['nullable', 'array'],
            'advice' => ['nullable', 'array'],
            'testsAdvised' => ['nullable', 'array'],
            'followUp' => ['nullable', 'string', 'max:120'],
            'followUpInstructions' => ['nullable', 'string'],
            'status' => ['nullable', 'string', 'max:40'],
            'vitals' => ['nullable', 'array'],
            'caseStudy' => ['nullable', 'array'],
        ]);

        $rxNumber = 'RX-' . now()->format('Y') . '-' . random_int(100000, 999999);
        while (DoctorPrescriptionModel::where('rx_number', $rxNumber)->exists()) {
            $rxNumber = 'RX-' . now()->format('Y') . '-' . random_int(100000, 999999);
        }

        $record = DoctorPrescriptionModel::create([
            'rx_number' => $rxNumber,
            'doctor_id' => $doctor->id,
            'doctor_name' => $doctor->name,
            'uhid' => trim((string) ($data['uhid'] ?? '')) ?: ('UHID-' . now()->format('Y') . '-' . random_int(1000, 9999)),
            'patient_name' => trim($data['patientName']),
            'age' => $data['age'] ?? null,
            'gender' => $data['gender'] ?? 'Male',
            'prescribed_at' => now(),
            'diagnosis' => $data['diagnosis'] ?? '',
            'medicines' => $data['medicines'] ?? [],
            'advice' => $data['advice'] ?? [],
            'tests_advised' => $data['testsAdvised'] ?? [],
            'follow_up' => $data['followUp'] ?? '',
            'follow_up_instructions' => $data['followUpInstructions'] ?? '',
            'status' => $data['status'] ?? 'Active E-Rx',
            'vitals' => $data['vitals'] ?? [],
            'case_study' => $data['caseStudy'] ?? [],
        ]);

        return new JsonResponse([
            'message' => 'Prescription saved.',
            'prescription' => $this->formatPrescription($record),
        ], 201);
    }

    public function doctorPrescriptionsDestroy(Request $request, int $id): JsonResponse
    {
        $doctor = DoctorModel::where('user_id', $request->user()?->id)->first();
        if (! $doctor) {
            return new JsonResponse(['message' => 'Doctor profile not found.'], 404);
        }

        $record = DoctorPrescriptionModel::where('id', $id)
            ->where(function ($q) use ($doctor): void {
                $q->where('doctor_id', $doctor->id)
                    ->orWhere('doctor_name', $doctor->name);
            })
            ->first();

        if (! $record) {
            return new JsonResponse(['message' => 'Prescription not found.'], 404);
        }

        $record->delete();

        return new JsonResponse(['message' => 'Prescription deleted.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatPrescription(DoctorPrescriptionModel $row): array
    {
        $dt = $row->prescribed_at ?? $row->created_at ?? now();

        return [
            'id' => (string) $row->id,
            'rxNumber' => $row->rx_number,
            'uhid' => $row->uhid ?: '—',
            'patientName' => $row->patient_name,
            'age' => $row->age ?? 0,
            'gender' => $row->gender ?? '—',
            'date' => $dt->format('d M Y'),
            'diagnosis' => $row->diagnosis ?? '',
            'medicines' => is_array($row->medicines) ? $row->medicines : [],
            'advice' => is_array($row->advice) ? $row->advice : [],
            'testsAdvised' => is_array($row->tests_advised) ? $row->tests_advised : [],
            'followUp' => $row->follow_up ?? '',
            'followUpInstructions' => $row->follow_up_instructions ?? '',
            'status' => $row->status ?: 'Active E-Rx',
            'vitals' => is_array($row->vitals) ? $row->vitals : [],
            'caseStudy' => is_array($row->case_study) ? $row->case_study : [],
        ];
    }
}
