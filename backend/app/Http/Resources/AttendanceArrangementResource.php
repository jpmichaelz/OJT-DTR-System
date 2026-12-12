<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\AttendanceArrangement;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin AttendanceArrangement
 */
class AttendanceArrangementResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'intern_profile_id' => $this->intern_profile_id,
            'work_date' => $this->work_date->toDateString(),
            'arrangement' => $this->arrangement->value,
            'reason' => $this->reason,
            'set_by' => $this->set_by,
            'intern' => $this->whenLoaded('internProfile', fn (): array => [
                'id' => $this->internProfile->id,
                'user_id' => $this->internProfile->user_id,
                'intern_code' => $this->internProfile->intern_code,
                'full_name' => ($this->internProfile->relationLoaded('user') ? $this->internProfile->user?->name : null)
                    ?? trim(implode(' ', array_filter([
                        $this->internProfile->first_name,
                        $this->internProfile->middle_name,
                        $this->internProfile->last_name,
                    ]))),
            ]),
            'setter' => $this->whenLoaded('setter', fn (): array => [
                'id' => $this->setter->id,
                'name' => $this->setter->name,
            ]),
            'created_at' => $this->created_at?->timezone('Asia/Manila')->toIso8601String(),
            'updated_at' => $this->updated_at?->timezone('Asia/Manila')->toIso8601String(),
        ];
    }
}
