<?php

declare(strict_types=1);

namespace App\Modules\Opd\Infrastructure\Persistence;

use Illuminate\Database\Eloquent\Model;

final class OpdModel extends Model
{
    protected $table = 'opd_consultations';

    protected $guarded = [];

    protected $casts = [
        'doctor_id' => 'integer',
        'appointment_id' => 'integer',
        'age' => 'integer',
        'consulted_at' => 'datetime',
        'vitals' => 'array',
        'investigations_ordered' => 'array',
    ];
}
