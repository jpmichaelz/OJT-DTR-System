# DSWD OJT DTR System — Implementation Plan

Read `01-PROJECT-CONTEXT.md` and `02-FOLDER-STRUCTURE.md` first.

**Rule:** Each phase starts only after the previous phase is approved and any decisions
it depends on (see Section 19 of the context document) are answered. Within a phase,
work task by task.

---

## 0. Phase Overview

| Phase | Name                                      | Priority | Depends on    |
| ----- | ----------------------------------------- | -------- | ------------- |
| 0     | Foundation and environment                | High     | —             |
| 1     | Authentication and registration           | High     | 0, D1         |
| 2     | Registration approval and intern records  | High     | 1             |
| 3     | Schedules, arrangements, and audit base   | Medium   | 0, D4         |
| 4     | QR generation and ID card                 | High     | 2, D6         |
| 5     | QR scanner and attendance validation      | High     | 3, 4, D2, D3, D8 |
| 6     | Daily records and OJT hours               | High     | 5             |
| 7     | Intern dashboard and DTR view             | High     | 6             |
| 8     | Admin attendance management               | Medium   | 5, 6          |
| 9     | Holidays                                  | Medium   | 3, D5         |
| 10    | ID template editor                        | Medium   | 4, D7         |
| 11    | DTR reports (Excel and PDF)               | Medium   | 6, 9          |
| 12    | Admin dashboard                           | Medium   | 5, 6, 9       |
| 13    | Hardening, testing, and deployment prep   | High     | all           |

Phase 3 includes the audit log foundation because later phases depend on it.

---

## 1. Phase 0 — Foundation and Environment

**Objective:** Two working, separately installed apps connected to one MySQL database.

### Tasks

1. Create the root folder `ojt-dtr/` with `docs/`, `backend/`, `frontend/`.
2. Create the Laravel app in `backend/`.
   - Set `APP_TIMEZONE=Asia/Manila` in `config/app.php`.
   - Create database `dswd_ojt_dtr` in Laragon MySQL.
   - Configure `.env` and `.env.example`.
3. Install backend packages: `laravel/sanctum` (per D1), `maatwebsite/excel`, `barryvdh/laravel-dompdf`, `pestphp/pest`.
4. Configure `config/cors.php` for `http://localhost:5173`.
5. Create the Vite React TypeScript app in `frontend/`.
6. Install frontend packages: Tailwind CSS, shadcn/ui, React Router, TanStack Query, React Hook Form, Zod, Lucide React, Vitest, Testing Library.
7. Create `frontend/.env` with `VITE_API_BASE_URL`.
8. Add a health endpoint `GET /api/v1/health` and call it from the frontend once to verify the connection.
9. Set up the design tokens (`styles/tokens.css`) from the color palette.
10. Create `README.md` at the root with setup steps for both apps.

### Files created or modified

- `backend/config/app.php`, `backend/config/cors.php`, `backend/.env.example`, `backend/routes/api.php`
- `frontend/vite.config.ts`, `frontend/src/styles/tokens.css`, `frontend/src/config/env.ts`, `frontend/.env.example`
- `README.md`

### Done when

- `php artisan migrate` runs against `dswd_ojt_dtr`.
- `npm run dev` serves the SPA, and the health call succeeds from the browser.
- Backend and frontend test runners execute (even if no tests exist yet).

**Approval gate 0.**

---

## 2. Phase 1 — Authentication and Registration

**Objective:** Interns register; admin and interns log in; access is role-based.

**Requires decision:** D1 (auth mode).

### Backend tasks

1. Migration: `users` table (name fields, email, password, `role`, `account_status`, `is_active`).
2. Migration: `interns` table (1:1 with users: school, course, `ojt_required_hours`, `ojt_start_date`, contact number, `ojt_status`).
3. Enums: `UserRole`, `AccountStatus`, `OjtStatus`.
4. `POST /api/v1/auth/register` with Form Request validation. Creates user (Pending) and intern profile.
5. `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`.
6. Middleware: `EnsureAccountApproved`, `EnsureRole`.
7. Seeder: one admin account, credentials supplied via `.env` or prompt (never hardcoded).
8. Login rejects Pending and Rejected accounts with a clear message.

### Frontend tasks

1. `AuthProvider` and `api/client.ts` with token/cookie handling per D1.
2. `LoginPage` and `RegisterPage` with React Hook Form and Zod.
3. Route guards in `router.tsx`: `/admin/*` for admin, `/intern/*` for approved interns.
4. Post-registration screen: "Your registration is pending approval."

### Tests

- Feature: register creates Pending account; login blocked when Pending; login succeeds when Approved; role guards return 403 for wrong role.
- Frontend: login form validation; redirect by role.

**Approval gate 1.**

