# Implementation Progress & Execution Log

> **Purpose:** Persistent source of truth for phase/task completion and every coding-agent prompt execution. Update this file on every execution; preserve historical entries.
> **Timezone:** Record real timestamps as ISO 8601 with the actual `Asia/Jakarta` UTC offset. Never estimate or backdate timestamps.

## 1. Overall status

- **Current phase:** Phase 3 — Catalog and customer flow (Phase 2 session task still open; the user chose to start Phase 3)
- **Current task:** Categories/menus CRUD, image storage, active states, sorting — EXEC-021 (branch `phase-3-catalog`)
- **Overall status:** IN PROGRESS
- **Last updated:** 2026-12-23T13:15:12.550+07:00 (EXEC-021)
- **Next action:** With approval, push `phase-3-catalog` (EXEC-021 committed as `72214a7`). Then, with approval, plan the next task (Phase 3 "Variants/add-ons and menu configuration editor", or the open Phase 2 session task).
- **Open blockers:** None recorded.

## 2. Phase checklist

Use `NOT STARTED`, `IN PROGRESS`, `BLOCKED`, or `COMPLETED`. A phase is completed only when its acceptance criteria are met and the required quality checks pass, or an explicitly approved exception is documented.

| Phase | Scope | Status | Completed at (Asia/Jakarta) | Notes / blocker |
|---|---|---|---|---|
| 0 | Foundation | IN PROGRESS | — | All listed Phase 0 tasks verified (Supabase clients item verified by EXEC-010); the planning item is still `[~]`, so the phase stays open pending user confirmation. |
| 1 | Auth, roles, and shell | COMPLETED | 2026-12-23T11:43:06.454+07:00 | All 5 tasks verified (EXEC-010 to EXEC-016) and merged to `master` via PR #2 (`b9a668b`). Marked COMPLETED with user approval in EXEC-017. |
| 2 | Restaurant settings, tables, sessions | IN PROGRESS | — | Hours and timezone utilities done (EXEC-017). Table CRUD/QR/PDF done (EXEC-018). Sessions and temporary close remain. |
| 3 | Catalog and customer flow | IN PROGRESS | — | Categories/menus CRUD verified by EXEC-021; four Phase 3 tasks remain. |
| 4 | Voucher and order creation | NOT STARTED | — | — |
| 5 | Payments | NOT STARTED | — | — |
| 6 | Confirmation, receipts, kitchen queue | NOT STARTED | — | — |
| 7 | Transactions, Admin operations, analytics | NOT STARTED | — | — |
| 8 | Hardening and release | NOT STARTED | — | — |

## 3. Task checklist

Add concrete tasks under the relevant phase as they are agreed. Do not mark a task complete until its acceptance criteria and required checks are satisfied.

### Phase 0 — Foundation

- [x] Inspect repository structure, package manager, existing conventions, and current implementation.
- [~] Propose the foundation implementation plan for review.
- [x] After approval, implement the agreed foundation slice(s). — EXEC-003
- [x] Review and propose the Supabase environment and migration workflow. — EXEC-005; approved before implementation.
- [x] Configure and verify the Supabase environment and migration workflow. — EXEC-005; verified 2026-12-22T10:47:12.0919132+07:00. Scope: `supabase/`, npm manifests, and local development docs.
- [x] Review and propose the tooling, environment validation, logging, and error envelope plan. — EXEC-007; approval recorded by EXEC-008 at 2026-12-22T10:54:54.9516105+07:00.
- [x] Verify configured lint, typecheck, and test runner. — EXEC-008; verified 2026-12-22T10:57:05.5273071+07:00. Existing npm scripts and ESLint, TypeScript, and Vitest configs.
- [x] Verify environment validation, safe logging, and the existing error envelope against the API requirements. — EXEC-008; verified 2026-12-22T10:57:05.5273071+07:00. Scope: `src/lib/env*.ts`, `src/lib/logging/logger.ts`, `src/lib/http/error-envelope.ts`, and their tests.
- [x] Create server/client Supabase clients; protect the service role key. — EXEC-010; verified 2026-12-22T11:21:32.074+07:00. `src/lib/supabase/browser.ts` uses only `getPublicEnv()`; `src/lib/supabase/server.ts` uses request cookies; `src/lib/env.server.ts` (`import "server-only"`) is the only service-role holder and is imported only by tests. The server client is now used by auth server actions, the callback route, and `server-only` session helpers.

### Phase 1 — Auth, roles, and shell

- [x] Supabase Auth login/logout/reset. — EXEC-010; verified 2026-12-22T11:21:32.074+07:00. Scope: `src/app/(auth)/`, `src/app/auth/callback/`, `src/app/account/`, `src/lib/auth/`, `src/proxy.ts`, `src/components/ui/{input,label}.tsx`, `supabase/config.jsonc`, auth tests, `LOCAL_DEVELOPMENT.md`. Commit `2a8c1bf`. Reopened by EXEC-011 (login showed a separate rate-limit message); fixed and re-verified 2026-12-22T11:25:07.742+07:00.
- [x] Staff profile and roles ADMIN/STAFF. — EXEC-012; verified 2026-12-22T11:33:37.349+07:00. Scope: `supabase/migrations/20261222042957_staff_profiles.sql`, `supabase/tests/staff_profiles.test.sql`, `src/lib/supabase/database.types.ts`, typed `src/lib/supabase/{server,browser}.ts`, `src/lib/auth/profile.ts`, `src/components/auth/access-denied.tsx`, `src/app/account/page.tsx`, `src/tests/staff-profile.test.ts`, `LOCAL_DEVELOPMENT.md`. `GET /api/v1/staff/profile` deferred (approved) to the Staff layout/profile page task.
- [x] Server-side authorization and RLS baseline. — EXEC-013; verified 2026-12-22T11:43:06.525+07:00. Reopened by EXEC-014 (API guard exported as `authorizeStaff` instead of the approved `authorizeStaffRequest`); renamed and re-verified 2026-12-22T11:46:25.034+07:00. Scope: `supabase/migrations/20261222044016_rls_baseline.sql`, `supabase/tests/rls_baseline.test.sql`, `src/lib/auth/authorization.ts`, `src/components/auth/forbidden.tsx`, `src/tests/authorization.test.ts`, `SECURITY.md`, `LOCAL_DEVELOPMENT.md`.
- [x] Admin/Staff layouts and navigation. — EXEC-015, completed 2026-12-22T12:02:03.031+07:00 (`src/app/admin`, `src/app/staff`, `src/components/shell`, `src/lib/navigation`, `/account` role router, `GET /api/v1/staff/profile`).
- [x] Seed first Admin securely. — EXEC-016, completed 2026-12-22T12:09:43.732+07:00 (`supabase/migrations/20261222050624_bootstrap_first_admin.sql`, `supabase/tests/bootstrap_first_admin.test.sql`, docs).

### Phase 2 — Restaurant settings, tables, sessions

- [x] Restaurant hours and timezone utilities. — EXEC-017, completed 2026-12-23T11:43:06.454+07:00 (`src/lib/time/jakarta.ts`, `src/lib/time/operating-hours.ts`, `src/tests/operating-hours.test.ts`, `BUSINESS_RULES.md`).
- [x] Table CRUD, stable QR URL/code, PDF downloads. — EXEC-018, 2026-12-23T12:17:38.804+07:00. Affected: `supabase/migrations/20261223045352_dining_tables.sql`, `src/modules/tables/`, `src/app/api/v1/admin/tables/`, `src/app/admin/tables/`.
- [ ] Session creation/join/expiry and concurrency constraints.
- [x] Temporary close/reopen and customer-facing state. — EXEC-019, completed 2026-12-23T12:41:49.284+07:00. Includes `restaurant_settings`, operating-hours GET/PUT, and `/admin/operating-hours` (deferred from EXEC-017).

### Phase 3 — Catalog and customer flow

- [x] Categories/menus CRUD, image storage, active states, sorting. — EXEC-021, completed 2026-12-23T13:15:12.550+07:00. Admin-only; anonymous catalog read and `catalog_change_notices` deferred to "Public catalog".
- [ ] Variants/add-ons and menu configuration editor.
- [ ] Built-in/custom templates, categories, preview, apply, duplicate, save-from-menu, optimistic locking.
- [ ] Public catalog and guided customer UI.
- [ ] Local cart persistence, validation, item/order notes.

## 4. Prompt execution log

Append one entry for every coding-agent prompt execution. Do not edit away old entries. Use a unique sequential ID (`EXEC-001`, `EXEC-002`, ...). Timestamps must be actual execution times in ISO 8601 with the `Asia/Jakarta` offset.

### EXEC-000 — Tracker initialization

- **Start:** Not recorded (tracker created before implementation execution)
- **End:** Not recorded
- **Phase / task:** Documentation setup
- **Objective:** Add persistent progress tracking rules and template.
- **Status:** TEMPLATE
- **Changed files:** `AGENTS.md`, `docs/03-implementation/IMPLEMENTATION_PLAN.md`, `docs/04-ai/AI_INSTRUCTIONS.md`, `docs/03-implementation/PROGRESS.md`
- **Checks:** Not run as part of this documentation-template preparation; the coding agent must record checks for its own executions.
- **Result / next action:** Begin with Phase 0 repository inspection.

### EXEC-001 — Add root project README

- **Start:** 2026-12-22T10:16:10+07:00
- **End:** 2026-12-22T10:16:41+07:00
- **Phase / task:** Documentation — Root README
- **Objective:** Add an accurate root README covering the product, planned architecture, repository documentation, local prerequisites, project status, and implementation workflow.
- **Status:** COMPLETED
- **Changed files:** `README.md`, `docs/03-implementation/PROGRESS.md`

#### Quality checks

