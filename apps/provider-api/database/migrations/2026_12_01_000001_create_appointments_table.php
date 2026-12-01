<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_no', 40)->unique();
            $table->string('token_serial', 20);
            $table->unsignedBigInteger('patient_user_id')->nullable()->index();
            $table->string('patient_uhid', 40)->nullable()->index();
            $table->string('patient_name', 120);
            $table->string('phone', 30)->index();
            $table->string('gender', 20)->nullable();
            $table->unsignedInteger('age')->nullable();
            $table->string('visit_type', 40)->default('In-Person OPD');
            $table->string('branch_name', 120)->default('Dhaka Main Campus');
            $table->string('department', 120);
            $table->string('doctor_name', 120);
            $table->string('doctor_staff_id', 40)->nullable();
            $table->string('chamber_room', 60)->nullable();
            $table->date('appointment_date')->index();
            $table->string('slot_time', 40);
            $table->string('priority', 30)->default('Normal');
            $table->string('source', 30)->default('Online');
            $table->decimal('fee_amount', 10, 2)->default(0);
            $table->string('payment_status', 30)->default('Pending');
            $table->string('status', 30)->default('Pending')->index();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['doctor_name', 'appointment_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointments');
    }
};

