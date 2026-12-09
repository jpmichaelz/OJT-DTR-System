# DSWD OJT DTR System — Folder Structure

The system is split into two independent applications: a Laravel API (`backend/`) and a
React + TypeScript SPA (`frontend/`). Each has its own dependencies, environment file,
and install step. Nothing is merged into one framework project.

Optionally, each folder can later become its own Git repository. The layout below works
either way.

---

## 1. Root Layout

```
ojt-dtr/
├── docs/                      # Project documentation (this folder)
│   ├── 01-PROJECT-CONTEXT.md
│   ├── 02-FOLDER-STRUCTURE.md
│   └── 03-IMPLEMENTATION-PLAN.md
├── backend/                   # Laravel API (independent app)
├── frontend/                  # React + TypeScript SPA (independent app)
├── .gitignore
└── README.md                  # Setup summary for both apps
```

---

## 2. Backend (Laravel API)

Created with `composer create-project laravel/laravel backend`, then adjusted as below.

```
backend/
├── app/
│   ├── Actions/                       # Single-purpose operations (optional, use sparingly)
│   ├── Console/
│   │   └── Commands/                  # Artisan commands (e.g., holiday sync, recalc)
│   ├── Enums/
│   │   ├── AccountStatus.php          # Pending, Approved, Rejected
│   │   ├── OjtStatus.php              # Ongoing, Completed
│   │   ├── AttendanceSession.php      # MorningIn, MorningOut, AfternoonIn, AfternoonOut
│   │   ├── AttendanceArrangement.php  # FullDay, MorningOnly, AfternoonOnly
│   │   ├── AttendanceSource.php       # Scanner, Manual, Correction
│   │   ├── HolidayType.php
│   │   └── UserRole.php               # Admin, Intern
│   ├── Exceptions/
│   │   └── Attendance/                # Domain exceptions (DuplicateScan, OutsideSession, ...)
│   ├── Http/
│   │   ├── Controllers/
│   │   │   └── Api/
│   │   │       ├── V1/
│   │   │       │   ├── Auth/          # Login, logout, register, me
│   │   │       │   ├── Admin/         # Admin-only controllers (grouped by module)
│   │   │       │   │   ├── RegistrationController.php
│   │   │       │   │   ├── InternController.php
│   │   │       │   │   ├── QrCodeController.php
│   │   │       │   │   ├── ScannerController.php
│   │   │       │   │   ├── AttendanceController.php
│   │   │       │   │   ├── ScheduleController.php
│   │   │       │   │   ├── HolidayController.php
│   │   │       │   │   ├── IdTemplateController.php
│   │   │       │   │   ├── ReportController.php
│   │   │       │   │   ├── DashboardController.php
│   │   │       │   │   └── AuditLogController.php
│   │   │       │   └── Intern/        # Intern-only controllers (read-only)
│   │   │       │       ├── DashboardController.php
│   │   │       │       └── DtrController.php
│   │   ├── Middleware/
│   │   │   ├── EnsureAccountApproved.php
│   │   │   └── EnsureRole.php
│   │   ├── Requests/                  # Form Request validation, grouped like controllers
│   │   │   ├── Auth/
│   │   │   ├── Admin/
│   │   │   └── Intern/
│   │   └── Resources/                 # API Resources (JSON shape)
│   ├── Models/
│   │   ├── User.php
│   │   ├── Intern.php
│   │   ├── InternQrCode.php
│   │   ├── WorkingSchedule.php
│   │   ├── ScheduleVersion.php
│   │   ├── AttendanceArrangement.php
│   │   ├── AttendanceLog.php          # Immutable raw scan/manual events
│   │   ├── DailyAttendance.php        # Derived per-intern, per-date summary
│   │   ├── Holiday.php
│   │   ├── HolidayCandidate.php       # Detected, awaiting admin confirmation
│   │   ├── IdTemplate.php
│   │   ├── AuditLog.php               # Append-only
│   │   └── Setting.php
│   ├── Policies/                      # Authorization (InternPolicy, AttendancePolicy, ...)
│   ├── Providers/
│   └── Services/                      # ALL business logic lives here
│       ├── Attendance/
│       │   ├── ScanService.php        # Resolves QR, picks action, writes log
│       │   ├── SessionResolver.php    # Maps time + schedule + arrangement to session
│       │   ├── DailyAttendanceBuilder.php
│       │   ├── LateCalculator.php
│       │   └── ManualEntryService.php
│       ├── Hours/
│       │   ├── RenderedHoursCalculator.php
│       │   └── OjtProgressService.php
│       ├── Schedule/
│       │   └── ScheduleService.php    # Versioning, effective dates
│       ├── Holiday/
│       │   ├── HolidayDetectionService.php
│       │   └── HolidayService.php
│       ├── Qr/
│       │   └── QrCodeService.php      # Generate, revoke, replace
│       ├── IdCard/
│       │   └── IdCardRenderer.php
│       ├── Reports/
│       │   ├── DtrPdfExporter.php
│       │   └── DtrExcelExporter.php
│       └── Audit/
│           └── AuditLogger.php
├── bootstrap/
├── config/
│   ├── app.php                        # timezone => Asia/Manila
│   ├── cors.php                       # allow frontend origin
│   ├── sanctum.php                    # stateful domains (if D1 = cookie auth)
│   └── dtr.php                        # OJT rules: grace periods, daily hours (custom)
├── database/
│   ├── factories/
│   ├── migrations/                    # Ordered, one concern per migration
│   └── seeders/
│       ├── AdminSeeder.php
│       └── ScheduleSeeder.php         # Initial example values only
├── public/
├── resources/                         # Not used for UI (API only); keep views for PDF templates
│   └── views/
│       └── reports/
│           ├── dtr-individual.blade.php
│           └── dtr-multi.blade.php
├── routes/
│   ├── api.php                        # Registers versioned route files below
│   ├── api/
│   │   ├── v1-auth.php
│   │   ├── v1-admin.php
│   │   └── v1-intern.php
│   ├── console.php
│   └── web.php                        # Unused by the SPA; keep minimal
├── storage/
├── tests/
│   ├── Feature/
│   │   ├── Auth/
│   │   ├── Admin/
│   │   ├── Attendance/                # Scan rules, duplicates, late, half-day
│   │   ├── Hours/                     # OJT calculation
│   │   ├── Holiday/
│   │   └── Reports/
│   └── Unit/
│       ├── Attendance/
│       └── Hours/
├── .env                               # Local secrets (not committed)
├── .env.example
├── artisan
├── composer.json
└── phpunit.xml / pest config
```

