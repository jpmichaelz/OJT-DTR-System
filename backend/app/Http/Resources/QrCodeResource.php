<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\QrCode;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin QrCode
 */
class QrCodeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'token' => $this->token,
            'is_active' => $this->isActive(),
            'issued_at' => $this->issued_at?->timezone('Asia/Manila')->toIso8601String(),
            'revoked_at' => $this->revoked_at?->timezone('Asia/Manila')->toIso8601String(),
            'revoke_reason' => $this->revoke_reason,
            'issued_by' => $this->whenLoaded('issuer', fn () => $this->issuer !== null ? [
                'id' => $this->issuer->id,
                'name' => $this->issuer->name,
            ] : null),
            'revoked_by' => $this->whenLoaded('revoker', fn () => $this->revoker !== null ? [
                'id' => $this->revoker->id,
                'name' => $this->revoker->name,
            ] : null),
        ];
    }
}
