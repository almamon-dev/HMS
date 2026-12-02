<?php

declare(strict_types=1);

namespace App\Modules\Opd\Infrastructure\Persistence;

use Illuminate\Database\Eloquent\Model;

final class DoctorPrescriptionModel extends Model
{
    protected $table = 'doctor_prescriptions';

    protected $guarded = [];

    protected $casts = [
        'doctor_id' => 'integer',
        'age' => 'integer',
        'prescribed_at' => 'datetime',
        'medicines' => 'array',
        'advice' => 'array',
        'tests_advised' => 'array',
        'vitals' => 'array',
        'case_study' => 'array',
    ];
}

