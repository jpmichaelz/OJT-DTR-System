<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\AccountStatus;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'role' => UserRole::Intern,
            'account_status' => AccountStatus::Active,
            'remember_token' => Str::random(10),
        ];
    }

    public function admin(): static
    {
        return $this->state(fn (): array => [
            'role' => UserRole::Admin,
            'account_status' => AccountStatus::Active,
        ]);
    }

    public function intern(): static
    {
        return $this->state(fn (): array => [
            'role' => UserRole::Intern,
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn (): array => [
            'account_status' => AccountStatus::Pending,
        ]);
    }

    public function rejected(): static
    {
        return $this->state(fn (): array => [
            'account_status' => AccountStatus::Rejected,
        ]);
    }

    public function disabled(): static
    {
        return $this->state(fn (): array => [
            'account_status' => AccountStatus::Disabled,
        ]);
    }

    public function unverified(): static
    {
        return $this->state(fn (): array => [
            'email_verified_at' => null,
        ]);
    }
}
