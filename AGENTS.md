# AGENTS.md — Project Instructions

## 1. Start here

Before implementing a feature, read `docs/README.md` and consult the relevant documents under `docs/`. Do not assume every document must be loaded for every task; select the documents relevant to the change.

## 2. Documentation authority

- Product scope and requirements: `docs/00-product/PRD.md`.
- Business behavior and invariants: `docs/00-product/BUSINESS_RULES.md`.
- User journeys: `docs/00-product/USER_FLOWS.md`.
- UI behavior: `docs/00-product/UI_UX_SPEC.md`.
- Visual design system, when present: `docs/00-product/DESIGN.md`.
- Technical decisions: relevant files in `docs/01-architecture/`.
- Local setup: `docs/01-architecture/LOCAL_DEVELOPMENT.md`.
- Testing requirements: `docs/02-quality/TESTING.md`.
- Delivery sequence: `docs/03-implementation/IMPLEMENTATION_PLAN.md`.

The `docs/legacy/` folder is historical reference. Do not treat it as the current source of truth when it conflicts with approved current documentation. The master document under `docs/reference/` is a consolidated reference; use the specific topic document for implementation details.

## 3. Non-negotiable project rules

- Follow agreed business rules. Do not invent or silently reinterpret requirements. Ask for clarification when a missing decision materially affects behavior.
- The database/server is the source of truth for prices, totals, discounts, voucher quotas, order state, and payment state. Never trust these values from the browser.
- Keep financial and concurrency-sensitive operations atomic using database transactions or appropriately designed Postgres functions.
- Preserve immutable transaction snapshots so later menu or price changes do not rewrite order history.
- Treat Realtime as a notification/update mechanism, not as proof of authorization or payment.
- Verify payment through the trusted server-side provider flow/webhook and make processing idempotent.
- Do not expose service-role keys, secrets, or provider credentials to client code.
- Do not change agreed API contracts, response shapes, or database semantics without approval and corresponding documentation updates.
- Implement incrementally according to `docs/03-implementation/IMPLEMENTATION_PLAN.md`.

## 4. Development environment

- Local development uses Docker Desktop + Supabase CLI.
- Run the Supabase local stack through Supabase CLI; do not substitute production Supabase credentials.
- Production V1 uses hosted Supabase and Vercel. Local development does not imply self-hosting Supabase in production.
- Follow `docs/01-architecture/LOCAL_DEVELOPMENT.md` for setup, migrations, seed data, and troubleshooting.

## 5. Persistent progress tracking (mandatory)

`docs/03-implementation/PROGRESS.md` is the single source of truth for implementation progress and prompt execution history. It must be read before starting work and updated during every coding-agent execution. Do not rely on chat history as the project progress record.

For every execution:
1. Read `PROGRESS.md` and identify the current phase, next task, and any open blockers.
2. Before implementation, append an execution entry with a unique execution ID, start timestamp, phase/task, concise objective, and status `IN_PROGRESS`. Use an ISO 8601 timestamp with the `Asia/Jakarta` offset (`+07:00`); do not guess or backdate the timestamp.
3. Perform only the requested, agreed scope.
4. Before finishing, run the repository's configured **test**, **lint**, and **production build** commands. Discover the actual package scripts/tooling first; do not invent commands. Run relevant focused tests and the available project test suite as appropriate. If a check cannot or should not run (for example, a documentation-only change), record `NOT APPLICABLE` or `NOT RUN` and the reason—never imply it passed.
5. Record each check separately with the exact command, timestamp, and outcome (`PASS`, `FAIL`, `NOT RUN`, or `NOT APPLICABLE`). Include a short failure summary and blocker where relevant. A command that was not executed must never be marked `PASS`.
6. Update the task/phase checklist only when the acceptance criteria are actually met. A failed or skipped required check prevents marking the task complete unless the reason is explicitly documented and the user approves the exception.
7. Close the execution entry with end timestamp, final status (`COMPLETED`, `PARTIAL`, or `BLOCKED`), changed files, concise result, and next action. Preserve previous execution entries; append rather than replacing history.
8. In the final response, summarize the same results and point to `docs/03-implementation/PROGRESS.md`.

Do not fabricate timestamps, command output, test coverage, or completion status. If the progress file is missing, create it using the documented template before implementation.

## 6. Implementation workflow

1. Identify the relevant requirement, business rule, user flow, and technical specification.
2. State any ambiguity or assumption before making a behavior-changing decision.
3. Implement the smallest coherent increment.
4. Add or update tests for the affected behavior, especially payment, order lifecycle, permissions, concurrency, and data integrity.
5. Run relevant tests, type checks, and lint commands available in the repository.
6. Update documentation when an approved requirement or technical decision changes.
7. Summarize files changed, behavior implemented, tests run, and any remaining risks.

## 7. Code quality

- Prefer clear, typed, maintainable code over unnecessary abstractions.
- Validate untrusted input at server boundaries.
- Keep route handlers thin and domain rules in appropriate services/modules.
- Avoid unrelated refactors and avoid renaming public API fields without approval.
- Never claim tests passed unless they were actually run and passed.

## 8. Security Instructions

### 8.1. Sensitive Files

The following files and directories are strictly
off-limits:

- .env*
- secrets/
- credentials/
- certificates/
- backups/
- *.pem
- *.key
- *.p12
- *.pfx
- Database dumps

### 8.2. Security Rules

1. Never attempt to read sensitive files.
2. Never attempt to modify sensitive files.
3. Never display credentials or secrets in terminal output.
4. Never copy secrets into source code.
5. Never expose environment variables in logs.
6. Never modify security configurations without
   explicit user approval.
7. Never disable or bypass the configured sandbox.
8. Never request elevated filesystem permissions
   to access protected files.

### 8.3. Development Rules

- Use .env.example as a configuration reference
  when available.
- Use placeholder credentials in documentation.
- Keep production credentials outside the
  development workspace.
- Ask the user when additional permissions are
  genuinely required.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
