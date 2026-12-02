<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->string('bp', 30)->nullable()->after('notes');
            $table->string('weight', 30)->nullable()->after('bp');
            $table->string('pulse', 30)->nullable()->after('weight');
            $table->string('temperature', 30)->nullable()->after('pulse');
            $table->string('spo2', 30)->nullable()->after('temperature');
            $table->text('initial_complaints')->nullable()->after('spo2');
        });
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->dropColumn([
                'bp',
                'weight',
                'pulse',
                'temperature',
                'spo2',
                'initial_complaints',
            ]);
        });
    }
};

