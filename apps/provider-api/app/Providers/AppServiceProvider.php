<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::define('active-doctor-profile', static fn (User $user): bool =>
            $user->role !== 'doctor' || ($user->status === 'active' && $user->hasVerifiedDoctorProfile())
        );
        Gate::define('doctor-workstation', static fn (User $user): bool =>
            $user->status === 'active' && in_array($user->role, ['doctor', 'superadmin'], true)
        );
        Gate::define('review-doctors', static fn (User $user): bool =>
            in_array($user->role, ['admin', 'superadmin'], true) && $user->status === 'active'
        );
        Gate::define('manage-doctors', static fn (User $user): bool =>
            $user->role === 'superadmin' && $user->status === 'active'
        );
    }
}
