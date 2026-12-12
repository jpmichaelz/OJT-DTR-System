<?php

declare(strict_types=1);

namespace App\Services\Hours;

use App\Enums\AttendanceArrangement;
use App\Enums\AttendanceSession;
use App\Models\AttendanceDay;
use App\Models\AttendanceScan;
use App\Models\WorkSchedule;
use Carbon\CarbonInterface;

class RenderedHoursCalculator
{
    /**
     * Calculate valid rendered minutes for a day's scans under a schedule and arrangement.
     *
     * Morning and afternoon blocks are summed independently so lunch breaks are never bridged,
     * and the daily total is capped at max_minutes_per_day (D3).
     *
     * @param  iterable<int|string, AttendanceScan>  $scans
     */
    public function calculate(
        iterable $scans,
        WorkSchedule $schedule,
        AttendanceArrangement $arrangement = AttendanceArrangement::FullDay,
    ): int {
        $effective = AttendanceDay::resolveEffectiveScans($scans);

        $morningMinutes = 0;
        if (
            $arrangement !== AttendanceArrangement::AfternoonOnly
            && isset($effective[AttendanceSession::MorningIn->value], $effective[AttendanceSession::MorningOut->value])
        ) {
            $morningMinutes = $this->wholeMinutesBetween(
                $effective[AttendanceSession::MorningIn->value]->recorded_at,
                $effective[AttendanceSession::MorningOut->value]->recorded_at,
            );
        }

        $afternoonMinutes = 0;
        if (
            $arrangement !== AttendanceArrangement::MorningOnly
            && isset($effective[AttendanceSession::AfternoonIn->value], $effective[AttendanceSession::AfternoonOut->value])
        ) {
            $afternoonMinutes = $this->wholeMinutesBetween(
                $effective[AttendanceSession::AfternoonIn->value]->recorded_at,
                $effective[AttendanceSession::AfternoonOut->value]->recorded_at,
            );
        }

        // Never bridge across lunch; sum only paired blocks and enforce the daily cap.
        $total = $morningMinutes + $afternoonMinutes;

        if ($schedule->max_minutes_per_day !== null) {
            $total = min($total, $schedule->max_minutes_per_day);
        }

        return $total;
    }

    /**
     * Floor whole minutes elapsed between two timestamps; clamps negative spans to zero.
     */
    private function wholeMinutesBetween(CarbonInterface $in, CarbonInterface $out): int
    {
        $diffSeconds = $out->getTimestamp() - $in->getTimestamp();

        return $diffSeconds > 0 ? intdiv($diffSeconds, 60) : 0;
    }
}