---

## 3. Phase 2 — Registration Approval and Intern Records

**Objective:** Admin reviews registrations and manages intern records.

### Backend tasks

1. `GET /api/v1/admin/registrations` (filter by status).
2. `POST /api/v1/admin/registrations/{user}/approve` and `/reject`. Both write to the audit log.
3. `GET /api/v1/admin/interns` with search and pagination.
4. `GET|PATCH /api/v1/admin/interns/{intern}`. Editing `ojt_required_hours` is allowed; it is audit-logged with old and new values.
5. Intern status change endpoint (Ongoing, Completed is automatic; admin can deactivate account).
6. Services: `RegistrationService` (approve and reject logic), `InternService`.

### Frontend tasks

1. Admin registrations page: table, status tabs, approve and reject with confirm dialog.
2. Admin interns list and intern detail page (edit profile fields).
3. Empty states and error handling using the shared `DataTable` and `EmptyState`.

### Tests

- Approve sets status and creates QR-ready state; reject does not allow login.
- Audit record created on approve, reject, and hours change.

**Approval gate 2.**

---

## 4. Phase 3 — Schedules, Arrangements, and Audit Base

**Objective:** Working schedule is configurable, versioned, and never rewrites history. Audit log exists.

**Requires decision:** D4 (required daily hours and working days).

### Backend tasks

1. Migration: `schedule_versions` (effective_from, morning_in_start, morning_in_deadline, morning_out, afternoon_in, afternoon_out, required_daily_minutes, working_days, grace_minutes).
2. Migration: `attendance_arrangements` (intern_id, date, arrangement, unique on intern_id + date).
3. Migration: `audit_logs` (admin_id, action, subject_type, subject_id, old_values JSON, new_values JSON, reason, created_at). No update or delete routes exist for this table.
4. `ScheduleService`: creating a new version sets `effective_from`; lookups resolve the version for a given date.
5. `AuditLogger` service used everywhere an admin action happens.
6. Endpoints: `GET|POST /api/v1/admin/schedules`, `GET /api/v1/admin/audit-logs` (read-only).
7. Endpoint: set arrangement for a date or date range.
8. Seeder: initial example schedule (values marked as examples).

### Frontend tasks

1. Schedule configuration page with version history (read-only list of past versions).
2. Arrangement dialog on the attendance page (Full Day, Morning Only, Afternoon Only).
3. Audit log page: filter by action, date, and admin; read-only.

### Tests

- Changing schedule does not alter the version used for a past date.
- Audit log has no update or delete routes (test asserts 404 or 405).

**Approval gate 3.**

---

## 5. Phase 4 — QR Generation and ID Card

**Objective:** Each approved intern gets a unique, revocable QR identifier and a printable ID.

**Requires decision:** D6 (QR payload format).

### Backend tasks

1. Migration: `intern_qr_codes` (intern_id, token hash or token, status active/revoked, issued_at, revoked_at). Store a hash if D6 allows; the plain token is shown once if needed.
2. `QrCodeService`: generate on approval, revoke, replace (revokes old and issues new, audit-logged).
3. Endpoints: `POST /api/v1/admin/interns/{intern}/qr/replace`, `POST .../qr/revoke`.
4. Endpoint: `GET /api/v1/admin/interns/{intern}/id-card` returns card data (not sensitive fields beyond what is printed).
5. Intern endpoint: `GET /api/v1/intern/me/qr` returns the intern's own QR payload for display.

### Frontend tasks

1. QR display component (renders the payload as a QR image; uses a QR library such as `qrcode.react`).
2. Admin ID card page: preview card, generate QR, replace or revoke with confirm.
3. Intern profile page: view own ID number and QR.

### Tests

- Each intern has exactly one active QR at a time.
- Revoked QR fails validation at scan time (tested in Phase 5).

**Approval gate 4.**

---

## 6. Phase 5 — QR Scanner and Attendance Validation

**Objective:** The core module. Scans produce the correct action, reliably, with no duplicates.

**Requires decisions:** D2 (late rule), D3 (make-up rule), D8 (offline behavior).

### Backend tasks

1. Migration: `attendance_logs` (id, intern_id, attendance_date, session, event_type time_in/time_out, recorded_at UTC, source scanner/manual/correction, recorded_by nullable, reason nullable, corrects_log_id nullable, schedule_version_id). Unique constraint on intern_id + attendance_date + session + event_type where `corrects_log_id IS NULL`.
2. `SessionResolver`: given a timestamp in Asia/Manila, the schedule version, and the intern's arrangement, returns the eligible session and action. Pure function, unit-tested.
3. `ScanService`:
   - Resolve QR to active, approved intern.
   - Resolve date and time in Manila.
   - Load schedule and arrangement.
   - Check existing logs for the date.
   - Choose action; write log inside a DB transaction with row lock.
   - Return a result enum: Success, InvalidQr, NotApproved, Duplicate, InvalidTime, Completed.
