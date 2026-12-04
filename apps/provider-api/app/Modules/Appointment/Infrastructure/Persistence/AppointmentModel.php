<?php

declare(strict_types=1);

namespace App\Modules\Appointment\Infrastructure\Persistence;

use Illuminate\Database\Eloquent\Model;

final class AppointmentModel extends Model
{
    protected $table = 'appointments';

    protected $guarded = [];

    protected $casts = [
        'age' => 'integer',
        'fee_amount' => 'float',
        'appointment_date' => 'date:Y-m-d',
    ];
}
