<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('doctor_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained('doctors')->cascadeOnDelete();
            $table->string('kind', 32);
            $table->string('mime_type', 40);
            $table->longText('encoded_content');
            $table->unique(['doctor_id', 'kind']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('doctor_documents');
    }
};
