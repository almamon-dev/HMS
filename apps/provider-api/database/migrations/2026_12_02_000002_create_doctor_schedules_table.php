<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('doctor_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained('doctors')->cascadeOnDelete();
            $table->string('day_of_week', 20)->index();
            $table->string('session', 60)->default('Evening Chamber');
            $table->string('branch', 120)->default('Dhanmondi Main');
            $table->string('room', 120)->nullable();
            $table->string('time_range', 60);
            $table->unsignedInteger('slot_duration_minutes')->default(10);
            $table->unsignedInteger('max_patients')->default(20);
            $table->string('status', 20)->default('Active')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('doctor_schedules');
    }
};

