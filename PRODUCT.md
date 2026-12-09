# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Administrator (single account for MVP):** DSWD office staff operating a laptop QR scanner kiosk through the working day, approving/rejecting intern registrations, issuing and printing intern ID cards, managing schedules/holidays/arrangements, correcting attendance with audit reasons, monitoring OJT progress, and exporting official Excel/PDF DTRs.
- **OJT Intern:** Student trainees who register for approval, scan their printed QR ID at the kiosk, and check their own daily attendance, 4-session status, completed/remaining OJT hours, and DTR history (primarily on mobile or desktop). Interns can never modify attendance records and only see their own data.

## Product Purpose

Digitize OJT intern attendance for the Department of Social Welfare and Development (DSWD), Philippines. Replace manual logbooks with QR-based kiosk scanning, automated session resolution and hour calculation, real-time OJT completion tracking, and printable official DTR exports (Excel `.xlsx` and PDF).

## Positioning

A backend-authoritative civic attendance system where interns never manually pick Time In or Time Out — the server resolves the exact session from the active schedule, per-date half-day arrangement, and existing immutable logs in `Asia/Manila` time.

## Operating Context

- **Kiosk workflow:** Admin leaves the QR scanner page open on a laptop throughout the working day; interns scan printed ID cards with opaque random QR tokens and see immediate pass/fail confirmation before the screen auto-resets to Ready.
- **Four-session day:** Morning Time In, Morning Time Out, Afternoon Time In, Afternoon Time Out, with lunch breaks never counted toward OJT hours.
- **Official recordkeeping:** Printable DTRs (individual and multi-intern) with signature fields; append-only audit trail for every administrative mutation.
- **Timezone:** All business logic and display use `Asia/Manila` (UTC+08:00); timestamps are stored in UTC.

## Capabilities and Constraints

- **Stack:** Decoupled Laravel 13 REST API (`backend/`, MySQL `dswd_ojt_dtr`, Laravel Sanctum) + React 19 / TypeScript / Vite / Tailwind CSS v4 / shadcn/ui SPA (`frontend/`).
- **Single source of truth:** Backend validates all QR scans, decides attendance actions, flags late arrivals, and calculates rendered/OJT hours. Frontend never computes official hours or decides attendance actions.
- **Immutability:** Raw attendance logs are never overwritten; corrections append new records referencing the original. Audit logs are append-only. Schedule changes are versioned and never rewrite history.
- **MVP scope:** Auth & registration approval, Intern ID & QR generation/revocation, QR scanner & validation, Intern & Admin dashboards, DTR management, OJT hour calculation, schedule/holiday/arrangement management, manual entries & corrections with required reasons, ID template editor, Excel/PDF DTR export, and audit trail.
- **Open product decisions (`D1`–`D9`):** Auth mode (Sanctum token vs SPA cookie), exact late grace period & make-up rules, default working days/hours, holiday auto-detection source, QR token signing, ID card print defaults, offline scanner support, and intern correction requests remain explicitly undecided in `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§19).

## Brand Commitments

- **Organization:** Department of Social Welfare and Development (DSWD), Philippines.
- **Visual authority:** Official DSWD color palette (`#003DA5` Primary Blue, `#172554` Dark Navy, `#CE1126` Accent Red, `#FCD116` Accent Yellow), white sidebar with unboxed DSWD logo at top, `Inter` typography, and Lucide icons only. Light theme first.

## Evidence on Hand

- Project specification: `OJT-DTR-docs/01-PROJECT-CONTEXT.md`, `OJT-DTR-docs/02-FOLDER-STRUCTURE.md`, `OJT-DTR-docs/03-IMPLEMENTATION-PLAN.md`.
- Implemented design tokens: `frontend/src/styles/tokens.css`, `frontend/src/index.css`.
- Real user data, official DSWD logo SVG assets (`frontend/public/assets/dswd-logo.svg`), and live attendance records are not yet populated — do not fabricate statistics, testimonials, or placeholder branding.

## Product Principles

1. **Authoritative accuracy:** Attendance records and rendered hours are auditable government records; clarity and correctness outrank ornament.
2. **Zero-friction kiosk scanning:** Scanner states must be unmistakable at arm's length and recover automatically to Ready.
3. **Calm civic clarity:** Scannable tables, restrained density, and unmistakable status indicators for both desktop admins and mobile interns.
4. **Traceability by default:** Every administrative override requires a clear reason and leaves a permanent audit trail.

## Accessibility & Inclusion

- WCAG AA contrast across all text, status badges, and kiosk confirmations (pair `#FCD116` yellow highlights only with `#172554` dark navy text, never white).
- Admin QR scanner optimized for laptop viewports; intern dashboard fully usable on mobile screens without horizontal overflow.
- Visible keyboard focus states and semantic HTML across forms, tables, and navigation.
