# DSWD OJT DTR System — Agent Instructions

Decoupled monorepo: Laravel REST API (`backend/`) + React/TypeScript Vite SPA (`frontend/`), MySQL (`dswd_ojt_dtr`), timezone `Asia/Manila`.

## Documentation Routing (Read On Demand)

Do not read all docs upfront. Before answering questions, planning, or writing code, read only the doc and section matching the user's request:

| User question or task                                                 | Read                                                  |
| --------------------------------------------------------------------- | ----------------------------------------------------- |
| Purpose, roles, MVP scope                                             | `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§1–2, §15)      |
| Registration, approval, intern ID, QR rules, ID card                  | `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§3–4)           |
| QR scanner flow, attendance actions, admin attendance edits           | `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§5–6)           |
| Intern/Admin dashboards, OJT hours & completion                       | `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§7–8, §12)      |
| Schedules, arrangements, holidays, DTR reports, audit trail           | `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§9–11, §13)     |
| Design system, colors, UI conventions                                 | `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§14)            |
| Authoritative business rules, tech stack, architecture, working rules | `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§16–18, §20)    |
| Unresolved design decisions (`D1`–`D9`)                               | `OJT-DTR-docs/01-PROJECT-CONTEXT.md` (§19)            |
| Root layout, file placement, naming, git ignore rules                 | `OJT-DTR-docs/02-FOLDER-STRUCTURE.md` (§1, §5)        |
| Backend structure (enums, models, controllers, services, routes)      | `OJT-DTR-docs/02-FOLDER-STRUCTURE.md` (§2)            |
| Frontend structure (pages, components, API client, state)             | `OJT-DTR-docs/02-FOLDER-STRUCTURE.md` (§3)            |
| Laragon, MySQL, CORS, `.env`, local dev setup                         | `OJT-DTR-docs/02-FOLDER-STRUCTURE.md` (§4)            |
| Phase roadmap, dependencies, task checklist, approval gates           | `OJT-DTR-docs/03-IMPLEMENTATION-PLAN.md` (§0–14, §17) |
| Testing strategy, commit and review practice                          | `OJT-DTR-docs/03-IMPLEMENTATION-PLAN.md` (§15–16)     |
| Laravel/Boost backend setup and conventions                           | `backend/AGENTS.md`                                   |

## Non-Negotiable Guardrails

- **Single source of truth:** Backend validates scans, resolves attendance actions, and computes rendered/OJT hours. Frontend never computes official hours or decides attendance actions.
- **Thin controllers:** Business logic lives in `backend/app/Services/`. Controllers only validate (Form Requests), authorize, call services, and return API Resources.
- **Immutable attendance & audit:** Raw attendance logs are never overwritten; corrections append new records referencing the original. Admin actions require a reason where specified and write to the audit log.
- **Timezone:** Store timestamps in UTC; run all business logic and display in `Asia/Manila`.
- **Open decisions (`D1`–`D9`):** Never assume answers. Check `01-PROJECT-CONTEXT.md` §19 before starting a dependent phase and ask the user to confirm.
- **Phased workflow:** Work task-by-task within the active phase (`03-IMPLEMENTATION-PLAN.md`) and wait for explicit approval at each phase gate.
- **Task tracking:** After completing any task in `OJT-DTR-docs/03-IMPLEMENTATION-PLAN.md`, append `(finished)` to that task item in the doc. When all tasks in a phase are complete, also append `(finished)` to that phase's heading and wrap the finished phase section in an HTML comment (`<!-- ... -->`).
- **Testing:** Write Pest tests for every backend attendance/hour rule and Vitest + Testing Library tests for frontend flows.
- **Block comments:** Add a short comment above each logical code block explaining what that part does; do not comment every individual line.
- **Interactive affordances:** All buttons and clickable/interactive elements must use `cursor-pointer` (and `disabled:cursor-not-allowed`) with clear hover/focus interaction feedback.
