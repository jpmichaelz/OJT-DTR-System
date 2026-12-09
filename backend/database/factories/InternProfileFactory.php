<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\OjtStatus;
use App\Models\InternProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<InternProfile>
 */
class InternProfileFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory()->intern(),
            'intern_code' => null,
            'last_name' => fake()->lastName(),
            'first_name' => fake()->firstName(),
            'middle_name' => fake()->optional()->firstName(),
            'school' => fake()->company().' University',
            'course' => fake()->randomElement(['BSIT', 'BSCS', 'BSIS', 'BS Social Work']),
            'contact_number' => fake()->numerify('09#########'),
            'required_minutes' => 30000,
            'start_date' => now('Asia/Manila')->toDateString(),
            'expected_end_date' => now('Asia/Manila')->addMonths(3)->toDateString(),
            'ojt_status' => OjtStatus::Ongoing,
            'completed_at' => null,
            'approved_by' => null,
            'approved_at' => null,
            'rejection_reason' => null,
        ];
    }
}
