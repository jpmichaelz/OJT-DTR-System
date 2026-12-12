<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\AccountStatus;
use App\Enums\OjtStatus;
use App\Enums\UserRole;
use App\Models\InternProfile;
use App\Models\User;
use App\Services\Hours\OjtProgressService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InternService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly OjtProgressService $ojtProgressService,
    ) {}

    /**
     * @return LengthAwarePaginator<int, User>
     */
    public function list(
        ?string $search = null,
        ?AccountStatus $accountStatus = null,
        ?OjtStatus $ojtStatus = null,
        int $perPage = 15,
    ): LengthAwarePaginator {
        return User::query()
            ->where('role', UserRole::Intern)
            ->when(
                $accountStatus !== null,
                fn (Builder $query) => $query->where('account_status', $accountStatus),
                fn (Builder $query) => $query->whereIn('account_status', [
                    AccountStatus::Active,
                    AccountStatus::Disabled,
                ]),
            )
            ->when(
                $ojtStatus !== null,
                fn (Builder $query) => $query->whereHas(
                    'internProfile',
                    fn (Builder $profileQuery) => $profileQuery->where('ojt_status', $ojtStatus),
                ),
            )
            ->when($search !== null && trim($search) !== '', function (Builder $query) use ($search): void {
                $term = '%'.trim($search).'%';

                $query->where(function (Builder $subQuery) use ($term): void {
                    $subQuery->where('name', 'like', $term)
                        ->orWhere('email', 'like', $term)
                        ->orWhereHas('internProfile', function (Builder $profileQuery) use ($term): void {
                            $profileQuery->where('intern_code', 'like', $term)
                                ->orWhere('first_name', 'like', $term)
                                ->orWhere('last_name', 'like', $term)
                                ->orWhere('school', 'like', $term)
                                ->orWhere('course', 'like', $term);
                        });
                });
            })
            ->with('internProfile')
            ->latest()
            ->paginate($perPage);
    }

    /**
     * @throws ValidationException
     */
    public function find(User $intern): User
    {
        $this->ensureManagedIntern($intern);

        return $intern->loadMissing('internProfile');
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws ValidationException
     */
    public function update(User $intern, array $data, User $admin, ?string $ipAddress = null): User
    {
        $this->ensureManagedIntern($intern);

        return DB::transaction(function () use ($intern, $data, $admin, $ipAddress): User {
            /** @var InternProfile $profile */
            $profile = $intern->internProfile()->lockForUpdate()->firstOrFail();

            $reason = isset($data['reason']) ? (string) $data['reason'] : null;
            unset($data['reason']);

            $updates = [];
            $oldValues = [];
            $newValues = [];

            $directFields = [
                'last_name',
                'first_name',
                'middle_name',
                'school',
                'course',
                'contact_number',
                'start_date',
                'expected_end_date',
            ];

            foreach ($directFields as $field) {
                if (! array_key_exists($field, $data)) {
                    continue;
                }

                $current = in_array($field, ['start_date', 'expected_end_date'], true)
                    ? $profile->{$field}?->toDateString()
                    : $profile->{$field};

                $incoming = $data[$field];

                if ($current !== $incoming) {
                    $updates[$field] = $incoming;
                    $oldValues[$field] = $current;
                    $newValues[$field] = $incoming;
                }
            }

            if (array_key_exists('required_hours', $data)) {
                $newMinutes = (int) $data['required_hours'] * 60;

                if ($profile->required_minutes !== $newMinutes) {
                    $updates['required_minutes'] = $newMinutes;
                    $oldValues['required_minutes'] = $profile->required_minutes;
                    $oldValues['required_hours'] = round($profile->required_minutes / 60, 2);
                    $newValues['required_minutes'] = $newMinutes;
                    $newValues['required_hours'] = (int) $data['required_hours'];
                }
            }

            if ($updates !== []) {
                $profile->update($updates);

                if (array_key_exists('required_minutes', $updates)) {
                    $this->ojtProgressService->recalculate($profile);
                }

                $fullName = collect([
                    $profile->first_name,
                    $profile->middle_name,
                    $profile->last_name,
                ])->filter()->implode(' ');

                if ($intern->name !== $fullName) {
                    $intern->update(['name' => $fullName]);
                }

                $this->auditLogger->log(
                    actor: $admin,
                    action: 'intern.updated',
                    subject: $intern,
                    oldValues: $oldValues,
                    newValues: $newValues,
                    reason: $reason,
                    ipAddress: $ipAddress,
                );
            }

            return $intern->fresh('internProfile');
        });
    }

    /**
     * @throws ValidationException
     */
    public function updateStatus(
        User $intern,
        AccountStatus $status,
        User $admin,
        ?string $reason = null,
        ?string $ipAddress = null,
    ): User {
        $this->ensureManagedIntern($intern);

        if (! in_array($status, [AccountStatus::Active, AccountStatus::Disabled], true)) {
            throw ValidationException::withMessages([
                'account_status' => ['Intern account status can only be set to active or disabled.'],
            ]);
        }

        if ($intern->account_status === $status) {
            return $intern->loadMissing('internProfile');
        }

        return DB::transaction(function () use ($intern, $status, $admin, $reason, $ipAddress): User {
            $oldStatus = $intern->account_status;

            $intern->update([
                'account_status' => $status,
            ]);

            if ($status === AccountStatus::Disabled) {
                $intern->tokens()->delete();
            }

            $this->auditLogger->log(
                actor: $admin,
                action: $status === AccountStatus::Disabled ? 'intern.deactivated' : 'intern.activated',
                subject: $intern,
                oldValues: ['account_status' => $oldStatus->value],
                newValues: ['account_status' => $status->value],
                reason: $reason,
                ipAddress: $ipAddress,
            );

            return $intern->fresh('internProfile');
        });
    }

    /**
     * @throws ValidationException
     */
    private function ensureManagedIntern(User $user): void
    {
        if (
            ! $user->isIntern()
            || ! in_array($user->account_status, [AccountStatus::Active, AccountStatus::Disabled], true)
        ) {
            throw ValidationException::withMessages([
                'intern' => ['Only approved or disabled intern accounts can be managed here.'],
            ]);
        }
    }
}
