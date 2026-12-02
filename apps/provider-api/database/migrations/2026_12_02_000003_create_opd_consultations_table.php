<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('opd_consultations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->nullable()->constrained('doctors')->cascadeOnDelete();
            $table->string('doctor_name', 120)->index();
            $table->foreignId('appointment_id')->nullable()->constrained('appointments')->nullOnDelete();
            $table->string('patient_uhid', 50)->nullable()->index();
            $table->string('patient_name', 120);
            $table->unsignedInteger('age')->nullable();
            $table->string('gender', 20)->nullable();
            $table->timestamp('consulted_at')->useCurrent();
            $table->text('chief_complaints')->nullable();
            $table->text('history_of_present_illness')->nullable();
            $table->json('vitals')->nullable();
            $table->text('clinical_findings')->nullable();
            $table->text('diagnosis')->nullable();
            $table->json('investigations_ordered')->nullable();
            $table->text('treatment_plan')->nullable();
            $table->string('follow_up_days', 40)->default('7 Days');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('opd_consultations');
    }
};

