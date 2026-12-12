<?php

declare(strict_types=1);

namespace App\Services\Attendance;

use App\Enums\AttendanceArrangement;
use App\Enums\AttendanceSession;
use App\Enums\AttendanceStatus;
use App\Models\AttendanceDay;
use App\Models\AttendanceScan;
use App\Models\InternProfile;
use App\Services\Hours\OjtProgress;
use App\Services\Hours\OjtProgressService;
use App\Services\Hours\RenderedHoursCalculator;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class DaySummaryService
{
    public function __construct(
        private readonly RenderedHoursCalculator $renderedHoursCalculator,
        private readonly OjtProgressService $ojtProgressService,
    ) {}

    /**
     * Recompute rendered_minutes and daily status for an AttendanceDay from its effective scans.
     *
     * Holiday exclusions are never applied to rendered_minutes; they are applied when summing OJT progress.
     */
    public function recalculate(AttendanceDay $day): AttendanceDay
    {
        if (! $day->relationLoaded('scans')) {
            $day->load(['scans' => fn ($query) => $query->orderBy('id')]);
        }

        if (! $day->relationLoaded('workSchedule')) {
            $day->load('workSchedule');
        }

        $effectiveScans = $day->effectiveScans();
        $renderedMinutes = $this->renderedHoursCalculator->calculate(
            $effectiveScans,
            $day->workSchedule,
            $day->arrangement,
        );

        $status = $this->deriveStatus($day->arrangement, $effectiveScans);

        $day->update([
            'rendered_minutes' => $renderedMinutes,
            'status' => $status,
        ]);

        return $day;
    }

    /**
     * Transactionally recalculate a day's summary and the owning intern's cumulative OJT progress.
     */
    public function recalculateWithProgress(
        AttendanceDay $day,
        ?InternProfile $intern = null,
        ?CarbonImmutable $now = null,
    ): OjtProgress {
        return DB::transaction(function () use ($day, $intern, $now): OjtProgress {
            $internId = $intern?->id ?? $day->intern_profile_id;
            $lockedIntern = InternProfile::query()->whereKey($internId)->lockForUpdate()->firstOrFail();

            $this->recalculate($day);

            return $this->ojtProgressService->recalculate($lockedIntern, $now);
        });
    }

    /**
     * Derive the daily attendance status from arrangement requirements and effective scans.
     *
     * @param  array<string, AttendanceScan>  $effectiveScans
     */
    private function deriveStatus(AttendanceArrangement $arrangement, array $effectiveScans): AttendanceStatus
    {
        if ($effectiveScans === []) {
            return AttendanceStatus::Absent;
        }

        $requiredSessions = AttendanceSession::requiredForArrangement($arrangement);

        foreach ($requiredSessions as $session) {
            if (! isset($effectiveScans[$session->value])) {
                return AttendanceStatus::Incomplete;
            }
        }

        foreach ($requiredSessions as $session) {
            if ($session->isTimeIn() && $effectiveScans[$session->value]->is_late) {
                return AttendanceStatus::Late;
            }
        }

        return AttendanceStatus::Present;
    }
}
