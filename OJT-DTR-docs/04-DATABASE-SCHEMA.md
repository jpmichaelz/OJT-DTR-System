# DSWD OJT DTR System — Database Schema

**Status:** Approved baseline. Confirm provisional open decisions in [01-PROJECT-CONTEXT.md](./01-PROJECT-CONTEXT.md) (§19: D2, D3, D4, D6) before writing dependent migrations.

**Database:** MySQL (InnoDB, utf8mb4). Table and column names below are authoritative for Laravel migrations and models.

---

## 1. Core Rules

- **11 tables.** Nothing speculative.
- **Times are saved in UTC** (Laravel default). The **work date** is saved as the `Asia/Manila` date. Always use one helper (`Manila`) in code, never raw `now()`.
- **Hours are saved as minutes.** Admin enters hours (e.g., `500`); backend stores minutes (`30000`); UI formats minutes back to hours.
- **Immutable attendance scans.** Raw scans are never overwritten or deleted. Admin corrections append a new row referencing the original (`corrects_scan_id`) and write to `audit_logs`.
- **No cached OJT totals.** Completed OJT minutes are calculated from `attendance_days.rendered_minutes`, applying holiday rules dynamically.
- **No cascade deletes.** Accounts are set to `disabled`, never deleted. Foreign keys use `RESTRICT`.
- **Every admin mutation is saved in `audit_logs`** (append-only) inside the same database transaction.

---

## 2. Tables at a Glance

| Table | What it holds |
| --- | --- |
| `users` | Login accounts (admin and interns) |
| `intern_profiles` | OJT information for each intern |
| `qr_codes` | QR tokens per intern (full history kept) |
| `work_schedules` | Versioned working schedules and scan windows |
| `attendance_arrangements` | Per-intern, per-date arrangement overrides (full/morning/afternoon) |
| `attendance_days` | Derived daily summary (one row per intern per date with activity) |
| `attendance_scans` | Immutable append-only Time In / Time Out / Correction records |
| `holidays` | Confirmed holidays and office suspensions (all interns for MVP) |
| `holiday_candidates` | Detected holidays from Nager.Date awaiting admin review |
| `id_templates` | Printable ID card layout |
| `audit_logs` | Append-only history of admin actions |

Laravel's own tables (`personal_access_tokens` for Sanctum, `migrations`, etc.) are separate. Add `sessions`, `cache`, or `jobs` only if needed.

---

## 3. Table Details

### 3.1 `users`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `name` | string | Display name. For interns, built from profile names at registration. |
| `email` | string, unique | Login email |
| `password` | string | Hashed |
| `role` | string | `admin` or `intern` |
| `account_status` | string | `pending`, `active`, `rejected`, `disabled`. Only `active` can log in or scan. |
| `created_at`, `updated_at` | timestamps | |

Laravel's default `email_verified_at` and `remember_token` columns may be omitted for MVP.

### 3.2 `intern_profiles`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `user_id` | FK `users`, unique | One profile per user |
| `intern_code` | string, unique, nullable | Generated on approval (e.g., `OJT-2026-0001`) |
| `last_name` | string | |
| `first_name` | string | |
| `middle_name` | string, nullable | |
| `school` | string | |
| `course` | string | |
| `contact_number` | string, nullable | |
| `required_minutes` | integer | Required OJT time in minutes. Editable per intern by admin. |
| `start_date` | date | OJT start date |
| `expected_end_date` | date, nullable | |
| `ojt_status` | string | `ongoing` (default) or `completed` |
| `completed_at` | datetime, nullable | When the intern reached `required_minutes` |
| `approved_by` | FK `users`, nullable | Admin who approved or rejected |
| `approved_at` | datetime, nullable | |
| `rejection_reason` | string, nullable | |
| `created_at`, `updated_at` | timestamps | |

No separate `registration_status`; approval state lives on `users.account_status`.

### 3.3 `qr_codes`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `intern_profile_id` | FK `intern_profiles` | |
| `token` | string(64), unique | Random opaque token. No personal data. Never reused. *(Provisional pending D6: plain random vs. signed/hashed token.)* |
| `issued_by` | FK `users` | Admin |
| `issued_at` | datetime | |
| `revoked_at` | datetime, nullable | `NULL` means active |
| `revoked_by` | FK `users`, nullable | |
| `revoke_reason` | string, nullable | Example: `"ID lost"` |
| `created_at`, `updated_at` | timestamps | |

- **One active QR per intern.** When replacing a QR, the service revokes the old row and inserts the new row inside one transaction.