| Check | Exact command | Timestamp (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|
| Test | `N/A` | `2026-12-22T10:16:41+07:00` | NOT APPLICABLE | Documentation-only change; no package/test runner exists yet. |
| Lint | `N/A` | `2026-12-22T10:16:41+07:00` | NOT APPLICABLE | Documentation-only change; no package/lint script exists yet. |
| Build | `N/A` | `2026-12-22T10:16:41+07:00` | NOT APPLICABLE | Documentation-only change; no application/package build exists yet. |
| Typecheck | `N/A` | `2026-12-22T10:16:41+07:00` | NOT APPLICABLE | Documentation-only change; no package/typecheck script exists yet. |

- **Result:** Added the root README with product scope, implementation status, agreed technology stack, repository structure, documentation links, local prerequisites, technical constraints, and contribution workflow.
- **Blockers / risks:** The repository has no application/package scripts yet, so setup commands cannot be verified until Phase 0 creates them.
- **Next action:** Review the README and begin the approved Phase 0 foundation work.

### EXEC-002 — Translate root README to English

- **Start:** 2026-12-22T10:17:32+07:00
- **End:** 2026-12-22T10:17:58+07:00
- **Phase / task:** Documentation — Root README
- **Objective:** Translate the root project README completely into English.
- **Status:** COMPLETED
- **Changed files:** `README.md`, `docs/03-implementation/PROGRESS.md`

#### Quality checks

| Check | Exact command | Timestamp (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|
| Test | `N/A` | `2026-12-22T10:17:58+07:00` | NOT APPLICABLE | Documentation-only change; no package/test runner exists yet. |
| Lint | `N/A` | `2026-12-22T10:17:58+07:00` | NOT APPLICABLE | Documentation-only change; no package/lint script exists yet. |
| Build | `N/A` | `2026-12-22T10:17:58+07:00` | NOT APPLICABLE | Documentation-only change; no application/package build exists yet. |
| Typecheck | `N/A` | `2026-12-22T10:17:58+07:00` | NOT APPLICABLE | Documentation-only change; no package/typecheck script exists yet. |

- **Result:** Translated the complete root README into English.
- **Blockers / risks:** None.
- **Next action:** Review the English README and continue with the approved Phase 0 foundation work.

### EXEC-003 — Phase 0 foundation planning

- **Start:** 2026-12-22T10:21:51+07:00
- **End:** 2026-12-22T10:33:23+07:00
- **Phase / task:** Phase 0 — Foundation / Initialize Next.js App Router + TypeScript + Tailwind + shadcn/ui
- **Objective:** Complete the pre-implementation review and prepare an approval-ready foundation implementation plan without changing application code.
- **Status:** COMPLETED
- **Initial Git branch:** `master`
- **Initial Git commit:** `c6ba248 documentation`
- **Changed files:** `package.json`, `package-lock.json`, `.nvmrc`, `.env.example`, `.gitignore`, `components.json`, `eslint.config.mjs`, `next.config.ts`, `public/`, `src/`, `tsconfig.json`, `vitest.config.mts`, `docs/03-implementation/PROGRESS.md`

#### Quality checks

| Check | Exact command | Timestamp (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|
| Unit Test | `npm run test:run` | `2026-12-22T10:32:24+07:00` | `2026-12-22T10:32:28+07:00` | PASS | 1 test file and 1 test passed. |
| Integration Test | `N/A` | `2026-12-22T10:33:23+07:00` | `2026-12-22T10:33:23+07:00` | NOT APPLICABLE | This foundation slice has no database or integration behavior. |
| Full Test | `npm run test:run` | `2026-12-22T10:32:24+07:00` | `2026-12-22T10:32:28+07:00` | PASS | This is the configured full Vitest suite and it passed. |
| Lint | `npm run lint` | `2026-12-22T10:32:34+07:00` | `2026-12-22T10:32:40+07:00` | PASS | ESLint completed without errors. |
| Typecheck | `npm run typecheck` | `2026-12-22T10:32:48+07:00` | `2026-12-22T10:32:52+07:00` | PASS | `tsc --noEmit` completed without errors. |
| Format | `npm run format:check` | `2026-12-22T10:33:00+07:00` | `2026-12-22T10:33:10+07:00` | PASS | Prebuild formatting check passed. |
| Build | `npm run build` | `2026-12-22T10:33:00+07:00` | `2026-12-22T10:33:10+07:00` | PASS | Production build and static page generation passed. |
| Dev Server Smoke | `npm run dev -- --hostname 127.0.0.1 --port 3100` | `2026-12-22T10:31:17+07:00` | `2026-12-22T10:31:17+07:00` | PASS | Server was ready and returned HTTP 200 for `/` with the expected title. |

- **Result:** Initialized the Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui foundation. Added Vitest, lint, typecheck, formatting, environment validation, Supabase browser/server client structure, shared design tokens, a foundation smoke test, and placeholder environment configuration.
- **Blockers / risks:** Full Supabase CLI stack, migrations, and seed data remain outside this execution task. The service-role credential must remain server-only. The Vitest suite currently contains only a smoke test.
- **Next action:** In a separate approved Phase 0 execution, configure the Supabase local/dev/prod environment and migration workflow.

### EXEC-004 — Create and publish Phase 0 base branch

- **Start:** 2026-12-22T10:35:12+07:00
- **End:** 2026-12-22T10:35:56+07:00
- **Phase / task:** Phase 0 — Foundation / Create base branch and publish foundation changes
- **Objective:** Create `phase-0-foundation`, commit the implemented Phase 0 foundation, and push it to `origin`.
- **Status:** COMPLETED
- **Initial Git branch:** `master`
- **Initial Git commit:** `c6ba248 documentation`
- **Changed files:** `docs/03-implementation/PROGRESS.md`

#### Quality checks

| Check | Exact command | Timestamp (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|
| Test | `N/A` | `2026-12-22T10:35:56+07:00` | `2026-12-22T10:35:56+07:00` | NOT APPLICABLE | No source code was changed in this branch/publish execution; foundation checks passed in EXEC-003. |
| Lint | `N/A` | `2026-12-22T10:35:56+07:00` | `2026-12-22T10:35:56+07:00` | NOT APPLICABLE | No source code was changed in this branch/publish execution; foundation checks passed in EXEC-003. |
| Build | `N/A` | `2026-12-22T10:35:56+07:00` | `2026-12-22T10:35:56+07:00` | NOT APPLICABLE | No source code was changed in this branch/publish execution; foundation checks passed in EXEC-003. |
| Typecheck | `N/A` | `2026-12-22T10:35:56+07:00` | `2026-12-22T10:35:56+07:00` | NOT APPLICABLE | No source code was changed in this branch/publish execution; foundation checks passed in EXEC-003. |

- **Commit:** `980f6be feat: initialize Phase 0 foundation`
- **Push:** `phase-0-foundation` published to `origin` and configured to track `origin/phase-0-foundation`.
- **Result:** Created and pushed the Phase 0 base branch with the foundation implementation.
- **Blockers / risks:** The pre-existing `docs/TEMPLATE_PROMPT.md` edit was intentionally left uncommitted because it is outside this foundation commit.
- **Next action:** Continue Phase 0 by configuring the local/development/production Supabase environment and migration workflow.

### EXEC-005 — Supabase environment and migration workflow

- **Start:** 2026-12-22T10:38:44.517+07:00
- **End:** 2026-12-22T10:47:26.8941591+07:00
- **Phase / task:** Phase 0 — Foundation / Configure Supabase local/dev/prod environments and migration workflow
- **Objective:** Continue EXEC-004 by reviewing, proposing, and, once approved, implementing the Supabase workflow without accessing hosted environments.
- **Status:** COMPLETED
- **Initial Git branch / commit:** `phase-0-foundation` / `6689bbb`
- **Implementation commit:** `8dc6b03 feat: configure local Supabase infrastructure`
- **Changed files:** `package.json`, `package-lock.json`, `supabase/config.jsonc`, `supabase/.gitignore`, `supabase/README.md`, `README.md`, `docs/01-architecture/LOCAL_DEVELOPMENT.md`, `docs/03-implementation/PROGRESS.md`

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test | `npm run test:run` | `2026-12-22T10:41:46.5136525+07:00` | `2026-12-22T10:42:08.3231213+07:00` | PASS | One test passed. |
| Full Test | `npm run test:run` | `2026-12-22T10:41:46.5136525+07:00` | `2026-12-22T10:42:08.3231213+07:00` | PASS | Same invocation covered the full configured suite. |
| Lint | `npm run lint` | `2026-12-22T10:42:08.3309323+07:00` | `2026-12-22T10:42:21.8764446+07:00` | PASS | ESLint. |
| Typecheck | `npm run typecheck` | `2026-12-22T10:42:21.8773733+07:00` | `2026-12-22T10:42:27.6809146+07:00` | PASS | TypeScript. |
| Build | `npm run build` | `2026-12-22T10:42:27.6814801+07:00` | `2026-12-22T10:42:42.5210264+07:00` | PASS | Includes the prebuild formatting check. |
| Integration (first attempt) | `npx --no-install supabase --workdir $scratch start`, `migration new phase0_smoke`, `migration list` | `2026-12-22T10:40:51.9167668+07:00` | `2026-12-22T10:45:35.6982803+07:00` | FAIL | Stack started and migration commands returned exit 0; the smoke harness's pending-list assertion failed, so it stopped before applying the migration. Stack stopped successfully. |
| Integration (retry) | `npx --no-install supabase --workdir $scratch start`, `migration new phase0_smoke`, `migration list`, `migration up`, `migration list`, `migration up`; SQL assertions via `docker exec` and `psql` on the isolated database container | `2026-12-22T10:45:53.8736887+07:00` | `2026-12-22T10:47:12.0919132+07:00` | PASS | Verified schema creation, a single migration ledger entry, and safe re-run. Stopped the isolated stack and removed the temporary migration files without a database reset. |

- **Result:** Pinned Supabase CLI 3.7.0; initialized the Docker-backed local stack; configured the approved local signup and password rules; documented local migrations and separate hosted staging and production environments.
- **Blockers / risks:** None for the approved slice. Hosted environments were not accessed or provisioned. No domain migration or seed was added. Existing unrelated workspace changes were preserved.
- **Next action:** Review the remaining Phase 0 tooling and Supabase client boundaries. No later phase was started.

### EXEC-006 — Independent re-verification of EXEC-005

- **Start:** 2026-12-22T10:49:18.204+07:00
- **End:** 2026-12-22T10:51:42.613+07:00
- **Phase / task:** Phase 0 — Foundation / Configure Supabase local/dev/prod environments and migration workflow (re-verification)
- **Objective:** Re-verify EXEC-005 claims with retained evidence: Git state, commit contents, config safety, quality checks, and the migration smoke workflow. No new feature scope.
- **Status:** COMPLETED
- **Initial Git branch / commit:** `phase-0-foundation` / `38f4273` (ahead of `origin/phase-0-foundation` by 2; `8dc6b03` and `38f4273` not pushed)
- **Commit:** `714acc4 docs: record EXEC-006 Supabase re-verification`
- **Push:** Pushed to `origin/phase-0-foundation` at 2026-12-22T10:53:07.573+07:00.
- **Changed files:** `docs/03-implementation/PROGRESS.md` (this entry only)

#### Verified facts

- `8dc6b03` contains only `README.md`, `docs/01-architecture/LOCAL_DEVELOPMENT.md`, `package.json`, `package-lock.json`, `supabase/.gitignore`, `supabase/README.md`, `supabase/config.jsonc`. `38f4273` contains only `docs/03-implementation/PROGRESS.md`.
- `package.json` pins `supabase` `3.7.0` (dev dependency); `npx --no-install supabase --version` → `3.7.0`. Docker server `29.10.1`.
- `supabase/config.jsonc`: `enable_signup: false`, `minimum_password_length: 8`, `password_requirements: "letters_digits"`, Postgres `major_version: 17`. Secret-like fields use only `env(...)` references or are commented examples; no literal secrets.
- No `supabase/migrations/` directory or seed is committed; no hosted project was linked or accessed.
- Docs reference `supabase/config.jsonc` (not `config.toml`) and document separate local / staging / production Supabase projects.
- User changes `AGENTS.md` and `docs/TEMPLATE_PROMPT.md` remain uncommitted and untouched.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test | `npm run test:run` | `2026-12-22T10:49:36.239+07:00` | `2026-12-22T10:49:44.192+07:00` | PASS | 1 file, 1 test passed. |
| Full Test | `npm run test:run` | `2026-12-22T10:49:36.239+07:00` | `2026-12-22T10:49:44.192+07:00` | PASS | Same invocation is the full configured suite. |
| Lint | `npm run lint` | `2026-12-22T10:49:44.194+07:00` | `2026-12-22T10:49:56.141+07:00` | PASS | Exit 0. |
| Typecheck | `npm run typecheck` | `2026-12-22T10:49:56.142+07:00` | `2026-12-22T10:50:00.078+07:00` | PASS | Exit 0. |
| Build | `npm run build` | `2026-12-22T10:50:00.078+07:00` | `2026-12-22T10:50:12.034+07:00` | PASS | Includes prebuild format check; routes `/`, `/_not-found` prerendered. |
| Integration (migration smoke) | Scratch copy of `supabase/config.jsonc` with `project_id` `exec006-smoke`; `npx --no-install supabase --workdir <scratch> start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor`, `migration new phase0_smoke`, `migration list --local`, `migration up --local`, `migration list --local`, `migration up --local`, `psql` assertions via `docker exec supabase_db_exec006-smoke`, `stop --no-backup` | `2026-12-22T10:50:29.118+07:00` | `2026-12-22T10:51:28.833+07:00` | PASS | All CLI steps exit 0. List before up: local `20261222035108`, remote empty; after up: both `20261222035108`. Rerun applied `[]`. `public.phase0_smoke` exists (`t`); ledger count for `phase0_smoke` = 1. Stack stopped; no `exec006` containers remain; scratch migration never in the repository. No `db reset`. CLI warns `--local` is redundant (to be removed in v4). |

- **Result:** All EXEC-005 claims confirmed with retained evidence. The EXEC-005 checklist items remain valid.
- **Blockers / risks:** None. User approved committing this record and pushing the branch. This post-push tracker detail is being committed separately.
- **Next action:** Review the remaining Phase 0 items (env validation, logging/error envelope, Supabase client boundaries) with approval.

### EXEC-007 — Review foundation tooling and shared helpers

- **Start:** 2026-12-22T10:53:48.1430111+07:00
- **End:** 2026-12-22T10:54:10.7382386+07:00
- **Phase / task:** Phase 0 — Foundation / Add lint, typecheck, test runner, env validation, logging, error envelope
- **Objective:** Review what EXEC-003 already delivered and propose the smallest implementation and verification plan for approval.
- **Status:** BLOCKED (awaiting implementation approval)
- **Initial Git branch / commit:** `phase-0-foundation` / `5eb8b4cd4002e443aa153279e5e6424d4caa87b2`
- **Initial worktree:** `AGENTS.md` and `docs/TEMPLATE_PROMPT.md` already modified; no staged changes. Preserve both.
- **Changed files:** `docs/03-implementation/PROGRESS.md` only.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test | `npm run test:run` | — | — | NOT RUN | Approval-gated planning only. |
| Full Test | `npm run test:run` | — | — | NOT RUN | Same configured Vitest invocation; deferred until approval. |
| Integration Test | N/A | — | — | NOT APPLICABLE | No route, database, or provider behavior changed. |
| Lint | `npm run lint` | — | — | NOT RUN | Approval-gated planning only. |
| Typecheck | `npm run typecheck` | — | — | NOT RUN | Approval-gated planning only. |
| Build | `npm run build` | — | — | NOT RUN | Approval-gated planning only. |

- **Result:** ESLint, strict TypeScript, and Vitest with one page smoke test already exist. Public and server environment validation currently share a module imported by the browser client. The logger forwards arbitrary context without enforcing correlation fields. The error helper already returns `error.code`, `error.message`, and optional `error.requestId`; the API spec requires stable codes and safe messages, but does not specify another error shape.
- **Proposed scope:** Keep existing tooling; isolate server environment validation and report validation failures without raw values; constrain structured logs to safe metadata and support request correlation; preserve and test the existing error shape with caller-supplied public messages. Add focused tests and update directly related developer guidance. No migration, hosted access, or Supabase client implementation changes.
- **Blockers / risks:** Plan approval required. No commit or push performed.
- **Next action:** After approval, implement the scoped changes and run the configured checks.

### EXEC-008 — Implement and verify foundation tooling and shared helpers

- **Start:** 2026-12-22T10:54:54.9516105+07:00
- **End:** 2026-12-22T10:58:05.0776315+07:00
- **Phase / task:** Phase 0 — Foundation / Add lint, typecheck, test runner, env validation, logging, error envelope
- **Objective:** Implement and verify the plan approved after EXEC-007 without changing API or database contracts.
- **Status:** COMPLETED
- **Initial Git branch / commit:** `phase-0-foundation` / `5eb8b4cd4002e443aa153279e5e6424d4caa87b2`
- **Changed files:** `package.json`, `package-lock.json`, `src/lib/env.ts`, `src/lib/env.server.ts`, `src/lib/logging/logger.ts`, `src/lib/http/error-envelope.ts`, `src/tests/env.test.ts`, `src/tests/logger.test.ts`, `src/tests/error-envelope.test.ts`, `docs/01-architecture/LOCAL_DEVELOPMENT.md`, `docs/03-implementation/PROGRESS.md`.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test / Full Test (first attempt) | `npm run test:run` | `2026-12-22T10:55:41.6676809+07:00` | `2026-12-22T10:55:50.7736902+07:00` | FAIL | Vitest could not resolve the `server-only` marker. Installed the marker used by Next.js with `npm install --save-exact server-only@0.0.1 --no-audit --no-fund`. |
| Integration (Next.js boundary probe, first attempt) | `npm run build` | `2026-12-22T10:56:11.2495097+07:00` | `2026-12-22T10:56:15.0825944+07:00` | FAIL | Formatting hook stopped the temporary probe before compilation; formatted the probe and retried. |
| Integration (Next.js boundary probe, retry) | `npm run build` | `2026-12-22T10:56:23.8772056+07:00` | `2026-12-22T10:56:30.3760467+07:00` | PASS | Expected build exit 1: Next.js explicitly rejected the temporary Client Component importing `env.server.ts`. Removed the probe before the normal build. |
| Unit Test | `npm run test:run` | `2026-12-22T10:56:37.5758935+07:00` | `2026-12-22T10:56:44.2605371+07:00` | PASS | Seven tests in four files. |
| Full Test | `npm run test:run` | `2026-12-22T10:56:37.5758935+07:00` | `2026-12-22T10:56:44.2605371+07:00` | PASS | Same invocation covered the entire configured suite. |
| Lint | `npm run lint` | `2026-12-22T10:56:44.2631849+07:00` | `2026-12-22T10:56:51.4798951+07:00` | PASS | ESLint. |
| Build | `npm run build` | `2026-12-22T10:56:51.4798951+07:00` | `2026-12-22T10:57:02.1692171+07:00` | PASS | Includes the prebuild formatting check. |
| Typecheck | `npm run typecheck` | `2026-12-22T10:57:02.1692171+07:00` | `2026-12-22T10:57:05.5273071+07:00` | PASS | `tsc --noEmit`. |
| Migration verification | N/A | — | — | NOT APPLICABLE | No schema, seed, or migration changes. |

- **Result:** Kept existing npm tooling, enforced a server-only boundary for private configuration, and verified that invalid configuration reports variable names without values. Structured logs carry an event, severity, and optional request ID without copying arbitrary context. The error response shape did not change.
- **Blockers / risks:** None for implementation. Vitest still emits the pre-existing Vite path-plugin advisory; all checks passed on retry. No hosted environment was accessed.
- **Git:** Implementation commit `205d144 feat: harden foundation environment validation and logging` confirmed after approval. Tracker entry approved for a separate docs-only commit. No push. Existing `AGENTS.md` and `docs/TEMPLATE_PROMPT.md` edits are outside scope.
- **Next action:** Separately review the remaining Phase 0 Supabase client task after approval. No later phase was started.

### EXEC-009 — Re-verify EXEC-008 with retained evidence

- **Start:** 2026-12-22T10:59:06.086+07:00
- **End:** 2026-12-22T11:00:27.109+07:00
- **Phase / task:** Phase 0 — Foundation / Add lint, typecheck, test runner, env validation, logging, error envelope (re-verification)
- **Objective:** Re-run EXEC-008 quality checks and the server-only boundary probe, retaining full command output. No new feature scope.
- **Status:** COMPLETED
- **Initial Git branch / commit:** `phase-0-foundation` / `c38c6e8` (ahead of origin by 2: `205d144`, `c38c6e8`; not pushed)
- **Changed files:** `docs/03-implementation/PROGRESS.md` (this entry only)
- **Evidence:** Full command output retained in the agent session folder (`files/exec009/*.log`), outside the repository.

#### Verified facts

- `205d144` contains only the 10 files listed in EXEC-008 (implementation, three test files, `package.json`/`package-lock.json` adding exact `server-only@0.0.1`, `LOCAL_DEVELOPMENT.md`). `c38c6e8` contains only `PROGRESS.md`.
- `src/lib/env.server.ts` starts with `import "server-only"` and is the only module containing `SUPABASE_SERVICE_ROLE_KEY` / `getServerEnv`; outside tests nothing imports it yet. `src/lib/env.ts` exposes only public variables.
- Env validation errors list variable names only (`Invalid public|server environment: <names>`); logger emits `JSON.stringify({ level, event, requestId })` only; error envelope shape `{ error: { code, message, requestId? } }` unchanged.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test | `npm run test:run` | `2026-12-22T10:59:15.880+07:00` | `2026-12-22T10:59:23.856+07:00` | PASS | 4 files, 7 tests passed. |
| Unit Test (per-test listing) | `npx --no-install vitest run --reporter=verbose` | `2026-12-22T11:00:08.715+07:00` | `2026-12-22T11:00:14.246+07:00` | PASS | 7/7: logger (1), error envelope (1), env validation (4), Home page (1). |
| Full Test | `npm run test:run` | `2026-12-22T10:59:15.880+07:00` | `2026-12-22T10:59:23.856+07:00` | PASS | Same invocation is the full configured suite. |
| Lint | `npm run lint` | `2026-12-22T10:59:23.866+07:00` | `2026-12-22T10:59:33.700+07:00` | PASS | `eslint`, exit 0, no findings. |
| Typecheck | `npm run typecheck` | `2026-12-22T10:59:33.700+07:00` | `2026-12-22T10:59:43.476+07:00` | PASS | `tsc --noEmit`, exit 0. |
| Build | `npm run build` | `2026-12-22T10:59:43.476+07:00` | `2026-12-22T10:59:59.272+07:00` | PASS | Prebuild `format:check` passed; compiled; `/`, `/_not-found` prerendered. |
| Integration (server-only boundary probe) | Temporary `src/app/exec009-probe/page.tsx` (`"use client"` importing `@/lib/env.server`); `npx --no-install next build` | `2026-12-22T11:00:14.276+07:00` | `2026-12-22T11:00:19.925+07:00` | PASS (expected build failure) | Exit 1 with `You're importing a module that depends on "server-only" into a React Client Component module` at `src/lib/env.server.ts:1`. Probe deleted afterwards; not in the worktree. |
| Migration verification | N/A | — | — | NOT APPLICABLE | No schema, seed, or migration changes. |

- **Result:** EXEC-008 claims confirmed with retained evidence; EXEC-008 checklist items remain valid.
- **Blockers / risks:** None. With user approval, this entry was committed as `8dcd8f9 docs: record EXEC-009 tooling re-verification` and `phase-0-foundation` (including `205d144`, `c38c6e8`) was pushed to `origin`. This post-push note is the only uncommitted tracker change.
- **Next action:** With approval, review the remaining Phase 0 Supabase browser/server client task.

### EXEC-010 — Supabase Auth login/logout/reset

- **Start:** 2026-12-22T11:06:23.002+07:00
- **End:** 2026-12-22T11:22:57.292+07:00
- **Phase / task:** Phase 1 — Auth, roles, and shell / Supabase Auth login/logout/reset
- **Objective:** Pre-implementation review and plan for email/password login, current-device logout, and Supabase email password reset. Implementation only after approval.
- **Status:** COMPLETED (plan approved 2026-12-22T11:08:21.755+07:00; implementation verified; user approved local commits without push)
- **Commits:** `2a8c1bf feat: implement Supabase Auth login, logout, and password reset` (local, `phase-1-auth`, not pushed); this tracker update is committed separately as `docs: record EXEC-010 auth implementation progress`.
- **Approved decisions:** Post-login placeholder protected page (role landing deferred to roles task); PKCE code-exchange reset link (same-browser limitation documented); local `sessions.timebox` = `168h`; formally verify the Phase 0 Supabase clients item in this execution. Working branch `phase-1-auth` created from `487c1da`.
- **Initial Git branch / commit:** `master` / `487c1da` (merge of PR #1 `phase-0-foundation`); in sync with `origin/master`.
- **Initial worktree:** `docs/TEMPLATE_PROMPT.md` modified by the user; preserve and do not commit.
- **Relevant checklist:** Phase 1 item "Supabase Auth login/logout/reset". Note: Phase 0 item "Create server/client Supabase clients; protect service role key" has no checklist entry or formal verification yet.

#### Implementation summary

- Email/password login (`login` server action) with Zod validation, one generic credential error ("Email atau password salah."), a separate 429 rate-limit message, and a safe same-origin `next` redirect (`safeNextPath`). Failures log the fixed event `auth_login_failed` without email or password.
- Current-device logout (`signOut({ scope: "local" })`).
- Password reset: a non-disclosing request (`resetPasswordForEmail`, same response whether or not the email exists), a PKCE callback (`/auth/callback` → `exchangeCodeForSession`), and new-password entry (policy min 8 / max 72 with letters and digits, confirmation match, `same_password` handling).
- `src/proxy.ts` refreshes the session with `getClaims()` and optimistically redirects signed-out users from `/account` to `/login?next=...`. Pages re-verify with `auth.getUser()` (`src/lib/auth/session.ts`).
- Temporary protected `/account` page (approved placeholder until role-based landing).
- `supabase/config.jsonc`: callback redirect allow-list for `127.0.0.1`/`localhost:3000`, plus `sessions.timebox = "168h"`.
- **Database / migrations:** None.
- **Fixes found during the browser smoke test (before the final checks):**
  1. `/account` raised Next's `Date.now()` prerender error (supabase-js reads the clock after `cookies()` resolves under Partial Prefetching). Fixed with `await io()` in `getAuthenticatedUser`.
  2. The callback redirect, built from `request.url`, normalized `127.0.0.1` to `localhost`, so the browser lost the new session cookie and saw "invalid link". It now uses a relative `Location`.
  3. Fixed form `id`s collided because Next keeps visited routes mounted (the label resolved to "Password Password baru"). `FormField` now uses `useId()`.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test | `npm run test:run` | `2026-12-22T11:19:34.327+07:00` | `2026-12-22T11:19:42.256+07:00` | PASS | 7 files, 48 tests (3 new auth files: validation/redirect, server actions, proxy and callback). |
| Integration Test | `node <session>/files/exec010/auth-integration.mjs` against local Docker Supabase (`npx --no-install supabase start`) | `2026-12-22T11:14:30.323+07:00` | `2026-12-22T11:14:35.613+07:00` | PASS | 9/9: signup disabled, weak password rejected, identical `invalid_credentials` for wrong password and unknown email, valid sign-in, local sign-out, reset email delivered to Mailpit with the allow-listed callback `redirect_to`. Temporary user deleted. Scratch script kept outside the repository; it covers Supabase Auth behavior and config, not app code changed afterwards. |
| Browser smoke (manual E2E) | `next dev` via `<session>/files/exec010/dev-launcher.mjs` (public local env injected in-process; no `.env` file) + Playwright | `2026-12-22T11:15:22+07:00` | `2026-12-22T11:18:37+07:00` | PASS after fixes | Signed-out `/account` redirect, wrong password, login, reload, logout, reset request, PKCE link → reset form, `same_password`, new password → `/account`, login with new password, and an invalid code → invalid-link notice. The 3 fixes above were found here; reset and login were re-run after the fixes. Temporary user deleted. |
| Full Test | `npm run test:run` | `2026-12-22T11:19:34.327+07:00` | `2026-12-22T11:19:42.256+07:00` | PASS | Same invocation runs the full configured suite. |
| Lint | `npm run lint` | `2026-12-22T11:19:42.271+07:00` | `2026-12-22T11:19:57.541+07:00` | PASS | Exit 0. |
| Typecheck | `npm run typecheck` | `2026-12-22T11:19:57.546+07:00` | `2026-12-22T11:20:01.122+07:00` | PASS | Exit 0. Earlier, stale `.next` route types referencing the deleted EXEC-009 probe were regenerated with `npx --no-install next typegen`. |
| Build (attempt 1) | `npm run build` | `2026-12-22T11:20:01.130+07:00` | `2026-12-22T11:20:02.881+07:00` | FAIL | Prebuild `format:check` flagged 20 unchanged files: the agent's `git checkout` restore re-created them with CRLF (`core.autocrlf=true`). Fixed with `npm run format`; the blob hashes equal HEAD (no content change). |
| Build (retry) | `npm run build` | `2026-12-22T11:20:38.505+07:00` | `2026-12-22T11:20:53.631+07:00` | PASS | `/account`, `/login`, `/forgot-password`, `/reset-password` partially prerendered; `/auth/callback` dynamic; proxy registered. |
| Migration verification | N/A | — | — | NOT APPLICABLE | No schema, seed, or migration changes. |

- **Evidence:** Logs in the agent session folder `files/exec010/` (`test.log`, `lint.log`, `typecheck.log`, `build-attempt1-fail.log`, `build.log`, `integration.log`, `checks-summary.txt`), outside the repository.
- **Security review:** No service-role key in client or app code (auth uses the anon key and user cookies only); no `.env*` file read or created; redirect targets restricted to same-origin paths; reset response non-disclosing; logs exclude email and password; proxy redirects use `Cache-Control: private, no-store`; local Supabase stopped afterwards (`supabase stop`, data kept).
- **Changed files:** `src/app/(auth)/{actions.ts,layout.tsx,form-field.tsx}`, `src/app/(auth)/login/{page,login-form}.tsx`, `src/app/(auth)/forgot-password/{page,forgot-password-form}.tsx`, `src/app/(auth)/reset-password/{page,reset-password-form}.tsx`, `src/app/auth/callback/route.ts`, `src/app/account/page.tsx`, `src/lib/auth/{schemas,redirect,action-state,session,proxy-session}.ts`, `src/proxy.ts`, `src/components/ui/{input,label}.tsx`, `src/tests/auth-{validation,actions,proxy-callback}.test.ts`, `supabase/config.jsonc`, `docs/01-architecture/LOCAL_DEVELOPMENT.md`, `docs/03-implementation/PROGRESS.md`.
- **Not included:** `docs/TEMPLATE_PROMPT.md` (user change). `AGENTS.md` gained a `nextjs-agent-upgrade` block auto-written by `next dev`; per the user's decision it is left uncommitted.
- **Known limitations:** The PKCE reset link only works in the requesting browser (approved). Hosted session time-boxing must be configured in the Supabase dashboard. Login/logout audit events are Phase 7. Role-based landing replaces `/account` in a later Phase 1 task.
- **Result:** Implementation and verification complete; committed locally as `2a8c1bf` (not pushed).
- **Next action:** With approval, push `phase-1-auth` and/or plan the Phase 1 task "Staff profile and roles ADMIN/STAFF".

### EXEC-011 — Correct login rate-limit disclosure (follow-up to EXEC-010)

- **Start:** 2026-12-22T11:24:28.232+07:00
- **End:** 2026-12-22T11:25:13.278+07:00
- **Phase / task:** Phase 1 — Auth, roles, and shell / Supabase Auth login/logout/reset (correction)
- **Objective:** EXEC-010 returned a separate login message for Supabase 429 responses, contrary to the approved plan ("any login failure shows the same message: Email atau password salah"). Return the generic message for every sign-in failure; keep the rate-limit reason in a server-side log event only.
- **Status:** COMPLETED (fix verified; committed as `a5b4211`)
- **Initial Git branch / commit:** `phase-1-auth` / `ec75ba1` (local, not pushed)
- **Changed files:** `src/app/(auth)/actions.ts`, `src/tests/auth-actions.test.ts`, `docs/03-implementation/PROGRESS.md`
- **Change:** `login` now returns `"Email atau password salah."` for every Supabase sign-in error, including HTTP 429. It logs `auth_login_rate_limited` for 429 and `auth_login_failed` otherwise, with no email or password. The test "reports rate limiting separately" was replaced by one that asserts the generic message and the server-side-only event for 429. Input-format validation errors (empty or malformed fields) are unchanged; they disclose nothing about accounts. The reset-password rate-limit message (`updatePassword`) is outside this correction and unchanged. No database, config, or API contract changes.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test (focused) | `npx --no-install vitest run src/tests/auth-actions.test.ts --reporter=verbose` | `2026-12-22T11:24:43.146+07:00` | `2026-12-22T11:24:47.034+07:00` | PASS | 12/12, including the new 429 generic-message test. |
| Integration Test | N/A | — | — | NOT RUN | Change is confined to the server action's response mapping, covered by the mocked unit test; local Supabase rate-limit triggering was not re-run. EXEC-010 integration and browser evidence still applies to the unchanged flows. |
| Full Test | `npm run test:run` | `2026-12-22T11:24:47.034+07:00` | `2026-12-22T11:24:50.742+07:00` | PASS | 7 files, 48 tests. |
| Lint | `npm run lint` | `2026-12-22T11:24:50.742+07:00` | `2026-12-22T11:24:56.264+07:00` | PASS | Exit 0. |
| Typecheck | `npm run typecheck` | `2026-12-22T11:24:56.265+07:00` | `2026-12-22T11:24:59.739+07:00` | PASS | Exit 0. |
| Build | `npm run build` | `2026-12-22T11:24:59.739+07:00` | `2026-12-22T11:25:07.742+07:00` | PASS | Prebuild `format:check` passed; compiled. |
| Migration verification | N/A | — | — | NOT APPLICABLE | No schema changes. |

- **Evidence:** Logs in the agent session folder `files/exec011/`, outside the repository.
- **Result:** Login now matches the approved non-disclosure rule. The Phase 1 auth checklist item is complete again.
- **Blockers / risks:** None. With user approval, committed locally as `a5b4211 fix: use generic login error for rate-limited attempts` (not pushed); this hash note is the only uncommitted tracker change. `AGENTS.md` and `docs/TEMPLATE_PROMPT.md` stay uncommitted; other files show line-ending-only differences (no content change).
- **Next action:** With approval, push `phase-1-auth` and plan "Staff profile and roles ADMIN/STAFF".

### EXEC-012 — Staff profile and roles ADMIN/STAFF

- **Start:** 2026-12-22T11:27:45.487+07:00
- **End:** 2026-12-22T11:34:12.366+07:00
- **Phase / task:** Phase 1 — Auth, roles, and shell / Staff profile and roles ADMIN/STAFF
- **Objective:** Pre-implementation review and plan for the `staff_profiles` data model, the `ADMIN`/`STAFF` role type, and active-profile enforcement on protected pages. Implementation only after approval.
- **Status:** COMPLETED (implemented and verified; committed with user approval as `a31988e feat: add staff profiles with ADMIN/STAFF roles`, local, not pushed). On user request, this hash note was committed together with the user's `AGENTS.md` (Next.js agent-upgrade block) and `docs/TEMPLATE_PROMPT.md` changes in a follow-up docs commit.
- **Plan approval:** 2026-12-22T11:29:14.425+07:00. The user approved the plan with two choices: a signed-in user with a missing or inactive profile sees an "Akses ditolak" page with a Logout button, and `GET /api/v1/staff/profile` is deferred to the Staff layout / profile page task.
- **Initial Git branch / commit:** `phase-1-auth` / `a5b4211` (local, not pushed)
- **Initial worktree:** `AGENTS.md` and `docs/TEMPLATE_PROMPT.md` modified by the user (preserve, do not commit); `docs/03-implementation/PROGRESS.md` holds the uncommitted EXEC-011 hash note; ~20 other files differ only in line endings.
- **Relevant checklist:** Phase 1 item "Staff profile and roles ADMIN/STAFF".
- **Changed files:**
  - New: `supabase/migrations/20261222042957_staff_profiles.sql`. Adds the `staff_role` enum (`ADMIN`, `STAFF`) and `public.staff_profiles`:
    - `auth_user_id` is unique, with `on delete restrict` to `auth.users`.
    - `name` must be trimmed and non-empty; `email` must be lowercase, trimmed, and unique.
    - `is_active` defaults to true; `updated_at` is maintained by a trigger.
    - RLS is enabled. `anon` has no access; `authenticated` has SELECT on its own row only, and no write grants.
  - New: `supabase/tests/staff_profiles.test.sql` (20 pgTAP assertions).
  - New: `src/lib/supabase/database.types.ts`, generated with `supabase gen types typescript --local`.
  - New: `src/lib/auth/profile.ts` (server-only).
    - `StaffRole` type.
    - `getStaffAccess()`: reads the profile on every request; missing or inactive returns `denied`; a lookup error fails closed.
    - `requireStaffAccess()`.
  - New: `src/components/auth/access-denied.tsx` (the "Akses ditolak" page with a Logout button).
  - New: `src/tests/staff-profile.test.ts` (7 tests).
  - Modified: `src/lib/supabase/{server,browser}.ts` (typed with `Database`).
  - Modified: `src/app/account/page.tsx` (shows name, email, role; enforces an active profile).
  - Modified: `docs/01-architecture/LOCAL_DEVELOPMENT.md` (pgTAP and type generation commands; first-Admin SQL example; denied behavior).
  - Modified: this file.
- **Database:** The migration was applied to the LOCAL stack only with `npx --no-install supabase migration up --local` (2026-12-22T11:30:38.570+07:00 → 11:30:41.181+07:00, exit 0). No reset and no hosted project access. `migration list` shows local = remote = `20261222042957`. The local stack was stopped afterwards with `supabase stop` (data volume kept).

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Integration (DB / RLS) | `npx --no-install supabase test db` | 2026-12-22T11:30:44.704+07:00 | 2026-12-22T11:30:48.305+07:00 | PASS | 20/20 pgTAP assertions on the local stack. |
| Unit | `npx --no-install vitest run src/tests/staff-profile.test.ts --reporter=verbose` | 2026-12-22T11:32:23.167+07:00 | 2026-12-22T11:32:27.277+07:00 | PASS | 7/7. |
| Full test | `npm run test:run` | 2026-12-22T11:32:27.284+07:00 | 2026-12-22T11:32:32.040+07:00 | PASS | 8 files, 55/55. |
| Lint | `npm run lint` | 2026-12-22T11:32:32.040+07:00 | 2026-12-22T11:32:38.065+07:00 | PASS | — |
| Typecheck | `npm run typecheck` | 2026-12-22T11:32:38.065+07:00 | 2026-12-22T11:32:41.818+07:00 | PASS | — |
| Build | `npm run build` | 2026-12-22T11:32:41.818+07:00 | 2026-12-22T11:32:43.450+07:00 | FAIL | `prebuild` `format:check` flagged 3 new files (`access-denied.tsx`, `profile.ts`, `staff-profile.test.ts`). Fixed with `npx --no-install prettier --write` (formatting only). |
| Unit (re-run) | `npx --no-install vitest run src/tests/staff-profile.test.ts --reporter=verbose` | 2026-12-22T11:32:55.909+07:00 | 2026-12-22T11:32:59.671+07:00 | PASS | 7/7. |
| Full test (re-run) | `npm run test:run` | 2026-12-22T11:32:59.672+07:00 | 2026-12-22T11:33:04.015+07:00 | PASS | 55/55. |
| Lint (re-run) | `npm run lint` | 2026-12-22T11:33:04.015+07:00 | 2026-12-22T11:33:12.277+07:00 | PASS | — |
| Typecheck (re-run) | `npm run typecheck` | 2026-12-22T11:33:12.278+07:00 | 2026-12-22T11:33:15.649+07:00 | PASS | — |
| Build (re-run) | `npm run build` | 2026-12-22T11:33:15.649+07:00 | 2026-12-22T11:33:25.277+07:00 | PASS | Includes `format:check`. `/account` is a partial prerender. |
| Integration (DB / RLS, final) | `npx --no-install supabase test db` | 2026-12-22T11:33:33.863+07:00 | 2026-12-22T11:33:37.349+07:00 | PASS | 20/20. |
| Migration status | `npx --no-install supabase migration list` | 2026-12-22T11:33:37.390+07:00 | 2026-12-22T11:33:39.808+07:00 | PASS | Local migration applied. |
| Manual browser smoke | — | — | — | NOT RUN | Needs a confirmed local Auth user with a password. Covered instead by the pgTAP RLS tests and the unit tests for the access logic. |

- **Result:** The `staff_profiles` table and the ADMIN/STAFF roles exist, with RLS restricting browser sessions to reading their own row. Protected pages re-check the profile on every request, so an inactive or missing profile gets "Akses ditolak" immediately.
- **Blockers / risks:** None. Auth users without a profile are denied until an Admin provisions one (intended). The profile email is a copy of the Auth email and is not synchronized (email changes are not supported in V1). Staff management, self-demotion and last-Admin rules, and audit logging stay in Phase 7.
- **Next action:** With approval, push `phase-1-auth`. Then, with approval, plan "Server-side authorization and RLS baseline".

### EXEC-013 — Server-side authorization and RLS baseline

- **Start:** 2026-12-22T11:38:58.855+07:00
- **End:** 2026-12-22T11:43:20.433+07:00
- **Phase / task:** Phase 1 — Auth, roles, and shell / Server-side authorization and RLS baseline
- **Objective:** Pre-implementation review and plan for reusable server-side role guards (pages, Route Handlers, Server Actions) and the database RLS baseline (active-staff/admin helper functions, deny-by-default privileges, RLS coverage test). Implementation only after approval.
- **Status:** COMPLETED (implemented and verified; committed with user approval as `9047fac feat: add server-side role guards and RLS baseline`, local, not pushed; this hash note is uncommitted)
- **Plan approval:** 2026-12-22T11:40:14.665+07:00. The user approved the plan with three choices: wrong-role pages show a forbidden view with no data; deny-by-default privileges apply to future `public` tables and functions; API errors use the codes `UNAUTHENTICATED` (401) and `FORBIDDEN` (403).
- **Initial Git branch / commit:** `phase-1-auth` / `417a921` (local, not pushed)
- **Initial worktree:** `docs/TEMPLATE_PROMPT.md` modified by the user (preserve); ~18 files differ only in line endings.
- **Relevant checklist:** Phase 1 item "Server-side authorization and RLS baseline".
- **Changed files:**
  - New: `supabase/migrations/20261222044016_rls_baseline.sql`.
    - A `private` schema (usage granted to `authenticated` only) with the helpers `current_staff_role()`, `is_active_staff()`, and `is_active_admin()`.
    - The helpers are `SECURITY DEFINER` with an empty pinned `search_path`, read only the caller's active profile, and are executable by `authenticated` only.
    - Default privileges for `postgres` in `public` revoke all from `anon` and `authenticated` on tables, sequences, and functions. Execute on functions is revoked from `PUBLIC` globally.
  - New: `supabase/tests/rls_baseline.test.sql` (27 pgTAP assertions).
  - New: `src/lib/auth/authorization.ts` (server-only).
    - `ANY_STAFF_ROLE` and `ADMIN_ONLY`.
    - `requireRole()` for pages: returns `authorized`, `denied`, or `forbidden`; redirects to login when signed out.
    - `authorizeStaff()` for Route Handlers and Server Actions: returns 401 `UNAUTHENTICATED` or 403 `FORBIDDEN`.
    - `authorizationErrorResponse()` builds a no-store JSON error envelope.
  - New: `src/components/auth/forbidden.tsx` (wrong-role view).
  - New: `src/tests/authorization.test.ts` (10 tests).
  - Modified: `docs/01-architecture/SECURITY.md` (guards, helpers, deny-by-default rule).
  - Modified: `docs/01-architecture/LOCAL_DEVELOPMENT.md` (migration rule for grants and policies).
  - Modified: this file.
- **Database:** The migration was applied to the LOCAL stack only with `npx --no-install supabase migration up` (2026-12-22T11:40:52.874+07:00 → 11:40:55.254+07:00, exit 0). Checked before applying: the default privileges of `postgres` in `public` granted all to `anon` and `authenticated`. After applying, only `postgres` and `service_role` remain. No reset and no hosted access. The stack was stopped afterwards (data volume kept). Default privileges owned by `supabase_admin` are unchanged, because migrations run as `postgres`.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Integration (DB / RLS, development run) | `npx --no-install supabase test db` | 2026-12-22T11:41:24.362+07:00 | 2026-12-22T11:41:27.875+07:00 | PASS | 2 files, 47/47 (27 baseline + 20 staff_profiles). |
| Integration (DB / RLS) | `npx --no-install supabase test db` | 2026-12-22T11:42:32.524+07:00 | 2026-12-22T11:42:36.198+07:00 | PASS | 47/47. |
| Unit | `npx --no-install vitest run src/tests/authorization.test.ts src/tests/staff-profile.test.ts --reporter=verbose` | 2026-12-22T11:42:36.205+07:00 | 2026-12-22T11:42:40.497+07:00 | PASS | 2 files, 17/17. |
| Full test | `npm run test:run` | 2026-12-22T11:42:40.497+07:00 | 2026-12-22T11:42:45.016+07:00 | PASS | 9 files, 65/65. |
| Lint | `npm run lint` | 2026-12-22T11:42:45.017+07:00 | 2026-12-22T11:42:51.213+07:00 | PASS | — |
| Typecheck | `npm run typecheck` | 2026-12-22T11:42:51.214+07:00 | 2026-12-22T11:42:55.138+07:00 | PASS | — |
| Build | `npm run build` | 2026-12-22T11:42:55.138+07:00 | 2026-12-22T11:43:04.198+07:00 | PASS | Includes `format:check`. |
| Migration status | `npx --no-install supabase migration list` | 2026-12-22T11:43:04.198+07:00 | 2026-12-22T11:43:06.525+07:00 | PASS | Both local migrations are applied. |
| Manual browser smoke | — | — | — | NOT APPLICABLE | No route uses the guards yet; they will be wired into the Admin/Staff layouts task. |

- **Result:**
  - Reusable server-side role guards exist for pages, Route Handlers, and Server Actions. Every call re-checks the active profile in the database.
  - The database has hardened helper functions that later RLS policies can use, plus deny-by-default privileges for new `public` objects.
  - An RLS coverage test fails whenever a `public` table lacks RLS.
- **Blockers / risks:**
  - None blocking.
  - Future migrations must grant access explicitly; the coverage test and feature tests will catch any that are missing.
  - The guards are not yet used by any route. That wiring happens in the layouts task.
  - Hosted projects get the same defaults when this migration is deployed.
- **Next action:** With approval, push `phase-1-auth`. Then, with approval, plan "Admin/Staff layouts and navigation".

### EXEC-014 — Align API guard name with the approved plan (follow-up to EXEC-013)

- **Start:** 2026-12-22T11:45:06.365+07:00
- **End:** 2026-12-22T11:46:37.804+07:00
- **Phase / task:** Phase 1 — Auth, roles, and shell / Server-side authorization and RLS baseline (correction)
- **Objective:** The EXEC-013 approved plan specified `authorizeStaffRequest(roles)` for Route Handlers and Server Actions, but `9047fac` exported it as `authorizeStaff`. Rename the export (same signature and behavior) and update the tests and `SECURITY.md` to match the approved contract.
- **Status:** COMPLETED (re-verified; committed with user approval as `331a88c fix: rename API guard to authorizeStaffRequest per approved plan`, local, not pushed; this hash note is uncommitted)
- **Initial Git branch / commit:** `phase-1-auth` / `9047fac` (local, not pushed)
- **Initial worktree:** `docs/TEMPLATE_PROMPT.md` modified by the user (preserve); `PROGRESS.md` holds the uncommitted EXEC-013 hash note; ~18 files differ only in line endings.
- **Relevant checklist:** Phase 1 item "Server-side authorization and RLS baseline" (reopened as `[~]`, closed again after re-verification).
- **Changed files:** `src/lib/auth/authorization.ts` (export renamed to `authorizeStaffRequest(allowedRoles)`; behavior unchanged), `src/tests/authorization.test.ts` (uses the new name), `docs/01-architecture/SECURITY.md` §2 (guard name), this file. No database change; local stack started for the DB tests and stopped afterwards (data kept).

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit | `npx --no-install vitest run src/tests/authorization.test.ts src/tests/staff-profile.test.ts --reporter=verbose` | 2026-12-22T11:45:52.926+07:00 | 2026-12-22T11:45:56.869+07:00 | PASS | 17/17. |
| Integration (DB / RLS) | `npx --no-install supabase test db` | 2026-12-22T11:45:56.869+07:00 | 2026-12-22T11:46:00.726+07:00 | PASS | 2 files, 47/47 pgTAP assertions on the local stack. |
| Full test | `npm run test:run` | 2026-12-22T11:46:00.726+07:00 | 2026-12-22T11:46:04.944+07:00 | PASS | 65/65. |
| Lint | `npm run lint` | 2026-12-22T11:46:04.944+07:00 | 2026-12-22T11:46:10.743+07:00 | PASS | — |
| Typecheck | `npm run typecheck` | 2026-12-22T11:46:10.743+07:00 | 2026-12-22T11:46:13.965+07:00 | PASS | — |
| Build | `npm run build` | 2026-12-22T11:46:13.965+07:00 | 2026-12-22T11:46:22.645+07:00 | PASS | Includes `format:check`. |
| Migration status | `npx --no-install supabase migration list` | 2026-12-22T11:46:22.646+07:00 | 2026-12-22T11:46:25.034+07:00 | PASS | Both migrations applied locally; no new migration. |

- **Result:** The Route Handler / Server Action guard is now exported as `authorizeStaffRequest(roles)`, matching the approved EXEC-013 plan. No references to `authorizeStaff` remain in `src/` or the architecture docs.
- **Blockers / risks:** None. No caller existed outside the tests, so the rename breaks nothing.
- **Next action:** With approval, push `phase-1-auth`. Then, with approval, plan "Admin/Staff layouts and navigation".

### EXEC-015 — Admin/Staff layouts and navigation

- **Start:** 2026-12-22T11:50:31.188+07:00
- **End:** Pending
- **Phase / task:** Phase 1 — Auth, roles, and shell / Admin/Staff layouts and navigation
- **Objective:** Pre-implementation review and plan for role-specific Admin and Staff shells (navigation per `USER_FLOWS.md` §2–3 and `DESIGN.md` §4–5), role-based landing after login, and page-level role guards. Implementation only after approval.
- **Status:** IN_PROGRESS (implementation)
- **Approved decisions (user, via plan form):**
  - Page URLs use English slugs: `/admin`, `/admin/orders`, `/admin/transactions`, `/admin/tables`, `/admin/menus`, `/admin/menu-templates`, `/admin/vouchers`, `/admin/operating-hours`, `/admin/staff`, `/admin/audit-logs`; `/staff`, `/staff/history`, `/staff/profile`.
  - Navigation items for modules not built yet appear disabled with a "Segera" label.
  - `/staff/*` is open to both ADMIN and STAFF; `/admin/*` is ADMIN only.
  - The Staff profile page and `GET /api/v1/staff/profile` are included in this task.
- **Initial Git branch / commit:** `phase-1-auth` / `331a88c` (local, not pushed)
- **Initial worktree:** `docs/TEMPLATE_PROMPT.md` modified by the user (preserve); `PROGRESS.md` holds the uncommitted EXEC-014 hash note. The earlier line-ending-only differences no longer appear.
- **Relevant checklist:** Phase 1 item "Admin/Staff layouts and navigation".

#### Implementation

- **Admin shell** (`src/app/admin/layout.tsx`, `src/components/shell/role-shells.tsx`, `admin-nav.tsx`):
  - Desktop sidebar with the USER_FLOWS §2 groups: Ringkasan, Penjualan, Data Master, Promosi, Pengaturan.
  - On small screens, the sidebar becomes a toggle menu.
  - Header shows the page title, the user's name and role, and "Keluar".
  - Navigation appears only for an active ADMIN.
- **Staff shell** (`src/app/staff/layout.tsx`, `staff-nav.tsx`):
  - Queue-first header with the Antrean Pesanan, Riwayat Pesanan and Profil Akun tabs, using 44px touch targets.
  - Navigation appears for an active ADMIN or STAFF.
- **Page guards:** `RoleGate` (`src/components/auth/role-gate.tsx`) wraps every page.
  - Signed-out users are redirected to `/login?next=...`.
  - A missing or inactive profile sees "Akses ditolak".
  - A wrong role sees the forbidden view, with no page data.
  - Layouts never replace the page-level check.
- **Placeholder pages:** `/admin` (Dashboard) and `/staff` (Antrean Pesanan). The real KPIs and queue come in Phases 7 and 6.
- **Disabled navigation:** unbuilt modules appear disabled with a "Segera" label.
- **Staff profile** (`/staff/profile`):
  - Shows name, email and role; these can't be edited here.
  - "Kirim tautan reset password" uses the Server Action `sendOwnPasswordReset`. It authorizes the user and sends the link to the session's verified Auth email; the address is never taken from client input.
- **`GET /api/v1/staff/profile`:**
  - Returns `{status, message, data: {id, name, email, role}}` with `Cache-Control: private, no-store`.
  - Returns 401 without a session and 403 for an inactive profile or wrong role.
- **`/account`:** now a role router (`src/components/auth/role-router.tsx`) that sends ADMIN to `/admin` and STAFF to `/staff`. Login and reset-password still redirect to `/account`.
- **Proxy:** also protects `/admin/*` and `/staff/*`.
- **Profile lookup:** `getStaffAccess` is wrapped in React `cache`, so a layout and its page share one profile lookup per request. Every new request still re-reads the profile.
- **Refactor:** the password-reset redirect URL moved into `src/lib/auth/password-reset.ts`, shared with the forgot-password action. Behavior is unchanged.
- **Navigation config:** `src/lib/navigation/staff-navigation.ts` holds `ROLE_HOME_PATHS`, `ROLE_LABELS`, `ADMIN_NAV`, `STAFF_NAV` and the segment-safe active-item matching.
- **Database:** no changes, no migrations.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test | `npx --no-install vitest run src/tests/staff-shell.test.tsx src/tests/auth-proxy-callback.test.ts src/tests/auth-actions.test.ts src/tests/authorization.test.ts src/tests/staff-profile.test.ts` | 2026-12-22T11:58:41.669+07:00 | 2026-12-22T11:58:46.424+07:00 | PASS | 5 files, 64 tests (new `staff-shell.test.tsx`: 21; proxy test +5 cases). |
| Integration Test | `node <session>/files/exec015/runtime-smoke.mjs` against local Supabase + `next dev` (local env injected by `dev-launcher.mjs`) | 2026-12-22T12:01:15.442+07:00 | 2026-12-22T12:01:23.305+07:00 | PASS | 15/15. Covers: signed-out redirect and 401; `/account` role routing; Admin shell; disabled items; Staff forbidden on `/admin` with no Admin navigation; Admin allowed on `/staff`; profile page and API; a deactivated Staff gets 403 and "Akses ditolak". Disposable local users removed. An earlier attempt against `next start` returned 500 because `NEXT_PUBLIC_*` values are build-time inlined and the build ran without local env (environment issue, not code). |
| Full Test (Vitest) | `npm run test:run` | 2026-12-22T11:58:46.429+07:00 | 2026-12-22T11:58:51.316+07:00 | PASS | 10 files, 91 tests. |
| Full Test (pgTAP) | `npx --no-install supabase test db` | 2026-12-22T12:01:35.285+07:00 | 2026-12-22T12:01:39.475+07:00 | PASS | 2 files, 47 assertions (regression only; no DB changes). |
| Lint | `npm run lint` | 2026-12-22T11:58:51.316+07:00 | 2026-12-22T11:58:57.447+07:00 | PASS | No findings. |
| Typecheck | `npm run typecheck` | 2026-12-22T11:58:57.447+07:00 | 2026-12-22T11:59:00.747+07:00 | PASS | The first ad-hoc run failed: the generated `LayoutProps` route types were stale. `npx --no-install next typegen` regenerated them, and the logged run passed. |
| Build | `npm run build` | 2026-12-22T11:59:00.748+07:00 | 2026-12-22T11:59:11.287+07:00 | PASS | Includes `format:check`. `/admin`, `/staff` and `/staff/profile` are partially prerendered; `/api/v1/staff/profile` is dynamic. |
| Migration check | `npx --no-install supabase migration list --local` | 2026-12-22T12:01:39.534+07:00 | 2026-12-22T12:01:41.892+07:00 | PASS | No new migrations. |
| E2E | — | — | — | NOT APPLICABLE | No `test:e2e` script or Playwright config in the repository yet. |

- **Supabase stack:** `supabase start` 2026-12-22T11:59:37.983+07:00 → 11:59:58.429; `supabase stop` 2026-12-22T12:01:41.894+07:00 → 12:01:50.509 (data kept).
- **Security review:**
  - No service-role key in app code.
  - The role is always re-read from `staff_profiles`, never from JWT claims.
  - The reset email is taken only from the verified session.
  - The API response omits `authUserId`.
  - Logs carry event names only, no emails.
- **Changed files:**
  - New:
    - `src/app/admin/{layout,page}.tsx`
    - `src/app/staff/{layout,page}.tsx`
    - `src/app/staff/profile/{page,password-reset-form}.tsx`
    - `src/app/staff/profile/actions.ts`
    - `src/app/api/v1/staff/profile/route.ts`
    - `src/components/auth/{role-gate,role-router}.tsx`
    - `src/components/shell/{admin-nav,staff-nav,nav-link,role-shells,shell-parts}.tsx`
    - `src/lib/auth/password-reset.ts`
    - `src/lib/navigation/staff-navigation.ts`
    - `src/tests/staff-shell.test.tsx`
  - Modified:
    - `src/app/(auth)/actions.ts`
    - `src/app/account/page.tsx`
    - `src/lib/auth/profile.ts`
    - `src/lib/auth/proxy-session.ts`
    - `src/tests/auth-actions.test.ts`
    - `src/tests/auth-proxy-callback.test.ts`
    - `docs/01-architecture/{ARCHITECTURE,SECURITY,LOCAL_DEVELOPMENT}.md`
    - this file
- **Documentation:**
  - ARCHITECTURE §3: approved page route table.
  - SECURITY §2: page-level `RoleGate` versus layout navigation; own-email reset.
  - LOCAL_DEVELOPMENT: protected prefixes, role landing, profile reset via Mailpit.
- **Known issues / remaining:**
  - Every Admin item except Dashboard, and Staff "Riwayat Pesanan", are disabled until their phases.
  - `POST /api/v1/staff/profile/password-reset` is not added; the page uses a Server Action instead. Add the endpoint if an API client needs it.
  - A fresh checkout needs `next typegen` (or `next build`/`next dev`) before `npm run typecheck`. This was already true for the root `LayoutProps<"/">`.
- **End:** 2026-12-22T12:02:03.031+07:00
- **Final status:** COMPLETED — committed `5e339ca` (`feat: add Admin/Staff layouts and role-based navigation`) on `phase-1-auth`, local, not pushed. This hash note is uncommitted.
- **Next action:** With approval, push `phase-1-auth`. Then plan "Seed first Admin securely".

### EXEC-016 — Seed first Admin securely

- **Start:** 2026-12-22T12:04:44.451+07:00
- **End:** 2026-12-22T12:09:43.732+07:00
- **Phase / task:** Phase 1 — Auth, roles, and shell / Seed first Admin securely
- **Objective:** A secure, repeatable way to create the first ADMIN profile without passwords or service-role credentials in the repository.
- **Status:** COMPLETED (implemented and verified; committed with user approval as `0efc26f feat: add one-time first Admin bootstrap function`, local, not pushed)
- **Initial Git branch / commit:** `phase-1-auth` / `5e339ca` (local, not pushed)
- **Initial worktree:** `docs/TEMPLATE_PROMPT.md` modified by the user (preserve; not part of this execution); `PROGRESS.md` holds the uncommitted EXEC-015 hash note.
- **Relevant checklist:** Phase 1 item "Seed first Admin securely".
- **Review notes:** `LOCAL_DEVELOPMENT.md` documented only a manual local process (Studio user plus SQL insert). `SECURITY.md` forbids passwords and service-role keys in migrations, seeds, or client code. `docs/legacy/08-akun-akses-staf.md` (initial password, three roles) is historical and not authoritative.
- **Approved decisions (ask_user, 2026-12-22):** Option A — database function plus documented procedure (no Node seed script). Guard: fail if **any** ADMIN profile exists, active or inactive.

#### Implementation

- New migration `supabase/migrations/20261222050624_bootstrap_first_admin.sql` adds `private.bootstrap_first_admin(p_email text, p_name text) returns uuid`:
  - SECURITY DEFINER with `search_path = ''`. EXECUTE revoked from `public`, `anon`, and `authenticated`; granted to `service_role` (plus `usage` on schema `private`). The owner `postgres` (SQL editor) can also run it.
  - Validates a non-blank email and name, normalizes the email with `lower(btrim(...))`, and trims the name.
  - Takes a transaction-scoped advisory lock so concurrent calls cannot both create an Admin.
  - Rejects with `55000` when any ADMIN profile exists, `P0002` when no `auth.users` row matches, and `23505` when that Auth user already has a profile.
  - Inserts the ADMIN profile and returns its id. It never creates Auth users or touches passwords.
- `supabase/seed.sql` was not added; no credentials anywhere in the repository. No npm script or app code changes. Generated `database.types.ts` is unchanged (function lives in `private`; verified by regenerating and comparing hashes).
- Docs: `LOCAL_DEVELOPMENT.md` "First Admin account" now uses invite (Studio + Mailpit) then `select private.bootstrap_first_admin(...)`, replacing the raw `INSERT`. `RELEASE_RUNBOOK.md` gains a staging bootstrap step. `DATABASE.md` and `SECURITY.md` describe the function and its guard.
- Database changes: one additive migration, applied locally with `migration up` (no `db reset`, no hosted access).

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Migration apply | `npx --no-install supabase migration up` | 2026-12-22T12:07:26.181+07:00 | 2026-12-22T12:07:28.554+07:00 | PASS | Applied `20261222050624_bootstrap_first_admin.sql` to the local stack. |
| Migration check | `npx --no-install supabase migration list --local` | 2026-12-22T12:07:28.601+07:00 | 2026-12-22T12:07:30.974+07:00 | PASS | All 3 migrations present locally and applied. |
| Database tests (pgTAP) | `npx --no-install supabase test db` | 2026-12-22T12:07:30.987+07:00 | 2026-12-22T12:07:34.876+07:00 | PASS | 62 assertions in 3 files (15 new in `bootstrap_first_admin.test.sql`: existence, SECURITY DEFINER, anon/authenticated denied, service_role allowed, blank name/email, unknown email, existing profile, success with normalization, second call rejected, inactive Admin still blocks, single Admin, authenticated `42501`). |
| Integration Test (attempt 1) | `node <session>/files/exec016/bootstrap-probe.mjs` against local Supabase | 2026-12-22T12:07:56.605+07:00 | 2026-12-22T12:08:02.132+07:00 | FAIL | 7/8. Probe defect, not product: on a psql error the probe kept only stderr, dropping the stdout row of the successful first call. Fixed the probe to keep stdout too. |
| Integration Test (attempt 2) | `node <session>/files/exec016/bootstrap-probe.mjs` against local Supabase | 2026-12-22T12:08:10.053+07:00 | 2026-12-22T12:08:15.333+07:00 | PASS | 8/8: Auth invite created the user; invite email reached Mailpit; bootstrap as `postgres` created the normalized ADMIN profile; second call rejected; probe transaction rolled back; `authenticated` denied; not reachable via PostgREST RPC as anon (404); probe Auth user deleted. Afterwards 0 profiles and 0 probe users remained. |
| Unit Test / Full Test | `npm run test:run` | 2026-12-22T12:09:02.548+07:00 | 2026-12-22T12:09:08.001+07:00 | PASS | 10 files, 91 tests. No TypeScript changes in this execution; the repository has one Vitest script covering unit and component tests. |
| Lint | `npm run lint` | 2026-12-22T12:09:08.005+07:00 | 2026-12-22T12:09:14.604+07:00 | PASS | Exit 0. |
| Typecheck | `npm run typecheck` | 2026-12-22T12:09:14.605+07:00 | 2026-12-22T12:09:19.559+07:00 | PASS | Exit 0. |
| Build | `npm run build` | 2026-12-22T12:09:19.559+07:00 | 2026-12-22T12:09:28.985+07:00 | PASS | Exit 0, including the `format:check` prebuild. |
| E2E | — | — | — | NOT APPLICABLE | No `test:e2e` script is configured. |

- **Security review:** No secrets, passwords, or keys in any committed file. Function is not callable by browser roles or through the Data API; guard plus advisory lock prevent a second bootstrap or takeover; SECURITY DEFINER pins an empty `search_path` (existing pgTAP rule passes). Note: `supabase start` printed its status JSON, including the CLI's well-known local demo keys, to the terminal; these are local defaults, not project credentials, and were not written to any repository file.
- **Changed files:** `supabase/migrations/20261222050624_bootstrap_first_admin.sql` (new), `supabase/tests/bootstrap_first_admin.test.sql` (new), `docs/01-architecture/LOCAL_DEVELOPMENT.md`, `docs/01-architecture/RELEASE_RUNBOOK.md`, `docs/01-architecture/DATABASE.md`, `docs/01-architecture/SECURITY.md`, `docs/03-implementation/PROGRESS.md`.
- **Not included:** `docs/TEMPLATE_PROMPT.md` (user change).
- **Known issues / remaining:** The bootstrap function remains installed but is inert once any ADMIN exists. Staff management (invite flow, role/status changes, last-Admin and self-demotion rules, audit) is a later task. Local stack stopped with data kept.
- **Result:** First Admin can be bootstrapped once, securely, in local and hosted environments through a documented procedure.
- **Next action:** With approval, push `phase-1-auth` and close out Phase 1 (all Phase 1 tasks checked). Do not start Phase 2 without approval.

### EXEC-017 — Restaurant hours and timezone utilities

- **Start:** 2026-12-23T11:37:22.757+07:00
- **End:** 2026-12-23T11:43:06.454+07:00
- **Phase / task:** Phase 2 — Restaurant settings, tables, sessions / Restaurant hours and timezone utilities
- **Objective:** Asia/Jakarta time and daily operating-hours utilities (open state, operational date, next opening, current period, overnight schedules).
- **Status:** COMPLETED (implemented, verified, and committed as `06c26a3` on `phase-2-settings` with user approval)
- **Initial Git branch / commit:** `master` / `b9a668b` (PR #2 merge of `phase-1-auth`). Work branch `phase-2-settings` created from it with approval.
- **Initial worktree:** clean.
- **Relevant checklist:** Phase 2 item "Restaurant hours and timezone utilities".
- **Review notes:** BUSINESS_RULES §10 (one daily schedule, overnight allowed, operational date starts at opening, temporary close auto-resets at next opening, outside-hours shows next opening). BUSINESS_RULES §11 (`DD/MM/YYYY`, 24-hour time). DATABASE.md `restaurant_settings` (null hours = not configured). TESTING.md (overnight hours in Asia/Jakarta; operational-date boundaries are unit tested).
- **Approved decisions (ask_user, 2026-12-23):**
  - Scope: TypeScript utilities and unit tests only. `restaurant_settings`, the operating-hours API, and the `/admin/operating-hours` page belong to a later execution.
  - Opening time equal to closing time is rejected (no 24-hour mode).
  - Opening minute inclusive, closing minute exclusive.
  - Before today's opening, the operational date is the previous day (date of the most recent opening).
  - Create branch `phase-2-settings`; mark Phase 1 COMPLETED.

#### Implementation

- `src/lib/time/jakarta.ts`: `RESTAURANT_TIMEZONE`, `toJakartaDateTime`, `fromJakartaDateTime`, `addCalendarDays`, and `DD/MM/YYYY` / `HH:MM` formatters. Uses the fixed UTC+7 offset (no DST in Jakarta); a test checks it against `Intl` for `Asia/Jakarta`. Invalid dates, minutes, and instants throw `RangeError`.
- `src/lib/time/operating-hours.ts`: Zod `timeOfDaySchema` (`HH:MM`, 00:00–23:59) and `operatingScheduleSchema` (rejects equal times, Indonesian messages); `isOvernightSchedule`, `getCurrentPeriod` (most recent opening with `opensAt`/`closesAt`), `isOpenAt`, `getOperationalDate`, and `getNextOpeningAt` (strictly after the instant). Null (not configured) schedules are left to callers.
- Deviation from the plan: the plan named `src/lib/restaurant/operating-hours.ts`. It lives in `src/lib/time/` because ARCHITECTURE.md §3 already lists `lib/time/` and has no `lib/restaurant/`; no behavior change.
- `src/tests/operating-hours.test.ts`: 29 tests covering conversion and `Intl` parity, month/leap-day/year rollover, formatting, invalid input, schema validation, and same-day (10:00–22:00), overnight (10:00–02:00), and midnight-opening (00:00–08:00) schedules at exact opening/closing boundaries.
- Docs: BUSINESS_RULES §10 records the approved boundary, equal-time, and before-opening rules.
- Database changes: none.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Unit Test (first run during implementation) | `npx --no-install vitest run src/tests/operating-hours.test.ts` | 2026-12-23T11:41:08.955+07:00 | 2026-12-23T11:41:18.960+07:00 | PASS | 29/29 (before moving the module to `src/lib/time/`). |
| Unit Test | `npx --no-install vitest run src/tests/operating-hours.test.ts` | 2026-12-23T11:41:50.017+07:00 | 2026-12-23T11:41:56.525+07:00 | PASS | 29/29 after the move. |
| Integration Test | — | — | — | NOT APPLICABLE | Pure functions; no database, API, or UI changes. |
| Database tests (pgTAP) / migration | — | — | — | NOT APPLICABLE | No migration in this execution. |
| Full Test | `npm run test:run` | 2026-12-23T11:41:56.527+07:00 | 2026-12-23T11:42:03.550+07:00 | PASS | 11 files, 120 tests (91 existing + 29 new). |
| Lint | `npm run lint` | 2026-12-23T11:42:03.550+07:00 | 2026-12-23T11:42:13.373+07:00 | PASS | Exit 0. |
| Typecheck | `npm run typecheck` | 2026-12-23T11:42:13.373+07:00 | 2026-12-23T11:42:18.485+07:00 | PASS | Exit 0. |
| Build (attempt 1) | `npm run build` | 2026-12-23T11:42:18.485+07:00 | 2026-12-23T11:42:21.148+07:00 | FAIL | Prebuild `format:check` flagged 49 existing files, not the new ones. Cause: machine-wide `core.autocrlf=true` checked them out as CRLF when `master` was updated after the PR #2 merge (index is LF). Environment issue, no code defect. |
| Format (working-copy line-ending fix) | `npm run format` | 2026-12-23T11:42:41.107+07:00 | 2026-12-23T11:42:42.910+07:00 | PASS | Rewrote the 49 files to LF on disk. `git diff --stat` shows no content change for them; they are not part of this commit. |
| Build (attempt 2) | `npm run build` | 2026-12-23T11:42:43.922+07:00 | 2026-12-23T11:42:58.860+07:00 | PASS | Exit 0, including `format:check`. |
| E2E | — | — | — | NOT APPLICABLE | No `test:e2e` script is configured. |
| Working-tree resolution (post-commit) | `git hash-object --no-filters` per file vs `git rev-parse HEAD:<file>`; then `git add -- <the 49 paths>` | Not captured (this step was run without a start timestamp) | 2026-12-23T11:46:44.706+07:00 | PASS | All 49 files are byte-identical (LF) to their committed blobs; only the index stat cache was stale (CRLF size from checkout). Re-recording the stat staged nothing (`git diff --cached` empty). `git status` is now clean. Restoring with `git checkout` was rejected because it would rewrite CRLF and break `format:check` again. |
| Format check (after resolution) | `npm run format:check` | 2026-12-23T11:46:44.706+07:00 | 2026-12-23T11:46:46.909+07:00 | PASS | Exit 0. |

- **Security review:** No secrets, network, or database access. Pure functions; invalid input throws instead of producing a wrong time. Schemas validate untrusted `HH:MM` input for later server boundaries.
- **Changed files:** `src/lib/time/jakarta.ts` (new), `src/lib/time/operating-hours.ts` (new), `src/tests/operating-hours.test.ts` (new), `docs/00-product/BUSINESS_RULES.md`, `docs/03-implementation/PROGRESS.md`.
- **Known issues / remaining:**
  - With `core.autocrlf=true` and no `.gitattributes`, any fresh checkout on this machine can fail `format:check` again. Recommended follow-up (needs approval, out of scope): add `.gitattributes` with `* text=auto eol=lf`.
  - The 49 line-ending-only working-copy entries still show as `M` in `git status` with no content diff. — Resolved 2026-12-23T11:46:44.706+07:00: the files are byte-identical to `HEAD`, the index stat was refreshed with no staged change, and the working tree is clean.
  - If later SQL code (for example the Phase 4 order RPC) re-implements operational date or open state, it needs parity tests with these utilities.
- **Result:** Tested Asia/Jakarta and operating-hours utilities ready for the settings, temporary close, session, order, and kitchen archive tasks.
- **Commit:** `06c26a3` — `feat: add Asia/Jakarta time and operating-hours utilities`. This hash note is a follow-up PROGRESS edit made after the commit, so it is not in `06c26a3` itself.
- **Next action:** With approval, push `phase-2-settings`. Then, with approval, plan "Table CRUD, stable QR URL/code, PDF downloads".

### EXEC-018 — Table CRUD, stable QR URL/code, PDF downloads

- **Start:** 2026-12-23T11:49:14.539+07:00
- **End:** 2026-12-23T12:17:38.804+07:00
- **Phase / task:** Phase 2 — Restaurant settings, tables, sessions / Table CRUD, stable QR URL/code, PDF downloads
- **Objective:** Admin table management (add, edit number, activate/deactivate) with permanent UUIDv4 QR codes, retired-number protection, audit entries, individual QR download, and an all-active-tables QR PDF.
- **Status:** COMPLETED (implemented, verified, and committed as `e19b77e` on `phase-2-settings` with user approval)
- **Initial Git branch / commit:** `phase-2-settings` / `4b717e6` (local, not pushed)
- **Initial worktree:** `docs/TEMPLATE_PROMPT.md` modified by the user (preserved; not part of this execution).
- **Relevant checklist:** Phase 2 item "Table CRUD, stable QR URL/code, PDF downloads".
- **Review notes:** PRD/BUSINESS_RULES (stable QR, table numbers unique and never reused after retirement, inactive tables cannot order), DATABASE.md `dining_tables`/`audit_logs`, API_SPEC Admin tables and QR PDF, ARCHITECTURE §3–§5 (thin routes, atomic table change + audit), TESTING.md.
- **Approved decisions (ask_user, 2026-12-23):**
  - Table number is an integer 1–999.
  - "Retired" means a number previously assigned to a table that was renumbered; it can never be reused. Deactivation keeps the number.
  - QR base URL comes from the new server env `APP_BASE_URL`.
  - No hard delete.
  - Individual QR is a PNG for active tables only; the PDF has one active table per A4 page.
  - New dependencies `qrcode`, `pdf-lib`, and dev dependency `@types/qrcode` (all MIT) are allowed.

#### Implementation

- Migration `20261223045352_dining_tables.sql`: `dining_tables` (server-generated UUIDv4 `table_code`, number check 1–999), `dining_table_numbers` registry with a trigger that retires the old number on renumber, append-only `audit_logs`, guard triggers (no delete, no `id`/`table_code`/`created_at` change, no audit update/delete), SECURITY DEFINER RPCs `admin_create_dining_table` / `admin_update_dining_table` that check the active Admin, write the audit row in the same transaction, and map errors to stable SQLSTATEs. RLS: active Admin read-only on `dining_tables`; no client grants on the registry or audit log.
- `supabase/tests/dining_tables.test.sql`: 39 pgTAP assertions (grants/RLS, Staff/anon denial, create, duplicate, retired number, renumber keeps code, deactivate, guards, audit rows, no-op update).
- `src/lib/supabase/database.types.ts` regenerated.
- `src/modules/tables/` (`format`, `schemas`, `qr`, `service`, `http`): DTO, strict Zod validation (unknown fields like `tableCode` rejected), RPC error mapping, PNG QR (`qrcode`), A4 PDF (`pdf-lib`) with label, vector QR, hint, and URL.
- Routes `GET/POST /api/v1/admin/tables`, `PATCH /api/v1/admin/tables/[id]`, `GET /api/v1/admin/tables/[id]/qr`, `GET /api/v1/admin/tables/qr-pdf`: active Admin only, `Cache-Control: private, no-store`.
- Page `/admin/tables` (Admin only) with Server Actions for create, renumber, and activate/deactivate; QR/PDF links only for active tables. Navigation item "Meja" enabled.
- `getAppBaseUrl()` in `src/lib/env.server.ts` (validated http/https origin, separate from `getServerEnv()`); `.env.example` adds `APP_BASE_URL`.
- `src/tests/tables.test.ts`: 38 tests (node environment, needed by pdf-lib).
- Fix during verification: the first full `npm run test:run` timed out on 2 PDF tests (5 s) because pdf-lib decoded the 768 px PNG per page in pure JS. The PDF now draws the QR as a vector path from the QR module matrix (same content and layout, sharper print). The table test file dropped from about 15.8 s to about 2 s.
- PDF QR verification (scratch tooling outside the repo; log `files/exec018/qrverify/verify.log` in the session folder): a generated 999-table PDF had 999 pages; pages 1, 2, 3, and 999 were rendered with pdf.js and decoded with jsQR. Each decoded to its exact expected order URL and showed the matching `Meja NN` label. Result: QR VERIFY PASS.
- Browser UI check (Playwright, temporary local Admin): create Meja 961, renumber to 962, renumber back to 961 rejected with the retired-number message, deactivate hides QR/PDF links. Temporary user and probe rows were removed from the local database afterwards.
- Docs: API_SPEC (Tables section), DATABASE.md (`dining_tables`, registry, RPCs, `audit_logs`), LOCAL_DEVELOPMENT (`APP_BASE_URL`), RELEASE_RUNBOOK (staging `APP_BASE_URL` item).
- Error codes `TABLE_INACTIVE` and `NO_ACTIVE_TABLES` (409) were added by this execution for QR on an inactive table and an empty PDF; documented in API_SPEC.
  - Post-commit contract review (2026-12-23T12:20:04.460+07:00): these two codes were not named in the approved plan, so they were put to the user. The user approved via ask_user: keep `409 TABLE_INACTIVE`, keep `409 NO_ACTIVE_TABLES`, and approve the names `404 TABLE_NOT_FOUND` and `409 TABLE_NUMBER_UNAVAILABLE`. No code, test, or API_SPEC change was needed, so no checks were re-run.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Database tests (pgTAP) | `npx --no-install supabase test db` | 2026-12-23T11:56:04.060+07:00 | 2026-12-23T11:56:15.812+07:00 | PASS | Files=4, Tests=101 (39 new). |
| Integration test | `node files/exec018/integration-probe.mjs` (session folder; local Supabase + `next dev`) | 2026-12-23T12:04:42.078+07:00 | 2026-12-23T12:05:08.900+07:00 | PASS | 23/23: 401/403 boundaries, create/duplicate/validation/renumber/retired/deactivate/404, PNG, inactive QR 409, PDF page count, direct PostgREST insert denied, Staff reads 0 rows, audit log not client-readable, audit counts and actor. Ran before the vector-QR change; that change is covered by the unit tests and the QR decode check. |
| Full test | `npm run test:run` | 2026-12-23T12:10:04.886+07:00 | 2026-12-23T12:10:58.397+07:00 | FAIL | 156/158: 2 PDF tests timed out (5 s) under the full parallel run. Fixed with the vector QR change. |
| Lint | `npm run lint` | 2026-12-23T12:10:58.407+07:00 | 2026-12-23T12:11:31.810+07:00 | PASS | Superseded by the re-run below. |
| Typecheck | `npm run typecheck` | 2026-12-23T12:11:31.810+07:00 | 2026-12-23T12:11:46.900+07:00 | PASS | Superseded by the re-run below. |
| Build | `npm run build` | 2026-12-23T12:11:46.907+07:00 | 2026-12-23T12:12:50.705+07:00 | PASS | Superseded by the re-run below. |
| Full test (re-run) | `npm run test:run` | 2026-12-23T12:15:32.843+07:00 | 2026-12-23T12:15:39.438+07:00 | PASS | 12 files, 158/158. |
| Lint (re-run) | `npm run lint` | 2026-12-23T12:15:39.442+07:00 | 2026-12-23T12:15:49.061+07:00 | PASS | — |
| Typecheck (re-run) | `npm run typecheck` | 2026-12-23T12:15:49.061+07:00 | 2026-12-23T12:15:55.147+07:00 | PASS | — |
| Build (re-run) | `npm run build` | 2026-12-23T12:15:55.147+07:00 | 2026-12-23T12:16:08.622+07:00 | PASS | Includes `format:check` via prebuild. |
| Database tests (re-run) | `npx --no-install supabase test db` | 2026-12-23T12:16:17.252+07:00 | 2026-12-23T12:16:22.087+07:00 | PASS | Files=4, Tests=101. |
| Migration status | `npx --no-install supabase migration list --local` | 2026-12-23T12:16:22.137+07:00 | 2026-12-23T12:16:25.391+07:00 | PASS | 4 migrations applied locally, including `20261223045352`. |
| Unit test | `npx --no-install vitest run src/tests/tables.test.ts` | 2026-12-23T12:16:48.162+07:00 | 2026-12-23T12:16:52.840+07:00 | PASS | 38/38. |
| E2E | — | — | — | NOT APPLICABLE | No E2E script is configured in `package.json`. |

- **Changed files:** `.env.example`, `package.json`, `package-lock.json`, `src/lib/env.server.ts`, `src/lib/navigation/staff-navigation.ts`, `src/lib/supabase/database.types.ts`, `supabase/migrations/20261223045352_dining_tables.sql` (new), `supabase/tests/dining_tables.test.sql` (new), `src/modules/tables/*` (new), `src/app/api/v1/admin/tables/**` (new), `src/app/admin/tables/*` (new), `src/tests/tables.test.ts` (new), `docs/01-architecture/API_SPEC.md`, `docs/01-architecture/DATABASE.md`, `docs/01-architecture/LOCAL_DEVELOPMENT.md`, `docs/01-architecture/RELEASE_RUNBOOK.md`, `docs/03-implementation/PROGRESS.md`.
- **Known issues / remaining:**
  - Staging/production must set `APP_BASE_URL` to the real origin before printing QR codes (RELEASE_RUNBOOK item added).
  - The customer `/order/[tableCode]` page does not exist yet (Phase 3), so scanned QR URLs return 404 until then.
  - Running `prettier` directly on `docs/` reformats unrelated history; docs are outside the `format` script scope and were left unformatted.
  - Local Supabase stack stopped at the end of this execution.
- **Result:** Admin table management with permanent QR codes, retired-number protection, atomic audit entries, PNG QR, and multi-page PDF, verified at DB, API, UI, and rendered-PDF levels.
- **Commit:** `e19b77e` — `feat: add table management with stable QR codes and PDF export`. This hash note is a follow-up PROGRESS edit made after the commit, so it is not in `e19b77e` itself.
- **Next action:** With approval, push `phase-2-settings`. Then, with approval, plan the next Phase 2 task (table sessions).

### EXEC-019 — Temporary close/reopen and customer-facing state

- **Start:** 2026-12-23T12:25:01.678+07:00
- **End:** 2026-12-23T12:46:15.063+07:00 (revised; the original close was 2026-12-23T12:41:49.284+07:00)
- **Phase / task:** Phase 2 — Restaurant settings, tables, sessions / Temporary close/reopen and customer-facing state
- **Objective:** Admin temporary close (with reason) and reopen, automatic reset at the next opening time, audit entries, and a sanitized customer-facing restaurant status. Implementation only after approval.
- **Status:** COMPLETED
- **Approved decisions (user, 2026-12-23):** include `restaurant_settings`, `GET/PUT /admin/settings/operating-hours`, and the `/admin/operating-hours` page; unconfigured hours resolve to `OUTSIDE_HOURS` (cannot order) and temporary close returns `409 OPERATING_HOURS_NOT_CONFIGURED`; repeated close returns `409 ALREADY_TEMPORARILY_CLOSED` and reopen while open returns `409 NOT_TEMPORARILY_CLOSED`; reason codes `OUT_OF_STOCK|OPERATIONAL_ISSUE|EMERGENCY|OTHER` (`reasonOther` required only for `OTHER`, max 200 chars); lazy auto-reset via stored `temporary_close_until` = next opening; audit actions `OPERATING_HOURS_UPDATED`, `RESTAURANT_TEMPORARILY_CLOSED`, `RESTAURANT_REOPENED`; status badge also shown on `/admin`; no customer page (Phase 3).
- **Initial Git branch / commit:** `phase-2-settings` / `9e57b59` (local, not pushed)
- **Initial worktree:** `docs/TEMPLATE_PROMPT.md` modified by the user (preserve; not part of this execution).
- **Relevant checklist:** Phase 2 item "Temporary close/reopen and customer-facing state". The earlier item "Session creation/join/expiry and concurrency constraints" is still not started; the user chose this task first.
- **Review notes:** BUSINESS_RULES §10, API_SPEC (`GET/PUT /admin/settings/operating-hours`, `POST /admin/restaurant/temporary-close`, `POST /admin/restaurant/reopen`), DATABASE (`restaurant_settings`, `restaurant_public_status`), TESTING (temporary close requires a reason, resets at the next opening, is audit logged). `restaurant_settings` and the operating-hours API/page were deferred by EXEC-017 and do not exist yet. The customer catalog is Phase 3.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Migration apply | `npx --no-install supabase migration up` | not captured | not captured | PASS | Applied `20261223052814_restaurant_settings.sql` locally; timestamps were not recorded at run time. Confirmed by the timed migration list below. |
| Database tests (pgTAP) | `npx --no-install supabase test db` | 2026-12-23T12:39:11.674+07:00 | 2026-12-23T12:39:16.745+07:00 | PASS | 5 files, 156 assertions (55 new in `restaurant_settings.test.sql`). Earlier untimed authoring runs failed on test-file issues (private helper called as `authenticated`; plan count 54 vs 55); both fixed in the test file. |
| Unit / component tests | `npm run test:run` | 2026-12-23T12:37:22.560+07:00 | 2026-12-23T12:37:31.915+07:00 | PASS | 13 files, 185 tests (27 new in `src/tests/restaurant.test.ts`). |
| Lint | `npm run lint` | 2026-12-23T12:37:31.919+07:00 | 2026-12-23T12:37:48.110+07:00 | PASS (1 warning) | `_prev` unused in `reopenAction`; fixed by removing the parameter. |
| Typecheck | `npm run typecheck` | 2026-12-23T12:37:48.110+07:00 | 2026-12-23T12:38:00.202+07:00 | PASS | Run after `npx --no-install next typegen`. |
| Lint (re-run) | `npm run lint` | 2026-12-23T12:38:15.696+07:00 | 2026-12-23T12:38:29.631+07:00 | PASS | 0 problems. |
| Typecheck (re-run) | `npm run typecheck` | 2026-12-23T12:38:29.632+07:00 | 2026-12-23T12:38:37.865+07:00 | PASS | — |
| Unit / component tests (re-run, full suite) | `npm run test:run` | 2026-12-23T12:38:37.865+07:00 | 2026-12-23T12:38:47.093+07:00 | PASS | 13 files, 185 tests. |
| Production build | `npm run build` | 2026-12-23T12:38:54.064+07:00 | 2026-12-23T12:39:11.670+07:00 | PASS | `prebuild` `format:check` passed; new routes `/admin/operating-hours`, `/api/v1/admin/settings/operating-hours`, `/api/v1/admin/restaurant/temporary-close`, `/api/v1/admin/restaurant/reopen`. |
| Migration list | `npx --no-install supabase migration list --local` | 2026-12-23T12:39:16.745+07:00 | 2026-12-23T12:39:19.582+07:00 | PASS | 5 migrations; all applied locally. |
| Integration probe (run 1) | `node files/exec019/integration-probe.mjs` (session workspace) against local stack + `next dev` | 2026-12-23T12:35:56.415+07:00 | 2026-12-23T12:36:17.542+07:00 | FAIL (23/24) | Realtime check received 0 events. A standalone check (`realtime-check.mjs`) then received anon `UPDATE` events; Realtime logs showed the tenant connection initializing at the probe's start (cold start). No code change. |
| Integration probe (run 2) | same | 2026-12-23T12:37:02.220+07:00 | 2026-12-23T12:37:12.203+07:00 | PASS (24/24) | API (401/403/409/422), Staff read-only, anon public status + Realtime, close until next opening, lazy reset, audit rows, pages. Settings restored; probe users and audit rows removed. |
| E2E | — | — | — | NOT APPLICABLE | No E2E script is configured. |
| Migration apply (re-verification) | `npx --no-install supabase migration up` | 2026-12-23T12:45:16.800+07:00 | 2026-12-23T12:45:19.654+07:00 | PASS | Added after review because the original apply row has no timestamps. Output `"applied":[]`: nothing pending, so `20261223052814_restaurant_settings.sql` was already applied. A `psql` check found `restaurant_settings`, `restaurant_public_status`, and `admin_update_operating_hours`. `admin_temporarily_close_restaurant` and `admin_reopen_restaurant` are exercised by the pgTAP re-run below. |
| Migration list (re-verification) | `npx --no-install supabase migration list --local` | 2026-12-23T12:45:19.671+07:00 | 2026-12-23T12:45:22.751+07:00 | PASS | 5 migrations; local and remote match through `20261223052814`. |
| Database tests (pgTAP, re-verification) | `npx --no-install supabase test db` | 2026-12-23T12:45:22.764+07:00 | 2026-12-23T12:45:27.651+07:00 | PASS | 5 files, 156 assertions. Stack stopped afterwards. |

#### Result

- **Changed files:** `supabase/migrations/20261223052814_restaurant_settings.sql`, `supabase/tests/restaurant_settings.test.sql`, `src/lib/supabase/database.types.ts` (regenerated), `src/lib/http/api-response.ts` (shared JSON helpers moved from the tables module), `src/modules/tables/http.ts` (re-exports them), `src/modules/restaurant/{status,schemas,service,http}.ts`, `src/app/api/v1/admin/settings/operating-hours/route.ts`, `src/app/api/v1/admin/restaurant/{temporary-close,reopen}/route.ts`, `src/app/admin/operating-hours/{page.tsx,actions.ts,action-state.ts,operating-hours-forms.tsx}`, `src/components/restaurant/restaurant-status-summary.tsx`, `src/app/admin/page.tsx` (status card), `src/lib/navigation/staff-navigation.ts` (Jam Operasional enabled), `src/tests/restaurant.test.ts`, `docs/00-product/BUSINESS_RULES.md`, `docs/01-architecture/API_SPEC.md`, `docs/01-architecture/DATABASE.md`, this file.
- **Behavior:** Admin sets one daily schedule; temporary close requires a reason, lasts until the next opening, and lapses automatically; reopen requires UI confirmation; every effective change is audited atomically. `resolveRestaurantStatus` returns `OPEN`/`TEMPORARILY_CLOSED`/`OUTSIDE_HOURS` with `canOrder` for reuse by the Phase 3 catalog and Phase 4 ordering. Customers can read the sanitized `restaurant_public_status` (anon RLS, Realtime).
- **Not in scope:** customer catalog/order page (Phase 3); order blocking and payment-window enforcement (Phase 4); the session task (still not started), so Phase 2 remains IN PROGRESS.
- **Known risk:** SQL `private.next_opening_after` and TS `getNextOpeningAt` duplicate logic; both are tested against the same fixtures.
- **Commit:** `87200d0` `feat: add operating hours and temporary close` (approved by the user; verified with `git log -1 --oneline` at 2026-12-23T12:42:47.534+07:00). Local Supabase stack stopped after verification.
- **Correction:** `87200d0` accidentally rewrote EXEC-018's historical Next action line through a shared-text replacement; the follow-up docs commit restores the original wording.
- **Verification correction (review):** The first migration-apply row has no timestamps. Instead of making them up, the migration was re-verified with real timestamps (re-verification rows above). Status stays COMPLETED because every required check now has a timed PASS.
- **Next action:** With approval, push `phase-2-settings` and plan the session task.

### EXEC-020 — Stop tracking docs/TEMPLATE_PROMPT.md

- **Start:** 2026-12-23T12:49:53.820+07:00
- **End:** 2026-12-23T12:50:06.631+07:00
- **Phase / task:** Repository housekeeping (outside the phase checklist; requested by the user)
- **Objective:** Remove `docs/TEMPLATE_PROMPT.md` from Git tracking and the GitHub repository, keep the local copy, and ignore it via `.gitignore`.
- **Status:** COMPLETED
- **Approved decisions (user, 2026-12-23):** commit directly on `master` and push; log this entry. Earlier versions remain in Git history (no history rewrite).
- **Initial Git branch / commit:** `master` / `b9a668b`, fast-forwarded to `origin/master` `a176f72` (PR #3) before the change.

#### Quality checks

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Ignore rule | `git check-ignore -v docs/TEMPLATE_PROMPT.md` | 2026-12-23T12:49:53.820+07:00 | 2026-12-23T12:49:53.820+07:00 | PASS | Matched `.gitignore:43`; the file stays on disk. |
| Tests / lint / typecheck / build | — | — | — | NOT APPLICABLE | Only `.gitignore`, the index entry for `docs/TEMPLATE_PROMPT.md`, and this file changed; no source, config, or build input changed. |

#### Result

- **Changed files:** `.gitignore` (adds `docs/TEMPLATE_PROMPT.md`), `docs/TEMPLATE_PROMPT.md` (removed from the index only), this file.
- **Next action:** With approval, plan the remaining Phase 2 task (session creation/join/expiry and concurrency constraints).

### EXEC-021 — Categories/menus CRUD, image storage, active states, sorting

- **Start:** 2026-12-23T12:53:30.101+07:00
- **End:** 2026-12-23T13:15:12.550+07:00
- **Phase / task:** Phase 3 — Catalog and customer flow / Categories/menus CRUD, image storage, active states, sorting
- **Objective:** Admin category and menu CRUD with active states, manual sorting, and menu photos in Supabase Storage. Implementation only after approval.
- **Status:** COMPLETED (implemented and verified; committed with user approval as `72214a7 feat: add catalog categories and menus with image storage`, local, not pushed)
- **Approved decisions (user, 2026-12-23):** plan approved; work on branch `phase-3-catalog`; drag-and-drop via `@dnd-kit` (new dependency); menu price is an integer Rp 1–99,999,999; category name 1–50 chars (trimmed, unique case-insensitive); menu name 1–100 chars (trimmed, not unique); description optional, max 500 chars (trimmed); menu photo removal allowed via `DELETE /admin/menus/{id}/image`; anonymous catalog read access and `catalog_change_notices` deferred to the "Public catalog" task.
- **Initial Git branch / commit:** `master` / `7960c0e` (in sync with `origin/master`)
- **Initial worktree:** clean.
- **Relevant checklist:** Phase 3 item 1. The Phase 2 item "Session creation/join/expiry and concurrency constraints" is still not started; the user chose this task first. An earlier request in this session for Phase 4 Voucher CRUD (mislabelled as Phase 3) was replaced by this request before any work started.
- **Review notes:** BUSINESS_RULES §6, DATABASE (Catalog, `catalog_change_notices`, Storage note), API_SPEC (CRUD `/admin/categories`, `/admin/menus`, reorder, `POST /admin/menus/image`), SECURITY §5–6, INTEGRATIONS §5, UI_UX_SPEC (Admin Menu), ARCHITECTURE (`/admin/menus`), TESTING (Menu and cart). No catalog tables, Storage bucket, or drag-and-drop dependency exist yet.

#### Quality checks

Logs are kept in the agent session folder (`files/exec021/`), not in the repository.

| Check | Exact command | Started (Asia/Jakarta) | Completed (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|---|
| Local stack | `npx --no-install supabase start` | — | — | PASS | Started before the migration; stopped at the end with `npx --no-install supabase stop` (exit 0). |
| Migration apply | `npx --no-install supabase migration up` | 2026-12-23T12:59:33.453+07:00 | 2026-12-23T12:59:36.463+07:00 | PASS | Applied `20261223055753_catalog_categories_menus.sql` incrementally (no `db reset`). Types regenerated with `npx --no-install supabase gen types typescript --local`. |
| pgTAP (first attempt) | `npx --no-install supabase test db` | — | — | FAIL | 2 of the new catalog tests failed: a direct SQL `DELETE` on `storage.objects` is blocked by Storage's `protect_delete` trigger (replaced with a `pg_policies` check; the delete path is covered by the integration probe), and a wrong `MENU_UPDATED` audit count expectation (fixed to 3). No migration change was needed. |
| pgTAP (retry) | `npx --no-install supabase test db` | — | — | PASS | 6 files, 228 tests (72 new in `catalog.test.sql`). |
| Unit Test (first attempt) | `npx --no-install vitest run src/tests/catalog.test.ts` | — | — | FAIL | 6 cases asserted a flat error body; the envelope is `{ status, error: { code, message } }`. Fixed the test helper and a real UI bug (upload form now reads `body.error?.message`). |
| Integration Test | `node files/exec021/integration-probe.mjs` (session-folder probe against `next dev` + local Supabase) | 2026-12-23T13:11:29.354+07:00 | 2026-12-23T13:11:49.876+07:00 | PASS | 36 checks: 401/403 guards, Staff forbidden view, validation (422), duplicate name (409), integer prices, move-to-bottom, stale reorder (409), reorder persistence, fake PNG/SVG/>2 MB rejected, PNG→WebP replacement deletes the old object, photo removal, direct Storage upload/delete denied for Staff/anon, bucket MIME limit, delete rules, direct PostgREST write denied (42501), Staff/anon reads empty, audit actions, Admin pages and navigation. Probe rows, objects, audit rows, and users were cleaned up. |
| pgTAP (final) | `npx --no-install supabase test db` | 2026-12-23T13:12:27.559+07:00 | 2026-12-23T13:12:32.732+07:00 | PASS | 6 files, 228 tests. |
| Migration list | `npx --no-install supabase migration list --local` | 2026-12-23T13:12:32.732+07:00 | 2026-12-23T13:12:39.101+07:00 | PASS | 6 migrations, all applied locally, including `20261223055753`. |
| Unit Test | `npx --no-install vitest run src/tests/catalog.test.ts` | 2026-12-23T13:11:56.938+07:00 | 2026-12-23T13:12:00.841+07:00 | PASS | 53 tests. |
| Full Test | `npm run test:run` | 2026-12-23T13:12:00.844+07:00 | 2026-12-23T13:12:10.014+07:00 | PASS | 14 files, 238 tests. |
| Lint | `npm run lint` | 2026-12-23T13:12:10.014+07:00 | 2026-12-23T13:12:20.612+07:00 | PASS | No findings. |
| Typecheck | `npm run typecheck` | 2026-12-23T13:12:20.612+07:00 | 2026-12-23T13:12:27.559+07:00 | PASS | No errors. |
| Build | `npm run build` | 2026-12-23T13:12:48.926+07:00 | 2026-12-23T13:13:06.527+07:00 | PASS | `prebuild` `format:check` passed; `/admin/menus`, `/admin/menus/[id]`, and the catalog API routes compiled. |

#### Result

- **Changed files:** `package.json`, `package-lock.json` (`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`); `supabase/migrations/20261223055753_catalog_categories_menus.sql`; `supabase/tests/catalog.test.sql`; `src/lib/supabase/database.types.ts`; `src/lib/navigation/staff-navigation.ts` ("Kategori & Menu" enabled); `src/modules/catalog/` (`schemas.ts`, `image.ts`, `format.ts`, `service.ts`, `http.ts`); `src/app/api/v1/admin/categories/` (`route.ts`, `[id]/route.ts`, `reorder/route.ts`); `src/app/api/v1/admin/menus/` (`route.ts`, `[id]/route.ts`, `[id]/image/route.ts`, `image/route.ts`, `reorder/route.ts`); `src/app/admin/menus/` (`page.tsx`, `actions.ts`, `action-state.ts`, `catalog-forms.tsx`, `sortable-list.tsx`, `[id]/page.tsx`, `[id]/menu-detail-forms.tsx`); `src/tests/catalog.test.ts`; `docs/01-architecture/API_SPEC.md`, `DATABASE.md`, `SECURITY.md`, `INTEGRATIONS.md`; this file.
- **Behavior:** Admin manages categories and menus at `/admin/menus` (two panels, drag-and-drop with keyboard support, active toggles, two-step delete) and `/admin/menus/[id]` (edit, move category, photo upload/replace/remove). Category and menu `is_active` are independent. Every mutation goes through an Admin-checked RPC that writes its audit row in the same transaction. Delete is blocked for categories with menus and for rows with order history (deactivate instead). Photos are signature-checked, stored per menu, and the old object is removed only after the database update succeeds.
- **Housekeeping:** `npm run format` rewrote line endings (CRLF to LF) in 33 out-of-scope files with no content change; they were restored with `git checkout --` and are not part of this change.
- **Not in scope:** anonymous/public catalog read, `catalog_change_notices` Realtime, the customer `/order/[tableCode]` page, variants/add-ons, and templates (later Phase 3 tasks).
- **Known risks:** Storage cleanup of a replaced or deleted photo is best-effort after the database commit; a failed delete can leave an orphaned object (no user-visible effect). Order-history delete protection takes effect once `order_items` references menus in Phase 4.
- **Next action:** With approval, push `phase-3-catalog`. Then, with approval, plan the next task.
<!--
Copy this template for each subsequent execution:

### EXEC-XXX — Short task title

- **Start:** YYYY-MM-DDTHH:MM:SS+07:00 (Asia/Jakarta)
- **End:** YYYY-MM-DDTHH:MM:SS+07:00 (Asia/Jakarta)
- **Phase / task:** Phase N — Task name
- **Objective:** ...
- **Status:** IN_PROGRESS | COMPLETED | PARTIAL | BLOCKED
- **Changed files:** ...

#### Quality checks

| Check | Exact command | Timestamp (Asia/Jakarta) | Result | Notes |
|---|---|---|---|---|
| Test | `...` | `...` | PASS / FAIL / NOT RUN / NOT APPLICABLE | ... |
| Lint | `...` | `...` | PASS / FAIL / NOT RUN / NOT APPLICABLE | ... |
| Build | `...` | `...` | PASS / FAIL / NOT RUN / NOT APPLICABLE | ... |
| Typecheck (if configured) | `...` | `...` | PASS / FAIL / NOT RUN / NOT APPLICABLE | ... |

- **Result:** ...
- **Blockers / risks:** ...
- **Next action:** ...

For an execution in progress, write the start information immediately, set End to `Pending`, and mark checks `NOT RUN — pending` until executed. Before the response, fill in end time, actual commands, timestamps, outcomes, and final status.
-->

## 5. Check recording rules

1. Discover the actual commands from `package.json`, workspace configuration, CI workflows, or the repository's documented tooling. Use the correct package manager.
2. Record test, lint, and production build separately for every execution. Run all three for code changes when configured. Add typecheck when available.
3. For documentation-only or other changes where a check genuinely does not apply, use `NOT APPLICABLE` and explain why. If a check exists but could not be run, use `NOT RUN` and explain why.
4. Record the exact command and the timestamp when that command was run. If a command fails, record the failure and relevant concise diagnostic; do not hide it.
5. `PASS` means the command was actually executed and exited successfully. No inferred or assumed passes.
6. If a required check fails, keep the task open and set the execution to `PARTIAL` or `BLOCKED`; do not report completion.
7. If a new prompt continues a previous task, create a new execution entry and link it to the previous entry in the objective or notes.
