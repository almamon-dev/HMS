<?php

namespace Database\Seeders;

use App\Models\DemoCredential;
use Illuminate\Database\Seeder;

class DemoCredentialSeeder extends Seeder
{
    public function run(): void
    {
        $credentials = [
            ['role' => 'superadmin', 'label' => 'Super Admin', 'email' => 'superadmin@hospital.local', 'password' => 'password123', 'sort_order' => 1],
            ['role' => 'admin', 'label' => 'Admin', 'email' => 'admin@hospital.local', 'password' => 'password123', 'sort_order' => 2],
            ['role' => 'doctor', 'label' => 'Doctor', 'email' => 'doctor@hospital.local', 'password' => 'password123', 'sort_order' => 3],
            ['role' => 'pharmacist', 'label' => 'Pharmacist', 'email' => 'pharmacist@hospital.local', 'password' => 'password123', 'sort_order' => 4],
            ['role' => 'pathologist', 'label' => 'Pathologist', 'email' => 'pathologist@hospital.local', 'password' => 'password123', 'sort_order' => 5],
            ['role' => 'radiologist', 'label' => 'Radiologist', 'email' => 'radiologist@hospital.local', 'password' => 'password123', 'sort_order' => 6],
            ['role' => 'accountant', 'label' => 'Accountant', 'email' => 'accountant@hospital.local', 'password' => 'password123', 'sort_order' => 7],
            ['role' => 'receptionist', 'label' => 'Receptionist', 'email' => 'reception@hospital.local', 'password' => 'password123', 'sort_order' => 8],
            ['role' => 'nurse', 'label' => 'Nurse', 'email' => 'nurse@hospital.local', 'password' => 'password123', 'sort_order' => 9],
            ['role' => 'patient', 'label' => 'Patient Portal', 'email' => 'patient@hospital.local', 'password' => 'password123', 'sort_order' => 10],
        ];

        foreach ($credentials as $item) {
            DemoCredential::updateOrCreate(
                ['role' => $item['role']],
                [
                    'label' => $item['label'],
                    'email' => $item['email'],
                    'password' => $item['password'],
                    'is_active' => true,
                    'sort_order' => $item['sort_order'],
                ]
            );
        }
    }
}