### 3.4 `work_schedules`

One schedule applies to all interns. Each scan window opens at its `*_opens` time and closes when the next scan window opens; `afternoon_out` closes at `day_closes`. Scans outside any open window return `InvalidTime` ("No Attendance Session Available").

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `name` | string | |
| `effective_from` | date | First Manila date this schedule version applies |
| `working_days` | string | Example `1,2,3,4,5` (1 = Monday, 7 = Sunday). *(Provisional pending D4.)* |
| `morning_in_opens` | time | Earliest accepted Morning In |
| `morning_in_late_after` | time | After this (+ `grace_minutes`) is late *(Provisional pending D2.)* |
| `morning_out_opens` | time | Closes Morning In window; opens Morning Out |
| `afternoon_in_opens` | time | Closes Morning Out window; opens Afternoon In |
| `afternoon_in_late_after` | time | After this (+ `grace_minutes`) is late *(Provisional pending D2.)* |
| `afternoon_out_opens` | time | Closes Afternoon In window; opens Afternoon Out |
| `day_closes` | time | Closes Afternoon Out; no scans accepted after this |
| `grace_minutes` | integer, default 0 | *(Provisional pending D2.)* |
| `required_minutes_per_day` | integer | Example `480` *(Provisional pending D4.)* |
| `max_minutes_per_day` | integer, nullable | `NULL` = no daily cap *(Provisional pending D3.)* |
| `created_by` | FK `users` | |
| `created_at`, `updated_at` | timestamps | |

Example values (not DSWD rules, confirm D2/D4 first): morning in opens `07:00`, late after `08:00`, morning out opens `11:30`, afternoon in opens `12:30`, late after `13:00`, afternoon out opens `16:30`, day closes `20:00`, `480` minutes/day.

**Versioning rule:** never edit a schedule version already referenced by `attendance_days`. Create a new row with a later `effective_from`. The schedule for a date is the row with the latest `effective_from <= work_date`.

### 3.5 `attendance_arrangements`

Per-intern, per-date attendance arrangement set by admin (stored separately so setting a future arrangement does not lock in an outdated `work_schedule_id`).

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `intern_profile_id` | FK `intern_profiles` | |
| `work_date` | date | Manila date |
| `arrangement` | string | `full_day`, `morning_only`, `afternoon_only` |
| `reason` | string, nullable | |
| `set_by` | FK `users` | Admin |
| `created_at`, `updated_at` | timestamps | |

**Unique:** (`intern_profile_id`, `work_date`). Absence of a row means `full_day`.

### 3.6 `attendance_days`

Derived daily summary — one row per intern per date that has at least one scan. Created/updated by `DaySummaryService` on scan, manual entry, or correction.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `intern_profile_id` | FK `intern_profiles` | |
| `work_date` | date | Manila date |
| `work_schedule_id` | FK `work_schedules` | Resolved schedule version for `work_date` |
| `arrangement` | string | Snapshot of arrangement applied (`full_day`, `morning_only`, `afternoon_only`) |
| `status` | string | `present`, `late`, `incomplete`, `absent` (see Section 4) |
| `rendered_minutes` | integer, default 0 | Actual valid minutes rendered from effective scans (before holiday exclusion) |
| `remarks` | string, nullable | |
| `created_at`, `updated_at` | timestamps | |

**Unique:** (`intern_profile_id`, `work_date`).

Two states are **not stored** and are derived on read:
- **Absent (no row):** a past working day with no `attendance_days` row, unless a confirmed holiday with `attendance_required = false` covers that date. A `special_working` holiday (or any holiday with `attendance_required = true`) still marks missing interns as **absent**.
- **Holiday:** `work_date` matches a confirmed row in `holidays`.

Because holiday hour exclusion is applied dynamically during OJT summation (not baked into `rendered_minutes`), adding or editing a holiday later never leaves stale data.

### 3.7 `attendance_scans`

Immutable, append-only attendance event log. Each row is one Time In, Time Out, or Correction event.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `attendance_day_id` | FK `attendance_days` | |
| `scan_type` | string | `morning_in`, `morning_out`, `afternoon_in`, `afternoon_out` |
| `recorded_at` | datetime | UTC. For QR scans, server time only. |
| `method` | string | `qr`, `manual`, `correction` |
| `is_late` | boolean, default false | Only used for `morning_in` and `afternoon_in` |
| `qr_code_id` | FK `qr_codes`, nullable | Set for `qr` scans |
| `recorded_by` | FK `users`, nullable | Admin, for `manual` and `correction` |
| `corrects_scan_id` | FK `attendance_scans`, nullable | Set only when `method = correction`; points to the scan being superseded |
| `is_voided` | boolean, default false | When `method = correction` and `is_voided = true`, voids the superseded scan without replacing its timestamp |
| `reason` | string, nullable | **Required** for `manual` and `correction` |
| `created_at` | datetime | Append-only; no `updated_at` |

