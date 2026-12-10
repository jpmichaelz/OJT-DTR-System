<?php

declare(strict_types=1);

use App\Enums\AccountStatus;
use App\Models\InternProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('lists intern registrations filtered by status for admin', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $pending = User::factory()->intern()->create(['account_status' => AccountStatus::Pending]);
    InternProfile::factory()->for($pending)->create();

    $active = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    InternProfile::factory()->for($active)->create();

    $this->getJson('/api/v1/admin/registrations?status=pending')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $pending->id)
        ->assertJsonPath('data.0.account_status', AccountStatus::Pending->value);
});

it('approves a pending intern, generates intern_code, writes audit log, and allows login', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $intern = User::factory()->intern()->create([
        'email' => 'pending@example.com',
        'password' => 'secret1234',
        'account_status' => AccountStatus::Pending,
    ]);
    $profile = InternProfile::factory()->for($intern)->create(['intern_code' => null]);

    $response = $this->postJson("/api/v1/admin/registrations/{$intern->id}/approve");

    $response->assertOk()
        ->assertJsonPath('data.account_status', AccountStatus::Active->value)
        ->assertJsonPath('data.intern_profile.intern_code', sprintf('OJT-%s-%04d', now('Asia/Manila')->year, $profile->id));

    $this->assertDatabaseHas('users', [
        'id' => $intern->id,
        'account_status' => AccountStatus::Active->value,
    ]);

    $this->assertDatabaseHas('intern_profiles', [
        'id' => $profile->id,
        'approved_by' => $admin->id,
    ]);

    $this->assertDatabaseHas('audit_logs', [
        'user_id' => $admin->id,
        'action' => 'registration.approved',
        'subject_type' => User::class,
        'subject_id' => $intern->id,
    ]);

    $this->postJson('/api/v1/auth/login', [
        'email' => 'pending@example.com',
        'password' => 'secret1234',
    ])->assertOk();
});

it('rejects a pending intern with reason, writes audit log, and keeps login blocked', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $intern = User::factory()->intern()->create([
        'email' => 'rejectme@example.com',
        'password' => 'secret1234',
        'account_status' => AccountStatus::Pending,
    ]);
    $profile = InternProfile::factory()->for($intern)->create();

    $reason = 'Incomplete endorsement documents from school.';

    $this->postJson("/api/v1/admin/registrations/{$intern->id}/reject", [
        'reason' => $reason,
    ])
        ->assertOk()
        ->assertJsonPath('data.account_status', AccountStatus::Rejected->value)
        ->assertJsonPath('data.intern_profile.rejection_reason', $reason);

    $this->assertDatabaseHas('audit_logs', [
        'user_id' => $admin->id,
        'action' => 'registration.rejected',
        'subject_type' => User::class,
        'subject_id' => $intern->id,
        'reason' => $reason,
    ]);

    $this->postJson('/api/v1/auth/login', [
        'email' => 'rejectme@example.com',
        'password' => 'secret1234',
    ])->assertForbidden();
});

it('requires a reason when rejecting and blocks reviewing non-pending accounts', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $active = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    InternProfile::factory()->for($active)->create();

    $this->postJson("/api/v1/admin/registrations/{$active->id}/reject", [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['reason']);

    $this->postJson("/api/v1/admin/registrations/{$active->id}/approve")
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['user']);
});

it('forbids non-admin users from accessing registration endpoints', function (): void {
    $intern = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    Sanctum::actingAs($intern);

    $this->getJson('/api/v1/admin/registrations')->assertForbidden();
    $this->postJson("/api/v1/admin/registrations/{$intern->id}/approve")->assertForbidden();
    $this->postJson("/api/v1/admin/registrations/{$intern->id}/reject", ['reason' => 'Not allowed'])->assertForbidden();
});
