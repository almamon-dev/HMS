<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('doctor_prescriptions', function (Blueprint $table) {
            $table->id();
            $table->string('rx_number', 40)->unique();
            $table->foreignId('doctor_id')->nullable()->constrained('doctors')->cascadeOnDelete();
            $table->string('doctor_name', 120)->index();
            $table->string('uhid', 50)->nullable()->index();
            $table->string('patient_name', 120);
            $table->unsignedInteger('age')->nullable();
            $table->string('gender', 20)->nullable();
            $table->timestamp('prescribed_at')->useCurrent();
            $table->text('diagnosis')->nullable();
            $table->json('medicines')->nullable();
            $table->json('advice')->nullable();
            $table->json('tests_advised')->nullable();
            $table->string('follow_up', 120)->nullable();
            $table->text('follow_up_instructions')->nullable();
            $table->string('status', 40)->default('Active E-Rx')->index();
            $table->json('vitals')->nullable();
            $table->json('case_study')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('doctor_prescriptions');
    }
};

