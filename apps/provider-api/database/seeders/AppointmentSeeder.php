<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Appointment\Infrastructure\Persistence\AppointmentModel;
use Illuminate\Database\Seeder;

final class AppointmentSeeder extends Seeder
{
    public function run(): void
    {
        $patientUser = User::where('email', 'patient@hospital.local')->first();
        $today = now()->toDateString();
        $tomorrow = now()->addDay()->toDateString();

        $records = [
            [
                'ticket_no' => 'APT-' . now()->format('Ymd') . '-1004',
                'token_serial' => 'TK-01',
                'patient_user_id' => $patientUser?->id,
                'patient_uhid' => 'UHID-2026-0215',
                'patient_name' => 'Farhana Yasmin',
                'phone' => '+8801715-556677',
                'gender' => 'Female',
                'age' => 29,
                'visit_type' => 'In-Person OPD',
                'branch_name' => 'Banani Specialty Wing',
                'department' => 'Neurology',
                'doctor_name' => 'Dr. Nusrat Jahan',
                'doctor_staff_id' => 'DOC-NEUR-01',
                'chamber_room' => 'Chamber 405 (4th Floor)',
                'appointment_date' => $today,
                'slot_time' => '04:00 PM',
                'priority' => 'Normal',
                'source' => 'Online',
                'fee_amount' => 1100,
                'payment_status' => 'Pending',
                'status' => 'Pending',
                'notes' => 'Recurring migraine assessment.',
            ],
        ];

        foreach ($records as $record) {
            AppointmentModel::updateOrCreate(
                ['ticket_no' => $record['ticket_no']],
                $record
            );
        }
    }
}

