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
                'ticket_no' => 'APT-' . now()->format('Ymd') . '-1001',
                'token_serial' => 'TK-01',
                'patient_user_id' => $patientUser?->id,
                'patient_uhid' => 'UHID-2026-0041',
                'patient_name' => 'Md. Rahim Uddin',
                'phone' => '+8801711-000101',
                'gender' => 'Male',
                'age' => 42,
                'visit_type' => 'In-Person OPD',
                'branch_name' => 'Dhaka Main Campus',
                'department' => 'Cardiology',
                'doctor_name' => 'Prof. Dr. Tanvir Ahmed',
                'doctor_staff_id' => 'DOC-CARD-01',
                'chamber_room' => 'Chamber 302 (3rd Floor)',
                'appointment_date' => $today,
                'slot_time' => '09:30 AM',
                'priority' => 'Normal',
                'source' => 'Online',
                'fee_amount' => 1200,
                'payment_status' => 'Paid',
                'status' => 'In Chamber',
                'notes' => 'Chest tightness follow-up and ECG review.',
            ],
            [
                'ticket_no' => 'APT-' . now()->format('Ymd') . '-1002',
                'token_serial' => 'TK-02',
                'patient_user_id' => null,
                'patient_uhid' => 'UHID-2026-0118',
                'patient_name' => 'Nasima Begum',
                'phone' => '+8801812-334455',
                'gender' => 'Female',
                'age' => 54,
                'visit_type' => 'In-Person OPD',
                'branch_name' => 'Dhaka Main Campus',
                'department' => 'Cardiology',
                'doctor_name' => 'Prof. Dr. Tanvir Ahmed',
                'doctor_staff_id' => 'DOC-CARD-01',
                'chamber_room' => 'Chamber 302 (3rd Floor)',
                'appointment_date' => $today,
                'slot_time' => '10:00 AM',
                'priority' => 'Urgent',
                'source' => 'Reception',
                'fee_amount' => 1200,
                'payment_status' => 'Paid',
                'status' => 'Waiting',
                'notes' => 'Hypertension & lipid profile check.',
            ],
            [
                'ticket_no' => 'APT-' . now()->format('Ymd') . '-1003',
                'token_serial' => 'TK-03',
                'patient_user_id' => null,
                'patient_uhid' => 'UHID-2026-0192',
                'patient_name' => 'Kamrul Hasan',
                'phone' => '+8801911-778899',
                'gender' => 'Male',
                'age' => 36,
                'visit_type' => 'Video Teleconsult',
                'branch_name' => 'Dhaka Main Campus',
                'department' => 'Cardiology',
                'doctor_name' => 'Prof. Dr. Tanvir Ahmed',
                'doctor_staff_id' => 'DOC-CARD-01',
                'chamber_room' => 'Tele-OPD Desk 2',
                'appointment_date' => $today,
                'slot_time' => '11:00 AM',
                'priority' => 'Normal',
                'source' => 'Online',
                'fee_amount' => 1000,
                'payment_status' => 'Paid',
                'status' => 'Approved',
                'notes' => 'Post-medication blood pressure review.',
            ],
            [
                'ticket_no' => 'APT-' . now()->format('Ymd') . '-1004',
                'token_serial' => 'TK-01',
                'patient_user_id' => null,
                'patient_uhid' => 'UHID-2026-0215',
                'patient_name' => 'Farhana Yasmin',
                'phone' => '+8801715-556677',
                'gender' => 'Female',
                'age' => 29,
                'visit_type' => 'In-Person OPD',
                'branch_name' => 'Banani Specialty Wing',
                'department' => 'Neurology',
                'doctor_name' => 'Dr. Nusrat Jahan',
                'doctor_staff_id' => 'DOC-NEUR-02',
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
            [
                'ticket_no' => 'APT-' . now()->format('Ymd') . '-1005',
                'token_serial' => 'TK-04',
                'patient_user_id' => $patientUser?->id,
                'patient_uhid' => 'UHID-2026-0041',
                'patient_name' => 'Md. Rahim Uddin',
                'phone' => '+8801711-000101',
                'gender' => 'Male',
                'age' => 42,
                'visit_type' => 'In-Person OPD',
                'branch_name' => 'Dhaka Main Campus',
                'department' => 'Cardiology',
                'doctor_name' => 'Prof. Dr. Tanvir Ahmed',
                'doctor_staff_id' => 'DOC-CARD-01',
                'chamber_room' => 'Chamber 302 (3rd Floor)',
                'appointment_date' => $tomorrow,
                'slot_time' => '10:30 AM',
                'priority' => 'Normal',
                'source' => 'Online',
                'fee_amount' => 1200,
                'payment_status' => 'Pending',
                'status' => 'Approved',
                'notes' => 'Follow-up Echo report discussion.',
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

