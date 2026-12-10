<?php

declare(strict_types=1);

use App\Enums\AccountStatus;
use App\Models\AuditLog;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('lists audit logs and filters by action, admin, and Asia/Manila date range', function (): void {
    $adminOne = User::factory()->admin()->create(['name' => 'Admin One']);
    $adminTwo = User::factory()->admin()->create(['name' => 'Admin Two']);
    $subject = User::factory()->intern()->create();

    Sanctum::actingAs($adminOne);

    $logOne = AuditLog::create([
        'user_id' => $adminOne->id,
        'action' => 'schedule.created',
        'subject_type' => $subject->getMorphClass(),
        'subject_id' => $subject->id,
        'new_values' => ['name' => 'V1'],
        'reason' => 'Initial schedule',
        'ip_address' => '127.0.0.1',
    ]);
    $logOne->forceFill([
        'created_at' => CarbonImmutable::parse('2026-06-10 09:00:00', 'Asia/Manila')->utc(),
    ])->save();

    $logTwo = AuditLog::create([
        'user_id' => $adminTwo->id,
        'action' => 'intern.approved',
        'subject_type' => $subject->getMorphClass(),
        'subject_id' => $subject->id,
        'new_values' => ['account_status' => 'active'],
        'reason' => 'Verified documents',
        'ip_address' => '127.0.0.1',
    ]);
    $logTwo->forceFill([
        'created_at' => CarbonImmutable::parse('2026-06-12 14:30:00', 'Asia/Manila')->utc(),
    ])->save();

    $this->getJson('/api/v1/admin/audit-logs')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.id', $logTwo->id)
        ->assertJsonPath('filters.actions', ['intern.approved', 'schedule.created']);

    $this->getJson('/api/v1/admin/audit-logs?action=schedule.created')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $logOne->id);

    $this->getJson("/api/v1/admin/audit-logs?user_id={$adminTwo->id}")
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $logTwo->id);

    $this->getJson('/api/v1/admin/audit-logs?from=2026-06-12&to=2026-06-12')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $logTwo->id);
});

it('exposes no create, update, or delete routes for audit logs', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $log = AuditLog::create([
        'user_id' => $admin->id,
        'action' => 'schedule.created',
        'subject_type' => $admin->getMorphClass(),
        'subject_id' => $admin->id,
        'new_values' => ['name' => 'V1'],
        'ip_address' => '127.0.0.1',
    ]);

    expect($this->postJson('/api/v1/admin/audit-logs', [])->status())->toBeIn([404, 405]);
    expect($this->putJson("/api/v1/admin/audit-logs/{$log->id}", [])->status())->toBeIn([404, 405]);
    expect($this->patchJson("/api/v1/admin/audit-logs/{$log->id}", [])->status())->toBeIn([404, 405]);
    expect($this->deleteJson("/api/v1/admin/audit-logs/{$log->id}")->status())->toBeIn([404, 405]);
});

it('forbids non-admin users and guests from reading audit logs', function (): void {
    $this->getJson('/api/v1/admin/audit-logs')->assertUnauthorized();

    $intern = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    Sanctum::actingAs($intern);

    $this->getJson('/api/v1/admin/audit-logs')->assertForbidden();
});
