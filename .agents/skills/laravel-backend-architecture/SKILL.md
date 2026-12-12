---
name: laravel-backend-architecture
description: >-
  Use when designing, building, reviewing, or refactoring Laravel backend code
  in `backend/` for the DSWD OJT DTR System. Enforces thin controllers, fat
  domain services, Form Requests, API Resources, Eloquent ORM N+1 prevention,
  immutable attendance/audit rules, Asia/Manila timezone discipline, and Pest
  testing.
---

# Laravel Backend Architecture (Thin Controllers, Fat Services)

Tailored for `backend/` (Laravel 13, PHP 8.3+, Laravel Sanctum, MySQL, Pest 4, Pint) following `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§16, §18) and `OJT-DTR-docs/02-FOLDER-STRUCTURE.md` (§2).

## 1. Thin Controllers, Fat Services (Strict Layer Boundaries)

Every API request flows strictly through these layers:

```text
Route -> Middleware -> Form Request -> Controller -> Service -> Model / DB -> API Resource
```

### Controllers (`app/Http/Controllers/Api/V1/{Auth,Admin,Intern}/`)
- **Keep every action ~10–25 lines.**
- Allowed responsibilities:
  1. Type-hint a `FormRequest` for validated input.
  2. Authorize via `Gate`/`Policy` (or route middleware).
  3. Delegate to **one** Service method.
  4. Return an `ApiResource` / `ResourceCollection` or JSON response with proper HTTP status code.
- **Forbidden in controllers:** Eloquent queries (`where`, `create`, `update`), `DB::transaction()`, business conditionals (late checks, session resolution, hour math), audit log writes, raw `$request->validate()`.

```php
// Good: thin controller
public function store(StoreManualAttendanceRequest $request): AttendanceLogResource
{
    $this->authorize('createManual', AttendanceLog::class);

    $log = $this->manualEntryService->record(
        admin: $request->user(),
        data: $request->validated(),
    );

    return new AttendanceLogResource($log);
}
```

### Services (`app/Services/{Attendance,Hours,Schedule,Holiday,Qr,IdCard,Reports,Audit}/`)
- **All domain logic lives here.**
- Inject dependencies via constructor promotion (`public function __construct(private readonly AuditLogger $auditLogger)`).
- Wrap multi-step writes and attendance mutations in `DB::transaction()`.
- Throw explicit domain exceptions (`app/Exceptions/Attendance/*`, e.g., `DuplicateScanException`, `OutsideSessionException`, `AccountNotApprovedException`) instead of returning ambiguous booleans or HTTP responses from services.
- Keep services focused by domain responsibility (`ScanService`, `SessionResolver`, `LateCalculator`, `RenderedHoursCalculator`, `OjtProgressService`, `AuditLogger`).

### Form Requests (`app/Http/Requests/{Auth,Admin,Intern}/`)
- One request class per write endpoint (e.g., `StoreManualAttendanceRequest`, `ApproveRegistrationRequest`).
- Use `Rule::enum(...)` for backed enum fields.
- Require `reason` (`required|string|min:5|max:500`) on all admin manual attendance, correction, rejection, and revocation endpoints.

### Policies & Middleware (`app/Policies/`, `app/Http/Middleware/`)
- Enforce role separation (`EnsureRole`) and account approval (`EnsureAccountApproved`) at route groups (`/api/v1/admin/*`, `/api/v1/intern/*`).
- Intern endpoints must always scope queries to `$request->user()->intern` — interns can never view or modify another intern's data or any attendance record.

### Models (`app/Models/`)
- Keep models lean: `$fillable`, `casts()` (using PHP 8.3 backed enums in `app/Enums/`), relationships, and focused query scopes.
- **Do not** hide critical business workflows or audit logging inside Eloquent model observers — call services explicitly so side effects are traceable and testable.

### API Resources (`app/Http/Resources/`)
- Always return API Resources — never return raw Eloquent models.
- Format user-facing timestamps in `Asia/Manila` (ISO-8601 with `+08:00` or explicit display fields) while keeping DB storage in UTC.
- Use `whenLoaded()` for relationships to avoid accidental N+1 queries.

## 2. DSWD OJT DTR Non-Negotiable Domain Guardrails

1. **Single source of truth:** Backend alone resolves QR scans, decides attendance actions (`MorningIn`, `MorningOut`, `AfternoonIn`, `AfternoonOut`), flags late arrivals, and calculates rendered/OJT hours.
2. **Immutable attendance logs:** Never `UPDATE` or `DELETE` rows in `attendance_logs`. Corrections append a new `AttendanceLog` (source = `Correction`) referencing the original record, then rebuild `daily_attendances` and recalculate OJT totals.
3. **Append-only audit trail:** Every admin mutation (approval/rejection, intern edit, manual entry, correction, schedule change, holiday change, ID template change, QR revoke/replace) must write to `audit_logs` via `AuditLogger` inside the same transaction. Never expose update/delete operations on `audit_logs`.
4. **Duplicate & race protection:** Guard scan/attendance writes with `DB::transaction()`, pessimistic locking (`lockForUpdate()`) where needed, and database unique constraints.
5. **Timezone discipline:** Store all timestamps in UTC in MySQL. Perform all date cutoffs, schedule matching, late checks, and daily grouping in `Asia/Manila` (`CarbonImmutable::now('Asia/Manila')`).
6. **Schedule versioning:** Schedule edits create a new `ScheduleVersion` effective from a date; never retroactively rewrite historical attendance records.
7. **Open decisions (`D1`–`D9`):** Never guess unresolved rules in `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§19). Stop and confirm with the user if a task depends on an unconfirmed decision.

## 3. Laravel & PHP 8.3 Hygiene

- Use `declare(strict_types=1);` in new PHP files.
- Use backed string enums (`app/Enums/`) for `AccountStatus`, `OjtStatus`, `AttendanceSession`, `AttendanceArrangement`, `AttendanceSource`, `HolidayType`, `UserRole`.
- One concern per migration; never edit a migration already applied to a shared DB.
- Keep routes organized in `routes/api/v1-auth.php`, `v1-admin.php`, `v1-intern.php` registered from `routes/api.php`.

### Eloquent ORM & N+1 Query Prevention
- **Prefer Eloquent ORM & defined relationships** over raw `DB::table()` queries or manual per-row queries inside loops (use Query Builder/raw expressions only for complex reporting aggregates where Eloquent is insufficient).
- **Eager-load relationships** via `with([...])` (including nested and constrained eager loads) on all index, dashboard, and report queries; use `loadMissing([...])` on already-hydrated models.
- **Use Eloquent aggregates** (`withCount()`, `withSum()`, `withExists()`) instead of loading related collections just to count, sum, or check existence.
- **Pair with `whenLoaded()` in API Resources** so omitted relations never trigger accidental lazy loading.
- **Fail loudly in non-production:** Keep `Model::preventLazyLoading(! app()->isProduction())` enabled in `AppServiceProvider::boot()` to catch N+1 queries during development and Pest tests.
- **Paginate & narrow columns:** Use `paginate()` on list endpoints and constrain eager-loaded columns (`with('intern:id,user_id,intern_code')`) when full rows aren't needed (always include primary/foreign keys).

## 4. Verification Before Finishing Backend Work

Run from `backend/`:
1. **Pest tests:** Write Feature tests (`tests/Feature/...`) for endpoints (auth, role guard, validation, happy path, DB state, audit log) and Unit tests (`tests/Unit/...`) for every attendance/hour calculation rule (duplicate scan, late grace period, half-day arrangement, lunch exclusion, UTC ↔ `Asia/Manila` boundary). Run:
   ```powershell
   php artisan test
   ```
2. **Code style:** Run Laravel Pint check:
   ```powershell
   vendor/bin/pint --test
   ```
3. **Thin-controller check:** Confirm no controller contains Eloquent queries, `DB::transaction`, or domain branching.
