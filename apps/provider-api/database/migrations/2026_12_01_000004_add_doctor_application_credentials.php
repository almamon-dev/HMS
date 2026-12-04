<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('doctors', function (Blueprint $table) {
            $table->string('bmdc_number', 50)->nullable()->unique();
            $table->string('qualification', 120)->nullable();
            $table->string('institution', 160)->nullable();
            $table->unsignedSmallInteger('graduation_year')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('doctors', function (Blueprint $table) {
            $table->dropUnique(['bmdc_number']);
            $table->dropColumn(['bmdc_number', 'qualification', 'institution', 'graduation_year']);
        });
    }
};
