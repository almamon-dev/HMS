<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database with demo users matching all hospital portal roles.
     */
    public function run(): void
    {
        $this->call(PortalAccountSeeder::class);
        $this->call(DoctorSeeder::class);
        $this->call(DoctorScheduleSeeder::class);
        $this->call(DemoCredentialSeeder::class);

        // Seed Pharmacy RBAC, Branches, Roles, Permissions, Staff and Audit Logs
        $this->call(PharmacyRbacSeeder::class);

        // Seed Initial OPD & Teleconsult Appointments with Tickets
        $this->call(AppointmentSeeder::class);

    }
}
