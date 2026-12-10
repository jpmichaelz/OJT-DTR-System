<?php

declare(strict_types=1);

use App\Enums\AccountStatus;
use App\Enums\AttendanceArrangement as AttendanceArrangementEnum;
use App\Models\AttendanceArrangement;
use App\Models\AuditLog;
use App\Models\InternProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('sets an arrangement for a single date and writes an audit log entry', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $intern = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    $profile = InternProfile::factory()->for($intern)->create(['intern_code' => 'OJT-2026-0001']);

    $this->postJson('/api/v1/admin/arrangements', [
        'intern_profile_id' => $profile->id,
        'start_date' => '2026-06-10',
        'arrangement' => AttendanceArrangementEnum::MorningOnly->value,
        'reason' => 'University exam in the afternoon',
    ])
        ->assertCreated()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.work_date', '2026-06-10')
        ->assertJsonPath('data.0.arrangement', 'morning_only')
        ->assertJsonPath('data.0.intern.intern_code', 'OJT-2026-0001');

    expect(AttendanceArrangement::query()->count())->toBe(1);

    $audit = AuditLog::query()->where('action', 'arrangement.set')->first();
    expect($audit)->not->toBeNull();
    expect($audit->old_values)->toBeNull();
    expect($audit->new_values['arrangement'])->toBe('morning_only');
    expect($audit->reason)->toBe('University exam in the afternoon');
});

it('sets arrangements across a date range, upserts existing dates, and filters listings', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $intern = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    $profile = InternProfile::factory()->for($intern)->create(['intern_code' => 'OJT-2026-0002']);

    $this->postJson('/api/v1/admin/arrangements', [
        'intern_profile_id' => $profile->id,
        'start_date' => '2026-06-15',
        'end_date' => '2026-06-17',
        'arrangement' => AttendanceArrangementEnum::AfternoonOnly->value,
        'reason' => 'Morning thesis defense schedule',
    ])
        ->assertCreated()
        ->assertJsonCount(3, 'data');

    expect(AttendanceArrangement::query()->count())->toBe(3);

    // Updating one date inside the range upserts without creating duplicate rows and records old_values.
    $this->postJson('/api/v1/admin/arrangements', [
        'intern_profile_id' => $profile->id,
        'start_date' => '2026-06-16',
        'arrangement' => AttendanceArrangementEnum::FullDay->value,
        'reason' => 'Defense moved to next week',
    ])->assertCreated();

    expect(AttendanceArrangement::query()->count())->toBe(3);

    $updatedAudit = AuditLog::query()
        ->where('action', 'arrangement.set')
        ->latest('id')
        ->first();
    expect($updatedAudit?->old_values['arrangement'])->toBe('afternoon_only');
    expect($updatedAudit?->new_values['arrangement'])->toBe('full_day');

    $this->getJson("/api/v1/admin/arrangements?intern_profile_id={$profile->id}&from=2026-06-16&to=2026-06-17")
        ->assertOk()
        ->assertJsonCount(2, 'data');
});

it('sets an arrangement for all active interns from a selected school', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $ctuOne = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    InternProfile::factory()->for($ctuOne)->create(['school' => 'Cebu Technological University']);

    $ctuTwo = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    InternProfile::factory()->for($ctuTwo)->create(['school' => 'Cebu Technological University']);

    $ctuDisabled = User::factory()->intern()->create(['account_status' => AccountStatus::Disabled]);
    InternProfile::factory()->for($ctuDisabled)->create(['school' => 'Cebu Technological University']);

    $otherSchool = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    InternProfile::factory()->for($otherSchool)->create(['school' => 'UP Cebu']);

    $this->postJson('/api/v1/admin/arrangements', [
        'school' => 'Cebu Technological University',
        'start_date' => '2026-06-20',
        'arrangement' => AttendanceArrangementEnum::MorningOnly->value,
        'reason' => 'School-wide seminar in the afternoon',
    ])
        ->assertCreated()
        ->assertJsonCount(2, 'data');

    expect(AttendanceArrangement::query()->count())->toBe(2);
    expect(AuditLog::query()->where('action', 'arrangement.set')->count())->toBe(2);

    $this->postJson('/api/v1/admin/arrangements', [
        'school' => 'Unknown University',
        'start_date' => '2026-06-20',
        'arrangement' => AttendanceArrangementEnum::MorningOnly->value,
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['school']);
});

it('rejects invalid arrangement values, excessive ranges, and non-admin callers', function (): void {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $intern = User::factory()->intern()->create(['account_status' => AccountStatus::Active]);
    $profile = InternProfile::factory()->for($intern)->create();

    $this->postJson('/api/v1/admin/arrangements', [
        'intern_profile_id' => $profile->id,
        'start_date' => '2026-01-01',
        'end_date' => '2026-04-01',
        'arrangement' => 'morning_only',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['end_date']);

    $this->postJson('/api/v1/admin/arrangements', [
        'intern_profile_id' => $profile->id,
        'start_date' => '2026-06-10',
        'arrangement' => 'invalid_mode',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['arrangement']);

    Sanctum::actingAs($intern);
    $this->getJson('/api/v1/admin/arrangements')->assertForbidden();
    $this->postJson('/api/v1/admin/arrangements', [
        'intern_profile_id' => $profile->id,
        'start_date' => '2026-06-10',
        'arrangement' => 'morning_only',
    ])->assertForbidden();
});
