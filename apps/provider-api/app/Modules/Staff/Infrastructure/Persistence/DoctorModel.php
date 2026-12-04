<?php

declare(strict_types=1);

namespace App\Modules\Staff\Infrastructure\Persistence;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class DoctorModel extends Model
{
    protected $table = 'doctors';

    protected $guarded = [];

    protected $casts = [
        'branches' => 'array',
        'days' => 'array',
        'opd_fee' => 'float',
        'video_fee' => 'float',
        'experience_years' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function schedules(): HasMany
    {
        return $this->hasMany(DoctorScheduleModel::class, 'doctor_id');
    }
}

