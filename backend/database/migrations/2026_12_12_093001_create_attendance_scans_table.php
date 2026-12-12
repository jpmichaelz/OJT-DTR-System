<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the immutable append-only attendance scans log table.
     */
    public function up(): void
    {
        Schema::create('attendance_scans', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('attendance_day_id')->constrained('attendance_days')->restrictOnDelete();
            $table->string('scan_type', 32);
            $table->dateTime('recorded_at');
            $table->string('method', 32);
            $table->boolean('is_late')->default(false);
            $table->foreignId('qr_code_id')->nullable()->constrained('qr_codes')->restrictOnDelete();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->foreignId('corrects_scan_id')->nullable()->constrained('attendance_scans')->restrictOnDelete();
            $table->boolean('is_voided')->default(false);
            $table->string('reason', 500)->nullable();
            $table->dateTime('created_at')->useCurrent();

            // Enforce at most one original (non-correction) scan per day and scan_type across MySQL and SQLite.
            $table->string('original_scan_key', 32)
                ->nullable()
                ->storedAs('CASE WHEN corrects_scan_id IS NULL THEN scan_type ELSE NULL END');

            $table->unique(['attendance_day_id', 'original_scan_key'], 'attendance_scans_unique_original');
            $table->index(['attendance_day_id', 'scan_type']);
            $table->index('recorded_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('attendance_scans');
    }
};
