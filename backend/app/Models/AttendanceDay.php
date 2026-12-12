<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AttendanceArrangement;
use App\Enums\AttendanceSession;
use App\Enums\AttendanceStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'intern_profile_id',
    'work_date',
    'work_schedule_id',
    'arrangement',
    'status',
    'rendered_minutes',
    'remarks',
])]
class AttendanceDay extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'work_date' => 'date',
            'arrangement' => AttendanceArrangement::class,
            'status' => AttendanceStatus::class,
            'rendered_minutes' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<InternProfile, $this>
     */
    public function internProfile(): BelongsTo
    {
        return $this->belongsTo(InternProfile::class);
    }

    /**
     * @return BelongsTo<WorkSchedule, $this>
     */
    public function workSchedule(): BelongsTo
    {
        return $this->belongsTo(WorkSchedule::class);
    }

    /**
     * @return HasMany<AttendanceScan, $this>
     */
    public function scans(): HasMany
    {
        return $this->hasMany(AttendanceScan::class);
    }

    /**
     * Resolve effective (latest non-voided) scans keyed by AttendanceSession value.
     *
     * Follows each scan_type's correction chain so superseded or voided originals are respected.
     *
     * @return array<string, AttendanceScan>
     */
    public function effectiveScans(): array
    {
        $scans = $this->relationLoaded('scans')
            ? $this->scans
            : $this->scans()->orderBy('id')->get();

        // Index correction children by the scan id they supersede.
        $correctionsByParent = [];
        foreach ($scans as $scan) {
            if ($scan->corrects_scan_id !== null) {
                $correctionsByParent[$scan->corrects_scan_id] = $scan;
            }
        }

        $effective = [];
        foreach (AttendanceSession::cases() as $session) {
            $original = $scans->first(
                static fn (AttendanceScan $scan): bool => $scan->scan_type === $session && $scan->corrects_scan_id === null,
            );

            if ($original === null) {
                continue;
            }

            // Walk the correction chain to its latest node.
            $current = $original;
            while (isset($correctionsByParent[$current->id])) {
                $current = $correctionsByParent[$current->id];
            }

            if (! $current->is_voided) {
                $effective[$session->value] = $current;
            }
        }

        return $effective;
    }
}
