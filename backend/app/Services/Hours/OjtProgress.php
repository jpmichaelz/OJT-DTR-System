<?php

declare(strict_types=1);

namespace App\Services\Hours;

use App\Enums\OjtStatus;
use Carbon\CarbonImmutable;

final readonly class OjtProgress
{
    public function __construct(
        public int $requiredMinutes,
        public int $completedMinutes,
        public int $remainingMinutes,
        public float $requiredHours,
        public float $completedHours,
        public float $remainingHours,
        public float $progressPercent,
        public OjtStatus $ojtStatus,
        public ?CarbonImmutable $completedAt,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'required_minutes' => $this->requiredMinutes,
            'completed_minutes' => $this->completedMinutes,
            'remaining_minutes' => $this->remainingMinutes,
            'required_hours' => $this->requiredHours,
            'completed_hours' => $this->completedHours,
            'remaining_hours' => $this->remainingHours,
            'progress_percent' => $this->progressPercent,
            'ojt_status' => $this->ojtStatus->value,
            'completed_at' => $this->completedAt?->setTimezone('Asia/Manila')->toIso8601String(),
        ];
    }
}