**Duplicate protection:** original scans (`corrects_scan_id IS NULL`) must be unique per (`attendance_day_id`, `scan_type`). In MySQL, enforce this via a generated column `original_scan_key` (e.g., `IF(corrects_scan_id IS NULL, scan_type, NULL)`) with `UNIQUE (attendance_day_id, original_scan_key)` — MySQL allows multiple `NULL`s in a unique index while blocking duplicate originals at the DB level.

**Effective scan resolution:** for each `scan_type` on a day, follow the correction chain (latest `correction` row pointing to the previous scan). If the latest row has `is_voided = true`, that `scan_type` has no effective time. Original rows are never updated or deleted.

### 3.8 `holidays`

Confirmed holidays and office suspensions. Applies to all interns for MVP.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `holiday_date` | date | |
| `name` | string | |
| `type` | string | `regular`, `special_non_working`, `special_working`, `local`, `office_suspension` |
| `attendance_required` | boolean, default false | `true` by default for `special_working` |
| `counts_toward_hours` | boolean, default false | `true` by default for `special_working`; if `false`, minutes on this date add `0` to OJT |
| `notes` | string, nullable | |
| `created_by` | FK `users` | Admin who added or confirmed |
| `created_at`, `updated_at` | timestamps | |

**Unique:** (`holiday_date`, `name`).

### 3.9 `holiday_candidates`

Detected holidays from Nager.Date (`https://date.nager.at/api/v3/PublicHolidays/{year}/PH`) awaiting admin review. Never affect attendance until confirmed.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `holiday_date` | date | |
| `name` | string | |
| `suggested_type` | string, default `regular` | Admin confirms exact PH holiday type |
| `source` | string | e.g., `nager_date` |
| `source_ref` | string, nullable | Endpoint/reference identifier |
| `detected_at` | datetime | UTC |
| `status` | string | `pending`, `confirmed`, `dismissed` |
| `reviewed_by` | FK `users`, nullable | Admin |
| `reviewed_at` | datetime, nullable | UTC |
| `holiday_id` | FK `holidays`, nullable | Linked confirmed holiday |
| `created_at`, `updated_at` | timestamps | |

**Unique:** (`holiday_date`, `name`, `source`). Dismissed candidates stay in the table so future syncs do not re-create them.

### 3.10 `id_templates`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `name` | string | |
| `settings` | json | Card dimensions, colors, text, positions, fonts, displayed fields, QR position, logo/background paths |
| `is_active` | boolean | Only one active; enforced by service in a transaction |
| `updated_by` | FK `users` | |
| `created_at`, `updated_at` | timestamps | |

Uploaded logo/background files live in Laravel storage; only paths are stored in `settings`.

### 3.11 `audit_logs`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint, PK | |
| `user_id` | FK `users`, nullable | Actor (`NULL` for system/scheduled actions) |
| `action` | string | Example: `scan.corrected`, `intern.approved`, `holiday.confirmed` |
| `subject_type` | string | Example: `attendance_scan` |
| `subject_id` | bigint | |
| `old_values` | json, nullable | |
| `new_values` | json, nullable | |
| `reason` | string, nullable | |
| `ip_address` | string, nullable | |
| `created_at` | datetime | Append-only; no `updated_at` |

No update or delete routes or model mutations exist for `audit_logs`.

---

## 4. How a Day Is Calculated

After any scan, manual entry, or correction, `DaySummaryService` recalculates that `attendance_days` row:

1. **Resolve effective scans:** for each `scan_type`, take the latest non-voided scan in its correction chain.
2. **Minutes (`rendered_minutes`):**
   - Morning = `morning_out - morning_in` (only if both effective scans exist).
   - Afternoon = `afternoon_out - afternoon_in` (only if both effective scans exist).
   - `rendered_minutes = morning + afternoon` (lunch is never counted).
   - If `work_schedule.max_minutes_per_day` is set, cap at that value *(provisional pending D3)*.
   - **Do not zero out for holidays here.** Store actual valid rendered minutes so holiday edits never corrupt saved rows.
