<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Per-intern, per-date attendance arrangement overrides (absence of a row means full_day).
        Schema::create('attendance_arrangements', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('intern_profile_id')->constrained('intern_profiles')->restrictOnDelete();
            $table->date('work_date')->index();
            $table->string('arrangement', 30);
            $table->string('reason', 500)->nullable();
            $table->foreignId('set_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['intern_profile_id', 'work_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_arrangements');
    }
};
