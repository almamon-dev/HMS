<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Modules\Staff\Infrastructure\Persistence\DoctorModel;
use App\Modules\Staff\Infrastructure\Persistence\DoctorScheduleModel;
use Illuminate\Database\Seeder;

final class DoctorScheduleSeeder extends Seeder
{
    public function run(): void
    {
        $doctors = DoctorModel::query()->get();

        foreach ($doctors as $doctor) {
            $days = is_array($doctor->days) && count($doctor->days) > 0
                ? $doctor->days
                : ['Saturday', 'Monday', 'Wednesday'];

            $branches = is_array($doctor->branches) && count($doctor->branches) > 0
                ? $doctor->branches
                : ['Dhanmondi Main'];

            foreach ($days as $index => $day) {
                $isEvening = $index % 2 === 1;
                $session = $isEvening ? 'Evening Chamber' : 'Morning Chamber';
                $timeRange = $isEvening ? '05:00 PM - 08:00 PM' : '09:30 AM - 12:30 PM';

                DoctorScheduleModel::firstOrCreate(
                    [
                        'doctor_id' => $doctor->id,
                        'day_of_week' => $day,
                        'session' => $session,
                    ],
                    [
                        'branch' => $branches[$index % count($branches)],
                        'room' => $doctor->chamber_room ?: 'Chamber 302 (3rd Floor)',
                        'time_range' => $timeRange,
                        'slot_duration_minutes' => 10,
                        'max_patients' => 12,
                        'status' => 'Active',
                    ]
                );
            }
        }
    }
}