4. `LateCalculator`: marks Late per grace rules (D2).
5. Endpoint: `POST /api/v1/admin/scanner/scan` with the QR payload. Returns result state, intern display name, action, actual time, and session.
6. Reject scans from non-admin callers.

### Frontend tasks

1. Scanner page (`features/admin/scanner`), optimized for laptop screens.
2. Camera scanner component; sends payload to the scan endpoint; shows the result states from the context document.
3. Auto-return to Ready after a short timeout (for example, 3 to 5 seconds).
4. Audio and color feedback (success green, duplicate amber, invalid red).
5. Keep the scanner page open. Handle camera permission errors with clear guidance.

### Tests (mandatory before approval)

- Unit: `SessionResolver` for normal day, late arrival, Morning Only, Afternoon Only, before first session, after last session.
- Feature: first scan of the day is Morning Time In; second is Morning Time Out; duplicate returns Duplicate; revoked QR returns Invalid QR; unapproved intern returns Pending; scan after completed day returns Completed.
- Concurrency: two simultaneous scans for the same intern and session produce one log.
- Timezone: a scan at 11:59 PM Manila time is assigned to the correct date.

**Approval gate 5.**

---

## 7. Phase 6 — Daily Records and OJT Hours

**Objective:** Raw logs become daily records. Valid rendered hours become OJT progress.

**Requires decision:** D3 (make-up rule) must be final before this phase.

### Backend tasks

1. Migration: `daily_attendance` (intern_id, attendance_date, am_in, am_out, pm_in, pm_out, rendered_minutes, status Present/Late/Absent/Incomplete/Holiday, schedule_version_id, computed_at). Unique on intern_id + attendance_date.
2. `DailyAttendanceBuilder`: derives the daily row from logs. Rebuilt whenever a log is added or corrected.
3. `RenderedHoursCalculator`: pure function. Excludes lunch. Respects arrangement. Applies D3 make-up rule. Unit-tested heavily.
4. `OjtProgressService`: sums valid rendered minutes, computes remaining and percent, sets `ojt_status` to Completed when threshold reached (and back to Ongoing if a correction lowers hours).
5. Recalculate on any log change inside the same transaction.
6. Intern endpoints: `GET /api/v1/intern/me/dashboard`, `GET /api/v1/intern/me/dtr?from=&to=`.

### Tests

- Normal day = expected minutes; late arrival with make-up = expected minutes; half-day = expected minutes.
- Holiday day adds zero hours.
- Correction lowering hours moves status from Completed back to Ongoing.
- Double counting impossible: same session cannot add minutes twice.

**Approval gate 6.**

---

## 8. Phase 7 — Intern Dashboard and DTR View

**Objective:** Interns see their own progress and records. Read-only.

### Frontend tasks

1. Intern dashboard: required, completed, remaining hours; overall progress bar; today's status; recent activity; latest records.
2. DTR page: date range filter; table with Date, AM In, AM Out, PM In, PM Out, Hours, Status.
3. Mobile-responsive layout (tables collapse to cards on small screens).
4. Profile page: own info, ID number, QR.

### Backend tasks

1. Confirm all intern endpoints scope to `auth()->user()->intern` only.
2. Feature tests: intern A cannot read intern B's DTR (403 or 404).

**Approval gate 7.**

---

## 9. Phase 8 — Admin Attendance Management

**Objective:** Admin views, searches, adds, and corrects attendance with reasons and audit.

### Backend tasks

1. `GET /api/v1/admin/attendance` with filters: search (name or ID), date, status, incomplete only.
2. `GET /api/v1/admin/attendance/missing` for incomplete or absent records on a date.
3. `POST /api/v1/admin/attendance/manual`: creates a log with source Manual, requires reason, audit-logged.
4. `POST /api/v1/admin/attendance/{log}/correct`: creates a new correcting log (source Correction, `corrects_log_id` set), requires reason, audit-logged. Original log is never edited.
5. Each write triggers `DailyAttendanceBuilder` and `OjtProgressService`.

### Frontend tasks

1. Attendance table with search, filters, and status badges.
2. Per-intern daily view.
3. Manual entry dialog (reason required).
4. Correction dialog showing old and new values.

### Tests

- Manual entry without reason is rejected.
- Correction creates a new log and keeps the original.
- Audit log entry created with previous and new values.

**Approval gate 8.**

---

## 10. Phase 9 — Holidays

**Objective:** Holidays are confirmed by admin and applied to the calendar without causing absences.

**Requires decision:** D5 (holiday source).

### Backend tasks

