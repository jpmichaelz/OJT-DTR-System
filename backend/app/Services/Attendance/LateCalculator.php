<?php

declare(strict_types=1);

namespace App\Services\Attendance;

use App\Enums\AttendanceSession;
use App\Models\WorkSchedule;
use Carbon\CarbonImmutable;

class LateCalculator
{
    /**
     * Determine whether a scan timestamp is late per Decision D2:
     * strictly after (late_after + grace_minutes) for Morning In and Afternoon In.
     */
    public function isLate(
        CarbonImmutable $manilaTime,
        WorkSchedule $schedule,
        AttendanceSession $session,
    ): bool {
        if (! $session->isTimeIn()) {
            return false;
        }

        $localTime = $manilaTime->setTimezone('Asia/Manila');
        $lateAfterTime = $session === AttendanceSession::MorningIn
            ? $schedule->morning_in_late_after
            : $schedule->afternoon_in_late_after;

        $deadline = CarbonImmutable::parse(
            "{$localTime->toDateString()} {$lateAfterTime}",
            'Asia/Manila',
        )->addMinutes($schedule->grace_minutes);

        return $localTime->greaterThan($deadline);
    }
}
