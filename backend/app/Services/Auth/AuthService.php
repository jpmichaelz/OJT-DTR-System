<?php

declare(strict_types=1);

namespace App\Services\Auth;

use App\Enums\AccountStatus;
use App\Enums\OjtStatus;
use App\Enums\UserRole;
use App\Exceptions\Auth\AccountNotApprovedException;
use App\Models\InternProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function registerIntern(array $data): User
    {
        return DB::transaction(function () use ($data): User {
            $fullName = collect([
                $data['first_name'],
                $data['middle_name'] ?? null,
                $data['last_name'],
            ])->filter()->implode(' ');

            $user = User::create([
                'name' => $fullName,
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => UserRole::Intern,
                'account_status' => AccountStatus::Pending,
            ]);

            InternProfile::create([
                'user_id' => $user->id,
                'last_name' => $data['last_name'],
                'first_name' => $data['first_name'],
                'middle_name' => $data['middle_name'] ?? null,
                'school' => $data['school'],
                'course' => $data['course'],
                'contact_number' => $data['contact_number'] ?? null,
                'required_minutes' => (int) $data['required_hours'] * 60,
                'start_date' => $data['start_date'],
                'expected_end_date' => $data['expected_end_date'] ?? null,
                'ojt_status' => OjtStatus::Ongoing,
            ]);

            return $user->load('internProfile');
        });
    }

    /**
     * @return array{user: User, token: string}
     *
     * @throws AccountNotApprovedException
     * @throws ValidationException
     */
    public function login(string $email, string $password): array
    {
        $user = User::where('email', $email)->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (! $user->isActive()) {
            throw new AccountNotApprovedException($user->account_status);
        }

        $token = $user->createToken('web')->plainTextToken;

        return [
            'user' => $user->load('internProfile'),
            'token' => $token,
        ];
    }

    public function logout(User $user): void
    {
        $user->currentAccessToken()?->delete();
    }
}
