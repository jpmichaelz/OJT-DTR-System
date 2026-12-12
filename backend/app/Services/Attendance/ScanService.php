<?php

declare(strict_types=1);

namespace App\Services\Attendance;

use App\Enums\AccountStatus;
use App\Enums\AttendanceArrangement as AttendanceArrangementEnum;
use App\Enums\AttendanceSession;
use App\Enums\AttendanceStatus;
use App\Enums\ScanMethod;
use App\Enums\ScanResultState;
use App\Models\AttendanceArrangement;
use App\Models\AttendanceDay;
use App\Models\AttendanceScan;
use App\Models\InternProfile;
use App\Models\QrCode;
use App\Models\User;
use App\Services\Schedule\ScheduleService;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class ScanService
{
    public function __construct(
        private readonly ScheduleService $scheduleService,
        private readonly SessionResolver $sessionResolver,
        private readonly LateCalculator $lateCalculator,
    ) {}

    /**
     * Validate a scanned QR token and record the resolved attendance action inside a locked transaction.
     */
    public function process(string $token, User $admin, ?CarbonImmutable $now = null): ScanResult
    {
        $manilaNow = ($now ?? CarbonImmutable::now('Asia/Manila'))->setTimezone('Asia/Manila');
        $utcNow = $manilaNow->utc();
        $workDate = $manilaNow->toDateString();

        $trimmedToken = trim($token);
        if ($trimmedToken === '') {
            return new ScanResult(state: ScanResultState::InvalidQr, recordedAt: $manilaNow, workDate: $workDate);
        }

        // Resolve QR token to an active (non-revoked) QR record and its intern account.
        $qrCode = QrCode::query()
            ->with('internProfile.user')
            ->where('token', $trimmedToken)
            ->first();

        if ($qrCode === null || ! $qrCode->isActive()) {
            return new ScanResult(state: ScanResultState::InvalidQr, recordedAt: $manilaNow, workDate: $workDate);
        }

        $intern = $qrCode->internProfile;
        $internUser = $intern?->user;

        if ($intern === null || $internUser === null) {
            return new ScanResult(state: ScanResultState::InvalidQr, recordedAt: $manilaNow, workDate: $workDate);
        }

        // Reject interns whose account is Pending, Rejected, or Disabled.
        if ($internUser->account_status !== AccountStatus::Active) {
            return new ScanResult(
                state: ScanResultState::NotApproved,
                internName: $internUser->name,
                internCode: $intern->intern_code,
                recordedAt: $manilaNow,
                workDate: $workDate,
            );
        }

        // Resolve the effective schedule version for the Asia/Manila work date.
        $schedule = $this->scheduleService->resolveForDate($workDate);
        if ($schedule === null) {
            return new ScanResult(
                state: ScanResultState::InvalidTime,
                internName: $internUser->name,
                internCode: $intern->intern_code,
                recordedAt: $manilaNow,
                workDate: $workDate,
            );
        }

        // Resolve per-date attendance arrangement override; default to Full Day.
        $arrangementRecord = AttendanceArrangement::query()
            ->where('intern_profile_id', $intern->id)
            ->whereDate('work_date', $workDate)
            ->first();

        $arrangement = $arrangementRecord?->arrangement ?? AttendanceArrangementEnum::FullDay;
        $requiredSessions = AttendanceSession::requiredForArrangement($arrangement);

        return DB::transaction(function () use (
            $intern,
            $internUser,
            $qrCode,
            $admin,
            $schedule,
            $arrangement,
            $requiredSessions,
            $manilaNow,
            $utcNow,
            $workDate,
        ): ScanResult {
            // Lock the intern profile row to serialize concurrent scans for the same intern.
            InternProfile::query()->whereKey($intern->id)->lockForUpdate()->first();

            $day = AttendanceDay::query()
                ->with('scans')
                ->where('intern_profile_id', $intern->id)
                ->whereDate('work_date', $workDate)
                ->first();

            $effectiveScans = $day !== null ? $day->effectiveScans() : [];

            // Check whether all required sessions for today's arrangement are already complete.
            if ($this->allRequiredRecorded($requiredSessions, $effectiveScans)) {
                return new ScanResult(
                    state: ScanResultState::Completed,
                    internName: $internUser->name,
                    internCode: $intern->intern_code,
                    recordedAt: $manilaNow,
                    workDate: $workDate,
                );
            }

            // Determine eligible session for current Manila time, schedule, and arrangement.
            $session = $this->sessionResolver->resolve($manilaNow, $schedule, $arrangement);
            if ($session === null) {
                return new ScanResult(
                    state: ScanResultState::InvalidTime,
                    internName: $internUser->name,
                    internCode: $intern->intern_code,
                    recordedAt: $manilaNow,
                    workDate: $workDate,
                );
            }

            // Reject duplicate scans for the same session.
            if (isset($effectiveScans[$session->value])) {
                return new ScanResult(
                    state: ScanResultState::Duplicate,
                    internName: $internUser->name,
                    internCode: $intern->intern_code,
                    session: $session,
                    recordedAt: $manilaNow,
                    workDate: $workDate,
                );
            }

            $isLate = $this->lateCalculator->isLate($manilaNow, $schedule, $session);

            if ($day === null) {
                $day = AttendanceDay::create([
                    'intern_profile_id' => $intern->id,
                    'work_date' => $workDate,
                    'work_schedule_id' => $schedule->id,
                    'arrangement' => $arrangement,
                    'status' => AttendanceStatus::Incomplete,
                    'rendered_minutes' => 0,
                ]);
            }

            try {
                $scan = AttendanceScan::create([
                    'attendance_day_id' => $day->id,
                    'scan_type' => $session,
                    'recorded_at' => $utcNow,
                    'method' => ScanMethod::Qr,
                    'is_late' => $isLate,
                    'qr_code_id' => $qrCode->id,
                    'recorded_by' => $admin->id,
                    'is_voided' => false,
                ]);
            } catch (UniqueConstraintViolationException) {
                return new ScanResult(
                    state: ScanResultState::Duplicate,
                    internName: $internUser->name,
                    internCode: $intern->intern_code,
                    session: $session,
                    recordedAt: $manilaNow,
                    workDate: $workDate,
                );
            }

            // Update day status snapshot based on effective scans (full hour calculation added in Phase 6).
            $effectiveScans[$session->value] = $scan;
            $day->update([
                'status' => $this->deriveStatus($requiredSessions, $effectiveScans),
            ]);

            return new ScanResult(
                state: ScanResultState::Success,
                internName: $internUser->name,
                internCode: $intern->intern_code,
                session: $session,
                isLate: $isLate,
                recordedAt: $manilaNow,
                workDate: $workDate,
                scanId: $scan->id,
            );
        });
    }

    /**
     * Check whether every required session for the arrangement has an effective scan.
     *
     * @param  list<AttendanceSession>  $requiredSessions
     * @param  array<string, AttendanceScan>  $effectiveScans
     */
    private function allRequiredRecorded(array $requiredSessions, array $effectiveScans): bool
    {
        foreach ($requiredSessions as $required) {
            if (! isset($effectiveScans[$required->value])) {
                return false;
            }
        }

        return true;
    }

    /**
     * Derive daily attendance status from required sessions and effective scans.
     *
     * @param  list<AttendanceSession>  $requiredSessions
     * @param  array<string, AttendanceScan>  $effectiveScans
     */
    private function deriveStatus(array $requiredSessions, array $effectiveScans): AttendanceStatus
    {
        if (! $this->allRequiredRecorded($requiredSessions, $effectiveScans)) {
            return AttendanceStatus::Incomplete;
        }

        foreach ($effectiveScans as $scan) {
            if ($scan->scan_type->isTimeIn() && $scan->is_late) {
                return AttendanceStatus::Late;
            }
        }

        return AttendanceStatus::Present;
    }
}
