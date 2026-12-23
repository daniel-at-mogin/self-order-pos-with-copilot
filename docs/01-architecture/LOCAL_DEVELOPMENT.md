# Local Development Environment

## 1. Purpose

Dokumen ini menjelaskan standar environment pengembangan lokal QR Restaurant Ordering System V1. Tujuannya agar developer dapat menjalankan aplikasi dan layanan Supabase secara lokal tanpa bergantung pada database production.

## 2. Agreed setup

- Container runtime: Docker Desktop.
- Local Supabase: Supabase CLI.
- Database: PostgreSQL yang dijalankan oleh local Supabase stack.
- Auth, Storage, Realtime, dan Supabase API: layanan lokal yang dikelola Supabase CLI.
- Database schema changes: Supabase SQL migrations.
- Production backend services: hosted Supabase.
- Application deployment: Vercel.

Supabase CLI mengelola container local stack. Jangan membuat container duplikat untuk layanan Supabase yang sama melalui Docker Compose kecuali ada kebutuhan teknis yang disetujui. Docker Desktop harus berjalan sebelum local stack dinyalakan.

## 3. Prerequisites

Install dan siapkan: 

1. Node.js 24 (lihat `.nvmrc` dan `engines` di `package.json`).
2. npm 11.13.0 (ditetapkan melalui `packageManager` di `package.json`).
3. Docker Desktop, dalam keadaan running.
4. Supabase CLI, dipasang sebagai dev dependency proyek dengan `npm ci`.

## 4. Initialize and start Supabase

Gunakan konfigurasi yang sudah ada di [supabase/config.jsonc](../../supabase/config.jsonc). Dari root proyek, pasang dependency dan jalankan local stack:

```bash
npm ci
npx --no-install supabase start
```

Perintah pertama dapat mengunduh image yang dibutuhkan dan memerlukan koneksi internet. Setelah stack berjalan, lihat URL dan key lokal dengan:

```bash
npx --no-install supabase status
```

Untuk menghentikan stack:

```bash
npx --no-install supabase stop --project-id self-order-pos-with-copilot
```

Konfigurasi proyek menggunakan API di `54321`, PostgreSQL di `54322`, Studio di `54323`, dan Mailpit di `54324`. Jika port sudah dipakai, identifikasi prosesnya sebelum menjalankan stack. Output status dapat memuat kredensial lokal; jangan salin output tersebut ke log, chat, atau commit.

## 5. Environment variables

Buat `.env.local` untuk aplikasi Next.js. Gunakan URL dan public anon/publishable key dari local Supabase CLI. Contoh nama variabel (sesuaikan dengan implementasi client/server di proyek):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<local-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<local-service-role-key>
APP_BASE_URL=http://localhost:3000
RESEND_API_KEY=<resend-development-key>
RESEND_FROM_EMAIL=<verified-sender-address>
MIDTRANS_SERVER_KEY=<midtrans-sandbox-server-key>
MIDTRANS_SIGNATURE_SECRET_KEY=<midtrans-sandbox-signature-secret-key>
MIDTRANS_IS_PRODUCTION=false
```

Ketentuan keamanan:

- Nilai di atas hanya contoh nama dan URL; gunakan key dari status stack lokal. Untuk `SUPABASE_SERVICE_ROLE_KEY`, gunakan key lokal berhak akses server, bukan key public.
- Service-role/secret key hanya boleh digunakan di server dan tidak boleh memiliki prefix `NEXT_PUBLIC_`.
- `APP_BASE_URL` adalah origin publik aplikasi (tanpa path, `http`/`https`) yang dipakai server untuk membangun URL QR meja `<APP_BASE_URL>/order/<tableCode>`. Untuk lokal gunakan `http://localhost:3000`; staging/production wajib memakai hostname deployment masing-masing karena QR yang sudah dicetak menyimpan URL ini.
- `RESEND_API_KEY` dan `RESEND_FROM_EMAIL` hanya digunakan server-side untuk integrasi email struk.
- `MIDTRANS_SERVER_KEY` dan `MIDTRANS_SIGNATURE_SECRET_KEY` hanya digunakan server-side. Gunakan Server Key Sandbox untuk panggilan API Midtrans dan Signature Secret Key Sandbox untuk verifikasi notifikasi; `MIDTRANS_IS_PRODUCTION` tetap `false`.
- Pengujian transaksi sandbox dapat ditunda sampai credential sandbox tersedia; automated tests dan SQL smoke test lokal tidak menghubungi provider.
- Jangan commit `.env.local`, key, token, atau secret ke Git.
- Jangan pernah menggunakan credential production untuk pengembangan lokal.