1. Migration: `holidays` (date, name, type, requires_attendance, scope all/selected, status confirmed) and `holiday_candidates` (date, name, source_url, detected_at, status pending/confirmed/dismissed).
2. `HolidayService`: add, edit, remove, confirm candidate, dismiss candidate. All audit-logged.
3. `HolidayDetectionService`: built only after D5 is decided. Initial version is admin-entered; source detection added as a separate task with a manual trigger.
4. Artisan command for scheduled checks (only if D5 allows).
5. Rules: confirmed holidays never create absences; holiday hours excluded from OJT unless override.

### Frontend tasks

1. Holiday calendar and list.
2. Pending candidates panel with confirm, edit, dismiss.
3. Add or edit holiday dialog.

**Approval gate 9.**

---

## 11. Phase 10 — ID Template Editor

**Objective:** Admin customizes and previews the printable ID card.

**Requires decision:** D7 (card dimensions and defaults).

### Backend tasks

1. Migration: `id_templates` (name, config JSON, is_active, updated_by). Only one active template.
2. Endpoints: get, update, preview data.
3. Validate the config schema (positions, font sizes, colors, dimensions).
4. Audit-log template changes.

### Frontend tasks

1. Template editor with live preview (positions, colors, fonts, logo).
2. Print view for a single intern card and a sheet of multiple cards.

**Approval gate 10.**

---

## 12. Phase 11 — DTR Reports (Excel and PDF)

**Objective:** Official, printable DTR files for one or many interns.

### Backend tasks

1. `DtrPdfExporter` using DomPDF and Blade templates in `resources/views/reports/`.
2. `DtrExcelExporter` using maatwebsite/excel.
3. `GET /api/v1/admin/reports/dtr?intern_ids[]=&from=&to=&format=pdf|xlsx`. Generation logic lives in services, not controllers.
4. Layout includes: intern information, daily records, daily and total rendered hours, incomplete attendance, signature fields.
5. Export is audit-logged (who exported, what range).

### Frontend tasks

1. Reports page: select interns (single or multiple), date range, format.
2. Download handling with blob responses and filename from headers.

### Tests

- Totals in the export match the Phase 6 calculator.
- Exports respect date range and selected interns.

**Approval gate 11.**

---

## 13. Phase 12 — Admin Dashboard

**Objective:** Summary view for the administrator, built on existing data.

### Backend tasks

1. `GET /api/v1/admin/dashboard` returns: total interns, pending approvals, approved, ongoing; today's present, late, absent, incomplete; total rendered hours; upcoming confirmed holidays; recent activity; recent records; scanner status.

### Frontend tasks

1. Summary cards, attendance overview, OJT progress overview, calendar, upcoming holidays, recent activity table.
2. Keep layout consistent with the reference image. Adapt content; do not copy every element blindly.

**Approval gate 12.**

---

## 14. Phase 13 — Hardening, Testing, and Deployment Prep

### Tasks

1. Security review: authorization on every admin and intern route; rate limiting on login and scan endpoints; no sensitive fields in QR payloads or logs.
2. Input validation review on all Form Requests.
3. Confirm no endpoint allows interns to modify attendance.
4. Database integrity: foreign keys, unique constraints, indexes on `attendance_date` and `intern_id`.
5. Run the full test suite (backend and frontend).
6. Accessibility pass on scanner and dashboards.
7. Responsive check on laptop, tablet, and mobile.
8. Prepare production `.env` template and deployment notes. Do not add unnecessary services.
9. Final SRS update to match what was built.

**Approval gate 13 (final).**

---

## 15. Testing Strategy (All Phases)

| Layer        | Tool                    | Focus                                                  |
| ------------ | ----------------------- | ------------------------------------------------------ |
| Backend unit | Pest                    | `SessionResolver`, `RenderedHoursCalculator`, `LateCalculator` |
| Backend feature | Pest HTTP tests      | Auth, roles, scan flow, corrections, exports           |
| Frontend unit| Vitest                  | Date formatting, status mapping, form schemas           |
| Frontend component | Testing Library | Scanner states, DTR table, forms                       |
| Manual       | Browser on Laragon      | Scanner with a real camera and printed ID              |

Every attendance and hour rule must have a test before its phase is approved.

---

## 16. Commit and Review Practice

- One branch or commit group per phase.
- Commit message format: `phase-N: short description` (for example, `phase-5: add scan service and session resolver`).
- Each phase ends with a summary: what was built, what was tested, what remains, and any open decisions.

---

## 17. Immediate Next Steps

1. Answer decisions **D1 through D9** (see Section 19 of `01-PROJECT-CONTEXT.md`). D1, D4, and D6 are needed first.
2. Approve this plan and the folder structure.
3. Begin **Phase 0** task by task. Pause at Approval Gate 0.
