<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\InternProfile;
use App\Models\QrCode;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<QrCode>
 */
class QrCodeFactory extends Factory
{
    protected $model = QrCode::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'intern_profile_id' => InternProfile::factory(),
            'token' => bin2hex(random_bytes(32)),
            'issued_by' => User::factory()->admin(),
            'issued_at' => CarbonImmutable::now('UTC'),
            'revoked_at' => null,
            'revoked_by' => null,
            'revoke_reason' => null,
        ];
    }

    /**
     * Mark the generated QR code as revoked.
     */
    public function revoked(string $reason = 'ID lost'): static
    {
        return $this->state(fn (): array => [
            'revoked_at' => CarbonImmutable::now('UTC'),
            'revoked_by' => User::factory()->admin(),
            'revoke_reason' => $reason,
        ]);
    }
}