3. **Status:**
   - Required scans depend on `arrangement`: `full_day` (all 4), `morning_only` (`morning_in`, `morning_out`), `afternoon_only` (`afternoon_in`, `afternoon_out`).
   - `absent` if **zero** effective scans exist for the day.
   - `incomplete` if at least one effective scan exists, but one or more required scans for the arrangement are missing (for today before `day_closes`, UI displays "In progress").
   - `late` if all required scans exist and any effective `*_in` scan has `is_late = true`.
   - `present` otherwise.
4. **Late rule (provisional pending D2):** an `*_in` scan is late if its Manila time is strictly after `*_late_after + grace_minutes`.
5. **OJT progress (`OjtProgressService`):**
   - Sum `attendance_days.rendered_minutes` for the intern, **excluding** dates that match a confirmed `holidays` row where `counts_toward_hours = false`.
   - If `completed_minutes >= required_minutes`: set `ojt_status = completed` and `completed_at = now` (if not already set).
   - Else: set `ojt_status = ongoing` and `completed_at = NULL` (handles corrections or holiday changes that reduce hours).

---

## 5. Relationships

```mermaid
erDiagram
    USERS ||--o| INTERN_PROFILES : has
    INTERN_PROFILES ||--o{ QR_CODES : has
    INTERN_PROFILES ||--o{ ATTENDANCE_ARRANGEMENTS : has
    INTERN_PROFILES ||--o{ ATTENDANCE_DAYS : has
    WORK_SCHEDULES ||--o{ ATTENDANCE_DAYS : used_by
    ATTENDANCE_DAYS ||--o{ ATTENDANCE_SCANS : has
    ATTENDANCE_SCANS ||--o{ ATTENDANCE_SCANS : corrects
    QR_CODES ||--o{ ATTENDANCE_SCANS : used_for
    HOLIDAYS ||--o| HOLIDAY_CANDIDATES : confirmed_from
    USERS ||--o{ AUDIT_LOGS : performs
```

`id_templates` stands alone, referencing only `users.id` (`updated_by`).

---

## 6. Constraints and Indexes

- `users.email` unique.
- `intern_profiles.user_id` unique; `intern_profiles.intern_code` unique.
- `qr_codes.token` unique.
- `attendance_arrangements` unique (`intern_profile_id`, `work_date`).
- `attendance_days` unique (`intern_profile_id`, `work_date`).
- `attendance_scans` unique (`attendance_day_id`, `original_scan_key`) via generated column.
- `holidays` unique (`holiday_date`, `name`).
- `holiday_candidates` unique (`holiday_date`, `name`, `source`).
- Indexes: `attendance_days.work_date`, `attendance_days.status`, `intern_profiles.ojt_status`, `users.account_status`, `holidays.holiday_date`, `holiday_candidates.status`, `audit_logs` (`subject_type`, `subject_id`), `audit_logs.user_id`, `audit_logs.created_at`.
- Foreign keys: `RESTRICT` on delete.
- Service-enforced invariants (inside `DB::transaction`): one active QR per intern, one active ID template, schedule version lookup by `effective_from <= work_date`.

---

## 7. Deliberately Deferred (Post-MVP)

| Deferred | MVP Approach | Add Later If |
| --- | --- | --- |
| Per-intern schedules | Single versioned `work_schedules` for all interns | DSWD needs per-intern schedules |
| Selected-intern holidays (`holiday_intern`) | Confirmed holidays apply to all interns | DSWD needs per-intern holidays |
| `settings` table | Config/env values; no settings UI yet | Dynamic admin settings are needed |
| `notifications` table | Not in MVP | Notifications are requested |
| Soft deletes | `account_status = disabled` | — |
| Cached OJT totals | `SUM(rendered_minutes)` on read | Query performance requires caching |

---

## 8. Open Decisions Affecting This Schema

Tracked in [01-PROJECT-CONTEXT.md](./01-PROJECT-CONTEXT.md) §19:
- **D2:** Late rule and grace period (currently provisional: `late_after + grace_minutes`).
- **D3:** Late make-up rule and daily cap (currently provisional: `max_minutes_per_day`, no make-up offset).
- **D4:** Working days and `required_minutes_per_day` defaults.
- **D6:** QR payload format (currently provisional: plain random 64-char token).
- **D5 (Resolved):** Nager.Date public API (`https://date.nager.at/api/v3/PublicHolidays/{year}/PH`), monthly scheduled sync + manual admin check button, plus manual admin holiday entry.