### Backend naming conventions

- Models: singular, PascalCase (`AttendanceLog`). Tables: plural, snake_case (`attendance_logs`).
- Controllers: `{Module}Controller`, one per resource, under the role folder.
- Services: verb or noun that describes the domain action (`ScanService`, `LateCalculator`).
- Enums: PHP 8.1+ backed enums, stored as string columns in MySQL.
- Migrations: one concern per file. Never edit a migration after it has been applied to a shared database.

### Backend API route convention

All endpoints are prefixed with `/api/v1`.

| Area     | Prefix                  | Access          |
| -------- | ----------------------- | --------------- |
| Auth     | `/api/v1/auth/*`        | Public or auth  |
| Intern   | `/api/v1/intern/*`      | Intern only     |
| Admin    | `/api/v1/admin/*`       | Admin only      |

Scanner endpoint (admin kiosk): `POST /api/v1/admin/scanner/scan`.

---

## 3. Frontend (React + TypeScript SPA)

Created with Vite: `npm create vite@latest frontend -- --template react-ts`, then adjusted below.

```
frontend/
├── public/
│   └── assets/
│       ├── dswd-logo.svg
│       └── dswd-logo-small.svg
├── src/
│   ├── app/
│   │   ├── App.tsx                    # Root component, providers
│   │   ├── main.tsx                   # Entry point (imported by index.html)
│   │   ├── router.tsx                 # Route tree, guards
│   │   └── providers/
│   │       ├── QueryProvider.tsx      # TanStack Query client
│   │       └── AuthProvider.tsx       # Current user, login state
│   ├── config/
│   │   ├── env.ts                     # Typed access to VITE_* variables
│   │   └── constants.ts               # Status labels, session names, colors
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts              # Axios/fetch instance, base URL, interceptors
│   │   │   ├── errors.ts              # Normalize API errors
│   │   │   └── endpoints/             # One file per backend module
│   │   │       ├── auth.ts
│   │   │       ├── registrations.ts
│   │   │       ├── interns.ts
│   │   │       ├── qr.ts
│   │   │       ├── scanner.ts
│   │   │       ├── attendance.ts
│   │   │       ├── schedules.ts
│   │   │       ├── holidays.ts
│   │   │       ├── idTemplate.ts
│   │   │       ├── reports.ts
│   │   │       ├── dashboard.ts
│   │   │       └── audit.ts
│   │   ├── date/
│   │   │   └── manila.ts              # Format UTC timestamps in Asia/Manila
│   │   └── utils/
│   ├── types/                         # Shared TypeScript types mirroring API resources
│   │   ├── auth.ts
│   │   ├── intern.ts
│   │   ├── attendance.ts
│   │   ├── schedule.ts
│   │   ├── holiday.ts
│   │   └── api.ts                     # Pagination, error envelope
│   ├── components/
│   │   ├── ui/                        # shadcn/ui primitives (Button, Card, Table, Dialog ...)
│   │   ├── layout/
│   │   │   ├── AppShell.tsx
│   │   │   ├── Sidebar.tsx            # White sidebar, DSWD logo at top
│   │   │   ├── Header.tsx
│   │   │   └── navItems.ts            # Admin and intern nav definitions
│   │   ├── common/
│   │   │   ├── StatCard.tsx
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── ProgressRing.tsx
│   │   │   ├── DataTable.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   └── ConfirmDialog.tsx
│   │   └── attendance/
│   │       ├── DtrTable.tsx
│   │       └── AttendanceCalendar.tsx
│   ├── features/                      # Feature modules: each owns its pages, hooks, forms
│   │   ├── auth/
│   │   │   ├── pages/LoginPage.tsx
│   │   │   ├── pages/RegisterPage.tsx
│   │   │   └── hooks/useLogin.ts
│   │   ├── admin/
│   │   │   ├── dashboard/
│   │   │   ├── registrations/
│   │   │   ├── interns/
│   │   │   ├── idcards/               # ID card generation, template editor, preview
│   │   │   ├── scanner/               # Kiosk page: camera, scan result, states
│   │   │   ├── attendance/            # Search, filter, manual entry, corrections
│   │   │   ├── schedules/
│   │   │   ├── holidays/
│   │   │   ├── reports/
│   │   │   └── audit/
│   │   └── intern/
│   │       ├── dashboard/
│   │       ├── dtr/
│   │       └── profile/               # View ID and QR only
│   ├── hooks/                         # Shared hooks (useDebounce, useMediaQuery ...)
│   ├── styles/
│   │   ├── index.css                  # Tailwind entry, CSS variables for brand tokens
│   │   └── tokens.css                 # Color tokens from the design system
│   └── test/
│       ├── setup.ts                   # Vitest + Testing Library setup
│       └── utils.tsx                  # Render helpers with providers
├── .env                               # Local config (not committed)
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── vite.config.ts                     # Dev server port, proxy if used
├── tailwind.config.ts
└── components.json                    # shadcn/ui config
```

