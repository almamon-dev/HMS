<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->decimal('paid_amount', 10, 2)->default(0)->after('fee_amount');
            $table->string('payment_method', 30)->nullable()->after('payment_status');
            $table->timestamp('collected_at')->nullable()->after('payment_method');
        });
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->dropColumn(['paid_amount', 'payment_method', 'collected_at']);
        });
    }
};

