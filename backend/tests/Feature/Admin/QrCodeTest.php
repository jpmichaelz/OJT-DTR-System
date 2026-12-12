<?php

declare(strict_types=1);

use App\Enums\AccountStatus;
use App\Models\AuditLog;
use App\Models\InternProfile;
use App\Models\QrCode;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function createActiveInternWithProfile(): User
{
    $intern = User::factory()->intern()->create();

    InternProfile::factory()->create([
        'user_id' => $intern->id,
        'intern_code' => sprintf('OJT-2026-%04d', $intern->id),
        'approved_at' => now('UTC'),
    ]);

    return $intern->fresh('internProfile');
}

it('auto-generates one active 64-char opaque QR code when approving a registration', function (): void {
    $admin = User::factory()->admin()->create();
    $pending = User::factory()->intern()->pending()->create();
    $profile = InternProfile::factory()->create([
        'user_id' => $pending->id,
        'intern_code' => null,
    ]);

    Sanctum::actingAs($admin);

    $this->postJson("/api/v1/admin/registrations/{$pending->id}/approve")
        ->assertOk();

    $activeQrs = QrCode::query()
        ->where('intern_profile_id', $profile->id)
        ->active()
        ->get();

    expect($activeQrs)->toHaveCount(1)
        ->and(strlen($activeQrs->first()->token))->toBe(64)
        ->and($activeQrs->first()->issued_by)->toBe($admin->id);

    expect(AuditLog::query()->where('action', 'qr.issued')->where('subject_id', $activeQrs->first()->id)->exists())
        ->toBeTrue();
});

it('replaces an active QR code, revokes the old one, keeps strictly one active QR, and logs audit', function (): void {
    $admin = User::factory()->admin()->create();
    $intern = createActiveInternWithProfile();
    $oldQr = QrCode::factory()->create([
        'intern_profile_id' => $intern->internProfile->id,
        'issued_by' => $admin->id,
    ]);

    Sanctum::actingAs($admin);

    $response = $this->postJson("/api/v1/admin/interns/{$intern->id}/qr/replace", [
        'reason' => 'Intern lost printed ID card',
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.is_active', true);

    $newToken = $response->json('data.token');
    expect($newToken)->toBeString()
        ->and(strlen($newToken))->toBe(64)
        ->and($newToken)->not->toBe($oldQr->token);

    $oldQr->refresh();
    expect($oldQr->isActive())->toBeFalse()
        ->and($oldQr->revoked_by)->toBe($admin->id)
        ->and($oldQr->revoke_reason)->toBe('Intern lost printed ID card');

    $activeCount = QrCode::query()
        ->where('intern_profile_id', $intern->internProfile->id)
        ->active()
        ->count();
    expect($activeCount)->toBe(1);

    $audit = AuditLog::query()->where('action', 'qr.replaced')->latest('id')->first();
    expect($audit)->not->toBeNull()
        ->and($audit->reason)->toBe('Intern lost printed ID card')
        ->and($audit->user_id)->toBe($admin->id);
});

it('revokes an active QR code with reason and logs audit', function (): void {
    $admin = User::factory()->admin()->create();
    $intern = createActiveInternWithProfile();
    $qr = QrCode::factory()->create([
        'intern_profile_id' => $intern->internProfile->id,
        'issued_by' => $admin->id,
    ]);

    Sanctum::actingAs($admin);

    $this->postJson("/api/v1/admin/interns/{$intern->id}/qr/revoke", [
        'reason' => 'ID reported stolen at field office',
    ])
        ->assertOk()
        ->assertJsonPath('data.is_active', false)
        ->assertJsonPath('data.revoke_reason', 'ID reported stolen at field office');

    expect(QrCode::query()->where('intern_profile_id', $intern->internProfile->id)->active()->count())->toBe(0);

    $audit = AuditLog::query()->where('action', 'qr.revoked')->where('subject_id', $qr->id)->first();
    expect($audit)->not->toBeNull()
        ->and($audit->reason)->toBe('ID reported stolen at field office');
});

it('rejects revoking when no active QR exists', function (): void {
    $admin = User::factory()->admin()->create();
    $intern = createActiveInternWithProfile();

    Sanctum::actingAs($admin);

    $this->postJson("/api/v1/admin/interns/{$intern->id}/qr/revoke", [
        'reason' => 'No active code present',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['qr']);
});

it('requires a valid reason for replace and revoke endpoints', function (): void {
    $admin = User::factory()->admin()->create();
    $intern = createActiveInternWithProfile();

    Sanctum::actingAs($admin);

    $this->postJson("/api/v1/admin/interns/{$intern->id}/qr/replace", ['reason' => 'abc'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['reason']);

    $this->postJson("/api/v1/admin/interns/{$intern->id}/qr/revoke", [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['reason']);
});

it('returns only non-sensitive printable fields on admin id-card endpoint', function (): void {
    $admin = User::factory()->admin()->create();
    $intern = createActiveInternWithProfile();
    $qr = QrCode::factory()->create([
        'intern_profile_id' => $intern->internProfile->id,
        'issued_by' => $admin->id,
    ]);

    Sanctum::actingAs($admin);

    $response = $this->getJson("/api/v1/admin/interns/{$intern->id}/id-card");

    $response->assertOk()
        ->assertJsonPath('data.intern_code', $intern->internProfile->intern_code)
        ->assertJsonPath('data.school', $intern->internProfile->school)
        ->assertJsonPath('data.qr_code.token', $qr->token)
        ->assertJsonMissingPath('data.email')
        ->assertJsonMissingPath('data.contact_number')
        ->assertJsonMissingPath('data.password');
});

it('returns the authenticated active intern own QR payload on intern/me/qr', function (): void {
    $admin = User::factory()->admin()->create();
    $intern = createActiveInternWithProfile();
    $qr = QrCode::factory()->create([
        'intern_profile_id' => $intern->internProfile->id,
        'issued_by' => $admin->id,
    ]);

    Sanctum::actingAs($intern);

    $this->getJson('/api/v1/intern/me/qr')
        ->assertOk()
        ->assertJsonPath('data.intern_code', $intern->internProfile->intern_code)
        ->assertJsonPath('data.qr_code.token', $qr->token)
        ->assertJsonPath('data.qr_code.is_active', true);
});

it('forbids non-admin users from admin QR routes and forbids admins or unapproved interns from intern/me/qr', function (): void {
    $admin = User::factory()->admin()->create();
    $intern = createActiveInternWithProfile();
    $pendingIntern = User::factory()->intern()->create(['account_status' => AccountStatus::Pending]);

    Sanctum::actingAs($intern);
    $this->getJson("/api/v1/admin/interns/{$intern->id}/id-card")->assertForbidden();
    $this->postJson("/api/v1/admin/interns/{$intern->id}/qr/replace", ['reason' => 'Unauthorized try'])->assertForbidden();
    $this->postJson("/api/v1/admin/interns/{$intern->id}/qr/revoke", ['reason' => 'Unauthorized try'])->assertForbidden();

    Sanctum::actingAs($admin);
    $this->getJson('/api/v1/intern/me/qr')->assertForbidden();

    Sanctum::actingAs($pendingIntern);
    $this->getJson('/api/v1/intern/me/qr')->assertForbidden();
});
