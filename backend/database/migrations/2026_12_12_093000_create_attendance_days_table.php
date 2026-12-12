<?php

declare(strict_types=1);

use App\Enums\AttendanceArrangement;
use App\Enums\AttendanceStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the derived daily attendance summary table (one row per intern per Manila date).
     */
    public function up(): void
    {
        Schema::create('attendance_days', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('intern_profile_id')->constrained('intern_profiles')->restrictOnDelete();
            $table->date('work_date');
            $table->foreignId('work_schedule_id')->constrained('work_schedules')->restrictOnDelete();
            $table->string('arrangement', 32)->default(AttendanceArrangement::FullDay->value);
            $table->string('status', 32)->default(AttendanceStatus::Incomplete->value);
            $table->unsignedInteger('rendered_minutes')->default(0);
            $table->string('remarks', 500)->nullable();
            $table->timestamps();

            $table->unique(['intern_profile_id', 'work_date']);
            $table->index('work_date');
            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('attendance_days');
    }
};
