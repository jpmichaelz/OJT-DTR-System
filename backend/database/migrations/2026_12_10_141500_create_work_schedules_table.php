<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Versioned working schedules; historical versions are never mutated in place.
        Schema::create('work_schedules', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->date('effective_from')->index();
            $table->string('working_days', 20);
            $table->time('morning_in_opens');
            $table->time('morning_in_late_after');
            $table->time('morning_out_opens');
            $table->time('afternoon_in_opens');
            $table->time('afternoon_in_late_after');
            $table->time('afternoon_out_opens');
            $table->time('day_closes');
            $table->unsignedInteger('grace_minutes')->default(0);
            $table->unsignedInteger('required_minutes_per_day');
            $table->unsignedInteger('max_minutes_per_day')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('work_schedules');
    }
};
