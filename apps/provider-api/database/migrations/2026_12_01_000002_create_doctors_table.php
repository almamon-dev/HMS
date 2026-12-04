<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('doctors', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable()->index();
            $table->string('staff_id', 40)->unique();
            $table->string('name', 120);
            $table->string('title', 160)->default('Consultant Specialist');
            $table->string('designation', 60)->default('Consultant');
            $table->string('department', 100)->index();
            $table->string('email', 150)->nullable()->unique();
            $table->string('phone', 40)->nullable();
            $table->string('chamber_room', 80)->default('OPD Chamber 301');
            $table->json('branches')->nullable();
            $table->json('days')->nullable();
            $table->decimal('opd_fee', 10, 2)->default(1200);
            $table->decimal('video_fee', 10, 2)->default(1000);
            $table->unsignedInteger('experience_years')->default(8);
            $table->string('status', 30)->default('Active')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('doctors');
    }
};