Gunakan `getPublicEnv()` dari `src/lib/env.ts` untuk konfigurasi publik. Gunakan
`getServerEnv()` dari `src/lib/env.server.ts` hanya di kode server. Validasi
dilakukan saat helper dipanggil; pesan kesalahan menyebut nama variabel yang
invalid, bukan nilainya. Konfigurasi Midtrans dan Resend tetap opsional pada
fase ini.

## 6. Database migrations and seed data

Buat migration baru:

```bash
npx --no-install supabase migration new <migration_name>
```

Simpan perubahan schema sebagai SQL migration di `supabase/migrations/`. Jangan mengandalkan perubahan manual di Studio sebagai satu-satunya catatan perubahan database.

Pada stack lokal yang sudah berjalan, lihat migration yang tertunda, terapkan, lalu konfirmasi statusnya:

```bash
npx --no-install supabase migration list
npx --no-install supabase migration up
npx --no-install supabase migration list
```

CLI versi yang dipasang menargetkan database lokal secara default untuk kedua perintah ini. Jangan tambahkan `--remote` ke alur lokal, dan jangan gunakan `db reset` untuk menerapkan migration yang tertunda. Migration yang sudah diterapkan harus tetap tidak berubah; buat migration baru untuk perbaikan. PostgreSQL lokal menggunakan versi mayor 17; verifikasi kesesuaian versi mayor dengan target hosted sebelum deployment.

Belum ada seed pada tahap ini. Saat seed diperlukan, aktifkan melalui konfigurasi lokal dan gunakan data sintetis yang aman dijalankan ulang, tanpa data pribadi atau kredensial production.

Database tests (pgTAP) live in `supabase/tests/`. With the local stack running and migrations applied, run them against the local database:

```bash
npx --no-install supabase test db
```

New tables and functions in `public` get no automatic `anon`/`authenticated` grants (RLS baseline migration). In each new migration, enable RLS, write policies (use `private.is_active_staff()` / `private.is_active_admin()` for Staff/Admin access), and add explicit `grant` statements; otherwise client queries fail with `permission denied`.

After a schema migration, regenerate the typed client definitions:

```bash
npx --no-install supabase gen types typescript --local > src/lib/supabase/database.types.ts
npm run format
```

### First Admin account

Public Auth signup is disabled. The first Admin is created with the one-time database function `private.bootstrap_first_admin(email, name)` (migration `bootstrap_first_admin`). It never creates Auth users or handles passwords. Do not put passwords or service-role credentials in migrations, seed files, or scripts.

1. In local Supabase Studio (`http://127.0.0.1:54323`) open **Authentication → Users → Invite user** and invite a local test email. Open the invitation in Mailpit (`http://127.0.0.1:54324`) and set the password through the link.
2. In the Studio SQL editor run:

   ```sql
   select private.bootstrap_first_admin('<local-test-admin-email>', 'Local Admin');
   ```

The function normalizes the email (`lower(btrim(...))`), trims the name, links the matching `auth.users` row, and returns the new profile id. It fails when the name or email is blank, when no Auth user has that email, when that user already has a profile, or when **any** ADMIN profile already exists (active or inactive). Once the first Admin exists the bootstrap is permanently disabled; subsequent Staff/Admin accounts must be provisioned by the authorized server-side Admin flow. Only `postgres` (SQL editor) and `service_role` can execute it; it is not exposed through the Data API to `anon` or `authenticated`.

A signed-in user without a profile, or whose profile has `is_active = false`, sees an "Akses ditolak" page on protected pages. Browser sessions can only read their own profile; they cannot insert, update, or delete profiles.

## 7. Run the application

Setelah local Supabase aktif dan `.env.local` disiapkan:

```bash
# Install dependencies menggunakan package manager proyek
# Lalu jalankan Next.js development server
npm run dev
```

Gunakan script yang benar-benar tersedia di `package.json`; jangan mengasumsikan nama script jika belum didefinisikan.

### Staff authentication (local)

