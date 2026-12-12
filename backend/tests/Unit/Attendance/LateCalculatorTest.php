<?php

declare(strict_types=1);

use App\Enums\AttendanceSession;
use App\Models\WorkSchedule;
use App\Services\Attendance\LateCalculator;
use Carbon\CarbonImmutable;

function makeLateSchedule(int $graceMinutes = 15): WorkSchedule
{
    return new WorkSchedule([
        'name' => 'Standard',
        'working_days' => '1,2,3,4,5',
        'morning_in_opens' => '07:00:00',
        'morning_in_late_after' => '08:00:00',
        'morning_out_opens' => '12:00:00',
        'afternoon_in_opens' => '13:00:00',
        'afternoon_in_late_after' => '13:00:00',
        'afternoon_out_opens' => '17:00:00',
        'day_closes' => '20:00:00',
        'grace_minutes' => $graceMinutes,
        'required_minutes_per_day' => 600,
        'max_minutes_per_day' => 600,
    ]);
}

it('evaluates morning time-in against late_after plus grace_minutes', function (): void {
    $calculator = new LateCalculator;
    $schedule = makeLateSchedule(graceMinutes: 15);

    expect($calculator->isLate(CarbonImmutable::parse('2026-12-14 08:00:00', 'Asia/Manila'), $schedule, AttendanceSession::MorningIn))
        ->toBeFalse()
        ->and($calculator->isLate(CarbonImmutable::parse('2026-12-14 08:15:00', 'Asia/Manila'), $schedule, AttendanceSession::MorningIn))
        ->toBeFalse()
        ->and($calculator->isLate(CarbonImmutable::parse('2026-12-14 08:15:01', 'Asia/Manila'), $schedule, AttendanceSession::MorningIn))
        ->toBeTrue();
});

it('evaluates afternoon time-in against afternoon_in_late_after plus grace_minutes', function (): void {
    $calculator = new LateCalculator;
    $schedule = makeLateSchedule(graceMinutes: 10);

    expect($calculator->isLate(CarbonImmutable::parse('2026-12-14 13:10:00', 'Asia/Manila'), $schedule, AttendanceSession::AfternoonIn))
        ->toBeFalse()
        ->and($calculator->isLate(CarbonImmutable::parse('2026-12-14 13:10:01', 'Asia/Manila'), $schedule, AttendanceSession::AfternoonIn))
        ->toBeTrue();
});

it('never marks time-out sessions as late', function (): void {
    $calculator = new LateCalculator;
    $schedule = makeLateSchedule(graceMinutes: 0);

    expect($calculator->isLate(CarbonImmutable::parse('2026-12-14 12:45:00', 'Asia/Manila'), $schedule, AttendanceSession::MorningOut))
        ->toBeFalse()
        ->and($calculator->isLate(CarbonImmutable::parse('2026-12-14 19:55:00', 'Asia/Manila'), $schedule, AttendanceSession::AfternoonOut))
        ->toBeFalse();
});