### Frontend naming conventions

- Components: PascalCase files and exports (`StatCard.tsx`).
- Hooks: `useX.ts`, one hook per file where practical.
- API endpoint modules: camelCase file names, one per backend module.
- Feature folders: kebab-case or single word, grouped by role under `features/admin` and `features/intern`.
- Types mirror backend API resources. Keep field names identical to the API JSON.

### Frontend rules

- The frontend never calculates official hours or decides attendance actions. It only displays backend results.
- All dates and times come from the API as UTC ISO strings. Format them with `lib/date/manila.ts`.
- Role-based routes are enforced in `router.tsx`, and the backend still enforces the same rules.
- Use the shared `AppShell` for all authenticated pages so the sidebar and header stay consistent.

### Frontend environment

```
VITE_API_BASE_URL=http://ojt-dtr-api.test/api/v1
```

(Adjust the host to match the Laragon virtual host or `http://localhost:8000/api/v1`.)

---

## 4. Environment Setup Summary (Laragon)

| Component | Where it runs                                       |
| --------- | --------------------------------------------------- |
| MySQL     | Laragon MySQL service, database `dswd_ojt_dtr`      |
| PHP       | Laragon PHP (8.2+), with `pdo_mysql`, `gd`, `zip`   |
| Backend   | Laragon virtual host `ojt-dtr-api.test` or `php artisan serve` |
| Frontend  | Vite dev server on `http://localhost:5173`          |
| Node.js   | Installed via Laragon or nodejs.org (LTS)           |

### CORS and auth (must match)

- `backend/config/cors.php` allows `http://localhost:5173`.
- If D1 = cookie auth: `SANCTUM_STATEFUL_DOMAINS` includes `localhost:5173`, and `SESSION_DOMAIN` is set correctly.
- If D1 = token auth: frontend stores the token and sends `Authorization: Bearer` on each request.

---

## 5. Git and Ignore Rules

- Commit `backend/.env.example` and `frontend/.env.example`. Never commit real `.env` files.
- Ignore `backend/vendor/`, `backend/storage/*.key`, `frontend/node_modules/`, `frontend/dist/`.
- Keep `docs/` in the root repository so requirements and code evolve together.
