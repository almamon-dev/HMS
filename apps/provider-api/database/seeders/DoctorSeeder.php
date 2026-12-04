<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Staff\Infrastructure\Persistence\DoctorModel;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

final class DoctorSeeder extends Seeder
{
    public function run(): void
    {
        $doctors = [
            [
                'staff_id' => 'DOC-CARD-01',
                'name' => 'Prof. Dr. Tanvir Ahmed',
                'title' => 'Professor & Head of Cardiology (MBBS, MD, FACC)',
                'designation' => 'Professor',
                'department' => 'Cardiology',
                'email' => 'doctor@hospital.local',
                'phone' => '+8801700-000003',
                'chamber_room' => 'Chamber 302 (3rd Floor)',
                'branches' => ['Dhanmondi Main', 'Uttara Branch'],
                'days' => ['Saturday', 'Sunday', 'Tuesday', 'Thursday'],
                'opd_fee' => 1200,
                'video_fee' => 1000,
                'experience_years' => 18,
                'status' => 'Active',
            ],
            [
                'staff_id' => 'DOC-CARD-02',
                'name' => 'Dr. Mahmudul Hasan',
                'title' => 'Senior Consultant, Interventional Cardiology (MBBS, FCPS)',
                'designation' => 'Senior Consultant',
                'department' => 'Cardiology',
                'email' => 'mahmudul.card@hospital.local',
                'phone' => '+8801711-220102',
                'chamber_room' => 'Chamber 304 (3rd Floor)',
                'branches' => ['Dhanmondi Main', 'Mirpur Branch'],
                'days' => ['Sunday', 'Monday', 'Wednesday', 'Thursday'],
                'opd_fee' => 1200,
                'video_fee' => 1000,
                'experience_years' => 14,
                'status' => 'Active',
            ],
            [
                'staff_id' => 'DOC-NEUR-01',
                'name' => 'Dr. Nusrat Jahan',
                'title' => 'Associate Professor, Neurology (MBBS, MD, FCPS)',
                'designation' => 'Associate Professor',
                'department' => 'Neurology',
                'email' => 'nusrat.neuro@hospital.local',
                'phone' => '+8801711-220103',
                'chamber_room' => 'Chamber 405 (4th Floor)',
                'branches' => ['Dhanmondi Main', 'Uttara Branch'],
                'days' => ['Saturday', 'Monday', 'Wednesday'],
                'opd_fee' => 1100,
                'video_fee' => 900,
                'experience_years' => 12,
                'status' => 'Active',
            ],
            [
                'staff_id' => 'DOC-MED-01',
                'name' => 'Dr. Mahbubur Rahman',
                'title' => 'Consultant, Internal Medicine (MBBS, FCPS)',
                'designation' => 'Consultant',
                'department' => 'Medicine',
                'email' => 'mahbub.med@hospital.local',
                'phone' => '+8801711-220104',
                'chamber_room' => 'Chamber 201 (2nd Floor)',
                'branches' => ['Dhanmondi Main', 'Mirpur Branch', 'Uttara Branch'],
                'days' => ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
                'opd_fee' => 1000,
                'video_fee' => 800,
                'experience_years' => 10,
                'status' => 'Active',
            ],
            [
                'staff_id' => 'DOC-ORTH-01',
                'name' => 'Dr. Kamrul Islam',
                'title' => 'Senior Consultant, Orthopedics & Trauma (MBBS, MS)',
                'designation' => 'Senior Consultant',
                'department' => 'Orthopedics',
                'email' => 'kamrul.ortho@hospital.local',
                'phone' => '+8801711-220105',
                'chamber_room' => 'Chamber 108 (1st Floor)',
                'branches' => ['Dhanmondi Main', 'Mirpur Branch'],
                'days' => ['Sunday', 'Tuesday', 'Thursday'],
                'opd_fee' => 1200,
                'video_fee' => 1000,
                'experience_years' => 15,
                'status' => 'Active',
            ],
            [
                'staff_id' => 'DOC-GYN-01',
                'name' => 'Dr. Farhana Yasmin',
                'title' => 'Consultant, Obstetrics & Gynecology (MBBS, FCPS)',
                'designation' => 'Consultant',
                'department' => 'Gynecology',
                'email' => 'farhana.gyn@hospital.local',
                'phone' => '+8801711-220106',
                'chamber_room' => 'Chamber 502 (5th Floor)',
                'branches' => ['Uttara Branch', 'Dhanmondi Main'],
                'days' => ['Saturday', 'Monday', 'Wednesday', 'Thursday'],
                'opd_fee' => 1100,
                'video_fee' => 900,
                'experience_years' => 11,
                'status' => 'Active',
            ],
            [
                'staff_id' => 'DOC-PED-01',
                'name' => 'Dr. Nafisa Chowdhury',
                'title' => 'Assistant Professor, Pediatrics (MBBS, MD)',
                'designation' => 'Assistant Professor',
                'department' => 'Pediatrics',
                'email' => 'nafisa.ped@hospital.local',
                'phone' => '+8801711-220107',
                'chamber_room' => 'Chamber 210 (2nd Floor)',
                'branches' => ['Mirpur Branch', 'Dhanmondi Main'],
                'days' => ['Saturday', 'Sunday', 'Tuesday', 'Thursday'],
                'opd_fee' => 1000,
                'video_fee' => 800,
                'experience_years' => 9,
                'status' => 'Active',
            ],
        ];

        $defaultPasswordHash = Hash::make('password123');

        foreach ($doctors as $doc) {
            $user = User::updateOrCreate(
                ['email' => $doc['email']],
                [
                    'name' => $doc['name'],
                    'password' => $defaultPasswordHash,
                    'role' => 'doctor',
                    'status' => $doc['status'] === 'Active' ? 'active' : 'inactive',
                    'phone' => $doc['phone'],
                    'email_verified_at' => now(),
                ]
            );

            DoctorModel::updateOrCreate(
                ['staff_id' => $doc['staff_id']],
                array_merge($doc, ['user_id' => $user->id])
            );
        }
    }
}
