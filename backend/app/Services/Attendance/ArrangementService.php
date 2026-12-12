<?php

declare(strict_types=1);

namespace App\Services\Attendance;

use App\Enums\AccountStatus;
use App\Enums\AttendanceArrangement as AttendanceArrangementEnum;
use App\Models\AttendanceArrangement;
use App\Models\AttendanceDay;
use App\Models\InternProfile;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Hours\OjtProgressService;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ArrangementService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly DaySummaryService $daySummaryService,
        private readonly OjtProgressService $ojtProgressService,
    ) {}

    /**
     * List attendance arrangements with optional intern and date-range filters.
     *
     * @return LengthAwarePaginator<int, AttendanceArrangement>
     */
    public function list(
        ?int $internProfileId = null,
        ?string $from = null,
        ?string $to = null,
        int $perPage = 20,
    ): LengthAwarePaginator {
        return AttendanceArrangement::query()
            ->with(['internProfile.user', 'setter'])
            ->when(
                $internProfileId !== null,
                fn (Builder $query) => $query->where('intern_profile_id', $internProfileId),
            )
            ->when(
                $from !== null,
                fn (Builder $query) => $query->whereDate('work_date', '>=', $from),
            )
            ->when(
                $to !== null,
                fn (Builder $query) => $query->whereDate('work_date', '<=', $to),
            )
            ->orderByDesc('work_date')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /**
     * Upsert an intern's attendance arrangement for a single date or inclusive date range.
     *
     * @return Collection<int, AttendanceArrangement>
     */
    public function setForDateRange(
        int $internProfileId,
        string $startDate,
        string $endDate,
        AttendanceArrangementEnum $arrangement,
        User $admin,
        ?string $reason = null,
        ?string $ipAddress = null,
    ): Collection {
        $profile = InternProfile::query()->with('user')->findOrFail($internProfileId);

        return $this->upsertForProfiles(
            profiles: new Collection([$profile]),
            startDate: $startDate,
            endDate: $endDate,
            arrangement: $arrangement,
            admin: $admin,
            reason: $reason,
            ipAddress: $ipAddress,
        );
    }

    /**
     * Upsert an attendance arrangement for all active interns from a given school.
     *
     * @return Collection<int, AttendanceArrangement>
     *
     * @throws ValidationException
     */
    public function setForSchool(
        string $school,
        string $startDate,
        string $endDate,
        AttendanceArrangementEnum $arrangement,
        User $admin,
        ?string $reason = null,
        ?string $ipAddress = null,
    ): Collection {
        $profiles = InternProfile::query()
            ->with('user')
            ->where('school', trim($school))
            ->whereHas('user', fn (Builder $query) => $query->where('account_status', AccountStatus::Active))
            ->get();

        if ($profiles->isEmpty()) {
            throw ValidationException::withMessages([
                'school' => ['No active interns found for the selected school.'],
            ]);
        }

        return $this->upsertForProfiles(
            profiles: $profiles,
            startDate: $startDate,
            endDate: $endDate,
            arrangement: $arrangement,
            admin: $admin,
            reason: $reason,
            ipAddress: $ipAddress,
        );
    }

    /**
     * Shared transactional upsert + audit log writer for one or more intern profiles.
     *
     * @param  Collection<int, InternProfile>  $profiles
     * @return Collection<int, AttendanceArrangement>
     */
    private function upsertForProfiles(
        Collection $profiles,
        string $startDate,
        string $endDate,
        AttendanceArrangementEnum $arrangement,
        User $admin,
        ?string $reason = null,
        ?string $ipAddress = null,
    ): Collection {
        return DB::transaction(function () use (
            $profiles,
            $startDate,
            $endDate,
            $arrangement,
            $admin,
            $reason,
            $ipAddress,
        ): Collection {
            $start = CarbonImmutable::parse($startDate, 'Asia/Manila')->startOfDay();
            $end = CarbonImmutable::parse($endDate, 'Asia/Manila')->startOfDay();
            $period = CarbonPeriod::create($start, $end);

            // Ensure profile->user is eager-loaded once and batch-lock existing rows to avoid N+1 queries.
            $profiles->loadMissing('user');

            $existingByKey = AttendanceArrangement::query()
                ->whereIn('intern_profile_id', $profiles->pluck('id'))
                ->whereDate('work_date', '>=', $start->toDateString())
                ->whereDate('work_date', '<=', $end->toDateString())
                ->lockForUpdate()
                ->get()
                ->keyBy(static fn (AttendanceArrangement $item): string => $item->intern_profile_id.'|'.$item->work_date->toDateString());

            $saved = new Collection;

            foreach ($profiles as $profile) {
                foreach ($period as $date) {
                    $workDate = $date->toDateString();
                    $existing = $existingByKey->get($profile->id.'|'.$workDate);

                    $oldValues = $existing !== null
                        ? [
                            'work_date' => $workDate,
                            'arrangement' => $existing->arrangement->value,
                            'reason' => $existing->reason,
                        ]
                        : null;

                    if ($existing !== null) {
                        $existing->update([
                            'arrangement' => $arrangement,
                            'reason' => $reason,
                            'set_by' => $admin->id,
                        ]);
                        $record = $existing;
                    } else {
                        $record = AttendanceArrangement::create([
                            'intern_profile_id' => $profile->id,
                            'work_date' => $workDate,
                            'arrangement' => $arrangement,
                            'reason' => $reason,
                            'set_by' => $admin->id,
                        ]);
                    }

                    $this->auditLogger->log(
                        actor: $admin,
                        action: 'arrangement.set',
                        subject: $record,
                        oldValues: $oldValues,
                        newValues: [
                            'intern_profile_id' => $profile->id,
                            'work_date' => $workDate,
                            'arrangement' => $arrangement->value,
                        ],
                        reason: $reason,
                        ipAddress: $ipAddress,
                    );

                    // Reuse already-hydrated relations instead of querying per saved row.
                    $record->setRelation('internProfile', $profile);
                    $record->setRelation('setter', $admin);

                    $saved->push($record);
                }
            }

            // Recompute any existing attendance days in the updated range whose arrangement changed.
            $existingDays = AttendanceDay::query()
                ->with(['scans' => fn ($query) => $query->orderBy('id'), 'workSchedule'])
                ->whereIn('intern_profile_id', $profiles->pluck('id'))
                ->whereDate('work_date', '>=', $start->toDateString())
                ->whereDate('work_date', '<=', $end->toDateString())
                ->lockForUpdate()
                ->get();

            $affectedProfileIds = [];
            foreach ($existingDays as $day) {
                if ($day->arrangement === $arrangement) {
                    continue;
                }

                $day->update(['arrangement' => $arrangement]);
                $this->daySummaryService->recalculate($day);
                $affectedProfileIds[$day->intern_profile_id] = true;
            }

            if ($affectedProfileIds !== []) {
                $lockedProfiles = InternProfile::query()
                    ->whereIn('id', array_keys($affectedProfileIds))
                    ->lockForUpdate()
                    ->get();

                foreach ($lockedProfiles as $lockedProfile) {
                    $this->ojtProgressService->recalculate($lockedProfile);
                }
            }

            return $saved;
        });
    }
}
