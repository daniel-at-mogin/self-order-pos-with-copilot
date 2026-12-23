# Security Requirements

## 1. Authentication and roles

- Supabase Auth email/password for Admin and Staff.
- Exactly two application roles: `ADMIN`, `STAFF`.
- Admin creates Staff accounts. Passwords are never stored/displayed by application tables; use Supabase Auth secure admin APIs/server-side.
- Staff accounts are created with Supabase Auth email invitations; the invited user sets their own password. Invitation and profile changes are audited without storing credentials or invite tokens.
- The first Admin is bootstrapped once: an operator invites the Auth user, then runs `private.bootstrap_first_admin(email, name)` from the SQL editor. Only `postgres`/`service_role` can execute it, and it refuses to run when any ADMIN profile exists.
- Password policy: minimum 8 characters, letters and numbers; no symbol requirement.
- Forgot/reset password through Supabase Auth email flow.
- Session duration target: 7 days. Logout ends current device session. Multiple simultaneous devices allowed.
- Deactivating an account must revoke/deny access across all sessions; every protected request checks active profile status, not just stale JWT role claims.
- Admin cannot change own role or deactivate own account.

## 2. Authorization

- Server-side role checks on every protected route and server action.
- Staff may read queue/history/order/transaction details but cannot access analytics, mutate catalog, vouchers, tables, staff, templates, settings, or cancel orders.
- Admin-only analytics and management routes.
- RLS enabled on Supabase tables. Do not rely on hidden UI as access control.
- Service role key only on server; never expose to browser.
- Server guards live in `src/lib/auth/authorization.ts`. Pages call `requireRole(...)` through `RoleGate` (`src/components/auth/role-gate.tsx`): signed-out users are redirected to `/login`, a missing or inactive profile renders "Akses ditolak", and a role mismatch renders a forbidden view with no page data. Layouts do not re-render on client navigation, so the Admin/Staff layouts (`src/components/shell/role-shells.tsx`) only decide whether to show navigation; they never replace the page-level check. Route Handlers and Server Actions call `authorizeStaffRequest(...)`, which returns `401 UNAUTHENTICATED` without a session and `403 FORBIDDEN` for an inactive profile or a wrong role. Both re-read the active profile from the database on every request; `getStaffAccess` is memoized only within a single server render.
- The Staff profile password reset sends the link only to the verified Auth email of the current session. The address is never read from client input.
- RLS policies use `private.current_staff_role()`, `private.is_active_staff()`, and `private.is_active_admin()`. These `SECURITY DEFINER` helpers pin an empty `search_path`, read only the caller's active `staff_profiles` row, ignore JWT role claims, and are executable by `authenticated` only. The `private` schema is not exposed through the Data API.
- Deny by default: tables, sequences, and functions that migrations create in `public` get no automatic grants for `anon` or `authenticated`, and new functions are not executable by `PUBLIC`. Every migration must enable RLS, add explicit policies, and grant only the privileges it needs. `supabase/tests/rls_baseline.test.sql` fails if any `public` table lacks RLS.

## 3. Customer order access

- Generate cryptographically random per-order token (high entropy).
- Store only the token hash; return the raw token once in the order-creation response for the customer flow to use as an access proof/URL secret. Never persist or log the raw token.
- Never use order number, table code, or session ID as authorization secret.
- Table QR codes use random UUIDv4 values to reduce casual guessing, but possession of the QR URL is not proof of authorization or physical presence.
- Rate limit token routes; use constant-time hash comparison where applicable.
- Allow token revocation.
- Customer token grants access only to that single order/receipt, never other orders in same table session.

## 4. Payment security

- Verify Midtrans notification signature and transaction status.
- Never trust browser redirect as proof of payment.
- Verify delayed webhook/race states directly with provider before cancellation/expiry decisions.
- Deduplicate webhook event and provider transaction IDs.
- Idempotently transition order/payment. Phase 6 creates a kitchen ticket exactly once after payment success.
- Public payment routes require the per-order high-entropy access token and use rate limits. Realtime topic names derive from its SHA-256 hash; broadcast payloads contain no payment details and trigger an authoritative API refetch.
- Grant the server-only `service_role` only the direct table reads required by payment routes (`orders`, `dining_tables`, and `payments`); keep customer and authenticated direct writes revoked and use the payment RPCs for mutations.
- Do not log secrets, full raw tokens, or unnecessary personal/payment payloads.

## 5. Database and input security

- Use parameterized queries/Supabase query builder; validate with Zod.
- Enforce constraints at DB layer for money, quantity, statuses, uniqueness, and session invariants.
- Use atomic transaction/RPC for voucher quota, sequence generation, and payment transitions.
- Sanitize rendered user text; defend against XSS.
- Validate upload MIME/type/size; do not trust filename extension.
- Public endpoint rate limits per IP and relevant table/order token.
- Voucher validation and order creation use an atomic limit of 60 requests per minute per source IP and table code.
- Public catalog requests are limited to 60 per minute per client IP and per table code. The rate-limit key stores only a SHA-256 fingerprint; a server-only service-role client calls the atomic database limiter and session resolver. Do not expose that key in client code.
- Vercel is the trusted edge for client IP headers. Rate limiting reads Vercel's forwarded client IP header; deployments behind an additional proxy must use a trusted-proxy configuration that prevents clients from spoofing the forwarded IP. Never treat an arbitrary client-supplied forwarding header as authoritative.
- Direct client writes to menus and variant/add-on configuration are revoked; Admin mutations go through RPCs that verify the active Admin profile. Template updates use the version-checked RPC.
- Public catalog data includes only active category/menu/configuration rows. Menu image reads are public by design; image writes and deletes require an active Admin.
- Phase 3 categories/menus: `anon` and Staff have no read or write access to `categories`/`menus` yet (the public catalog read is a later task); direct PostgREST writes are denied, so all Admin changes go through Admin-checked RPCs. Uploads are checked server-side for size and a matching JPEG/PNG/WebP signature before reaching Storage, and the bucket repeats the size/MIME limits.

## 7. Release verification
- Run `supabase/tests/phase8_security_release.test.sql` against the local database after migrations. It checks RLS coverage, secure `search_path` settings, anonymous RPC access, and direct-write restrictions on critical data.
- Run E2E and concurrency checks only against localhost or an explicitly isolated staging project. Do not use production credentials or production data for tests.

## 6. Audit Log

Record important events: login/logout, menu/category changes, price changes, variant/add-on changes, template/category changes, voucher changes, table changes, hours/temporary closure, order cancellation, staff account changes. Include actor, action, timestamp, entity, before/after values where relevant. Audit Log is append-only from UI and visible only to Admin.
