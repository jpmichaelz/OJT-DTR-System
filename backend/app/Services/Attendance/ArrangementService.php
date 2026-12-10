<?php

declare(strict_types=1);

namespace App\Services\Attendance;

use App\Enums\AccountStatus;
use App\Enums\AttendanceArrangement as AttendanceArrangementEnum;
use App\Models\AttendanceArrangement;
use App\Models\InternProfile;
use App\Models\User;
use App\Services\AuditLogger;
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
        $profile = InternProfile::query()->findOrFail($internProfileId);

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
            $period = CarbonPeriod::create(
                CarbonImmutable::parse($startDate, 'Asia/Manila')->startOfDay(),
                CarbonImmutable::parse($endDate, 'Asia/Manila')->startOfDay(),
            );

            $saved = new Collection;

            foreach ($profiles as $profile) {
                foreach ($period as $date) {
                    $workDate = $date->toDateString();

                    $existing = AttendanceArrangement::query()
                        ->where('intern_profile_id', $profile->id)
                        ->whereDate('work_date', $workDate)
                        ->lockForUpdate()
                        ->first();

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
                        $record = $existing->fresh();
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

                    $saved->push($record->load(['internProfile.user', 'setter']));
                }
            }

            return $saved;
        });
    }
}
