<?php

declare(strict_types=1);

namespace App\Services\Audit;

use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class AuditLogService
{
    /**
     * List read-only audit log entries with optional action, admin, and Manila date range filters.
     *
     * @return LengthAwarePaginator<int, AuditLog>
     */
    public function list(
        ?string $action = null,
        ?int $userId = null,
        ?string $from = null,
        ?string $to = null,
        int $perPage = 20,
    ): LengthAwarePaginator {
        return AuditLog::query()
            ->with('user')
            ->when(
                $action !== null && trim($action) !== '',
                fn (Builder $query) => $query->where('action', trim($action)),
            )
            ->when(
                $userId !== null,
                fn (Builder $query) => $query->where('user_id', $userId),
            )
            ->when(
                $from !== null,
                function (Builder $query) use ($from): void {
                    // Convert Asia/Manila start of day to UTC for indexed created_at comparison.
                    $startUtc = CarbonImmutable::parse($from, 'Asia/Manila')->startOfDay()->utc();
                    $query->where('created_at', '>=', $startUtc);
                },
            )
            ->when(
                $to !== null,
                function (Builder $query) use ($to): void {
                    // Convert Asia/Manila end of day to UTC for indexed created_at comparison.
                    $endUtc = CarbonImmutable::parse($to, 'Asia/Manila')->endOfDay()->utc();
                    $query->where('created_at', '<=', $endUtc);
                },
            )
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /**
     * Return available filter options (distinct actions and admin actors) for the audit log UI.
     *
     * @return array{actions: list<string>, admins: list<array{id: int, name: string}>}
     */
    public function filterOptions(): array
    {
        $actions = AuditLog::query()
            ->select('action')
            ->distinct()
            ->orderBy('action')
            ->pluck('action')
            ->map(static fn (mixed $action): string => (string) $action)
            ->values()
            ->all();

        $admins = User::query()
            ->where('role', UserRole::Admin)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(static fn (User $admin): array => [
                'id' => $admin->id,
                'name' => $admin->name,
            ])
            ->values()
            ->all();

        return [
            'actions' => $actions,
            'admins' => $admins,
        ];
    }
}
