<?php

declare(strict_types=1);

namespace App\Modules\Staff\Infrastructure\Persistence;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class DoctorScheduleModel extends Model
{
    protected $table = 'doctor_schedules';

    protected $guarded = [];

    protected $casts = [
        'doctor_id' => 'integer',
        'slot_duration_minutes' => 'integer',
        'max_patients' => 'integer',
    ];

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(DoctorModel::class, 'doctor_id');
    }

    /**
     * Expand this schedule's time_range (e.g. "05:00 PM - 08:00 PM") into
     * discrete booking slots based on slot_duration_minutes.
     *
     * @return list<string>
     */
    public function generateTimeSlots(): array
    {
        $parts = preg_split('/\s*-\s*/', trim((string) $this->time_range));
        if (! $parts || count($parts) !== 2) {
            return [];
        }

        try {
            $start = Carbon::parse($parts[0]);
            $end = Carbon::parse($parts[1]);
        } catch (\Throwable) {
            return [];
        }

        if ($end->lessThanOrEqualTo($start)) {
            return [];
        }

        $step = max(5, min(120, (int) ($this->slot_duration_minutes ?: 10)));
        $slots = [];
        $cursor = $start->copy();

        while ($cursor->lessThan($end) && count($slots) < 120) {
            $slots[] = $cursor->format('h:i A');
            $cursor->addMinutes($step);
        }

        return $slots;
    }
}

