<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InternDashboardResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var array<string, mixed> $payload */
        $payload = $this->resource;

        return [
            'intern' => $payload['intern'],
            'progress' => $payload['progress'],
            'today' => new DtrRecordResource($payload['today']),
            'recent_records' => DtrRecordResource::collection($payload['recent_records']),
            'recent_activity' => $payload['recent_activity'],
        ];
    }
}