- Open the app at `http://127.0.0.1:3000`, which matches `auth.site_url`. Staff sign in at `/login`; signed-out requests to protected pages (`/account`, `/admin/*`, `/staff/*`) are redirected to `/login?next=...`. After login, `/account` sends Admin users to `/admin` and Staff users to `/staff`.
- Signed-in staff can request a password reset link from `/staff/profile`. It is sent to the account's own Auth email and appears in Mailpit.
- Public signup is disabled. Create local test users through local Supabase Studio (see [First Admin account](#first-admin-account)).
- Password reset emails are captured by local Mailpit (`http://127.0.0.1:54324`), not delivered externally. Local `auth.rate_limit.email_sent` allows 2 emails per hour.
- Reset links use the PKCE flow through `/auth/callback`. Open the link in the same browser that requested it; other browsers get the "invalid or expired link" page. `auth.additional_redirect_urls` allow-lists the callback for `127.0.0.1` and `localhost` on port 3000.
- `auth.sessions.timebox` is `168h` (7 days) locally. Hosted projects must configure the same session limit in the Supabase dashboard; time-boxed sessions require a paid plan.

## 8. Code formatting

Format source code dan konfigurasi proyek dengan:

```bash
npm run format
```

Periksa format tanpa mengubah file dengan:

```bash
npm run format:check
```

Script `prebuild` menjalankan pemeriksaan format sebelum `npm run build`. Vercel harus menggunakan `npm run build` sebagai Build Command agar pemeriksaan ini berjalan.

Jalankan `npm run lint`, `npm run typecheck`, `npm run test:run`, dan
`npm run build` sebelum menyiapkan commit. Untuk log terstruktur, gunakan nama
event tetap dan ID korelasi yang dibuat server bila tersedia. Jangan masukkan
nilai environment, token, exception mentah, atau payload provider ke nama
event maupun ID. Gunakan kode stabil dan pesan yang aman untuk pengguna saat
membuat error envelope.

## 9. Local, staging, and production separation

| Environment | Application | Supabase | Purpose |
|---|---|---|---|
| Local | Local Next.js dev server | Local Supabase via Docker + CLI | Daily development and automated tests |
| Staging | Staging deployment | Separate staging Supabase project | Integration/UAT before release |
| Production | Vercel | Hosted production Supabase project | Live restaurant operations |

Local and staging must not share production credentials or production data. Keep hosted application variables in the corresponding Vercel environment: staging uses only staging Supabase credentials; production uses only production credentials. Confirm the hosted project identity before applying reviewed migrations. Do not link or apply migrations to a hosted project as part of local development. Follow the [release runbook](RELEASE_RUNBOOK.md) for staging verification and separately authorized production releases.

## 10. Troubleshooting checklist

- Docker Desktop is running and has enough allocated resources.
- `npx --no-install supabase status` reports the expected services.
- Ports configured in `supabase/config.jsonc` are not occupied by another process.
- `.env.local` points to local Supabase, not production.
- `npx --no-install supabase migration list` shows the expected local migration history.
- If the stack is unhealthy, inspect local service status and Docker container logs without sharing credentials. Do not delete volumes or reset data to troubleshoot a startup failure.

## 11. Non-goals and boundaries

- This decision does not mean Supabase must be self-hosted in production. Production V1 uses hosted Supabase.
- Docker Desktop is the local container runtime; Supabase CLI manages the Supabase local stack.
- Do not add a separate Express backend or a manually assembled Supabase Docker Compose stack for V1; the agreed application architecture uses Next.js Route Handlers and Supabase CLI.

## 12. Phase 8 local release checks

Install the Playwright browser once:

```bash
npx playwright install chromium
```

Run customer E2E tests and optional local role tests:

```bash
npm run test:e2e
```

The E2E config accepts only loopback application and Supabase URLs. It clears Midtrans and Resend credentials from the test server. For Admin/Staff checks, create dedicated users in local Supabase and provide their credentials through the four `E2E_*` process environment variables listed in `TESTING.md`; do not use hosted accounts.

With the local app running on port 3100, run the bounded catalog concurrency check:

```bash
E2E_TABLE_CODE=<active-local-table-uuidv4> npm run test:load
```

The load script sends at most 30 requests in parallel and rejects any target that is not localhost. It may create/join one active table session in the local database.

Run SQL policy and migration tests against the local stack after applying migrations:

```bash
npx supabase test db
```

These tests use transactions with rollback; do not substitute production Supabase credentials or run destructive reset commands against a hosted project.
