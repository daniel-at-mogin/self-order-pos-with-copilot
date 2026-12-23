# Database Design

Use UUID primary keys, `timestamptz` for instants, `NUMERIC(precision,0)` or integer rupiah for money, and explicit check constraints. All timestamps are stored as UTC instants; operational calculations/display use `Asia/Jakarta`.

## 1. Core tables (recommended logical model)

### Identity
- `staff_profiles`: `id`, `auth_user_id` unique FK to `auth.users`, `name`, `email`, `role` (`ADMIN|STAFF`), `is_active`, timestamps.
  - The first ADMIN profile is created only by the one-time `private.bootstrap_first_admin(email, name)` function (executable by `postgres`/`service_role` only), which is disabled once any ADMIN profile exists.
- `audit_logs`: actor staff ID, action, entity type/id, before/after JSONB, metadata JSONB, created_at. Append-only from application UI.

### Restaurant configuration
- `dining_tables`: stable UUID, immutable random UUIDv4 `table_code`/QR identifier, `table_number` (integer 1–999), active flag, timestamps. Number unique and never reused after retirement.
  - `dining_table_numbers` registry (primary key `table_number`, `table_id`, `assigned_at`, `retired_at`) records every number ever assigned via trigger; renumbering retires the old number, so it can never be reused by any table. Deactivation does not retire a number.
  - Triggers reject `table_code`/`id` changes and hard deletes of tables and registry rows. Clients have no direct write grants; active Admins read `dining_tables` through RLS and write through `public.admin_create_dining_table(p_table_number)` / `public.admin_update_dining_table(p_id, p_table_number, p_is_active)`. These SECURITY DEFINER RPCs check `private.is_active_admin()`, raise `FORBIDDEN` (42501), `INVALID_TABLE_NUMBER` (22023), `TABLE_NOT_FOUND` (P0002), or `TABLE_NUMBER_UNAVAILABLE` (23505), and write `TABLE_CREATED`/`TABLE_UPDATED` audit rows (before/after row JSON) in the same transaction. A no-op update writes no audit row.
- `restaurant_settings`: singleton config with `timezone='Asia/Jakarta'`, one opening/closing time used every day, temporary close state/reason, updated_by. Null hours mean the schedule is not configured yet.
  - Implemented in Phase 2 as a boolean-keyed singleton (`id = true`) with `opening_time`/`closing_time` (`time`, both null or both set, different, whole minutes), `temporary_close_reason` (enum `temporary_close_reason`: `OUT_OF_STOCK`, `OPERATIONAL_ISSUE`, `EMERGENCY`, `OTHER`), `temporary_close_reason_other` (trimmed 1–200 chars, only for `OTHER`), `temporarily_closed_at`, `temporary_close_until`, `updated_by`, timestamps. Deletes are rejected by trigger.
  - A temporary close is active only while `now() < temporary_close_until`; the RPC stores the next opening time there (`private.next_opening_after(opening_time, now)`, mirrored by `getNextOpeningAt`), so the close lapses automatically without a scheduled job. Changing hours re-anchors an active close.
  - Active staff (Admin and Staff) read it through RLS; there are no client write grants. Admin writes use SECURITY DEFINER RPCs `public.admin_update_operating_hours(p_opening_time, p_closing_time)`, `public.admin_temporarily_close_restaurant(p_reason, p_reason_other)`, and `public.admin_reopen_restaurant()`, which check `private.is_active_admin()`, raise `FORBIDDEN` (42501), `INVALID_OPERATING_HOURS`/`INVALID_TEMPORARY_CLOSE_REASON` (22023), or `OPERATING_HOURS_NOT_CONFIGURED`/`ALREADY_TEMPORARILY_CLOSED`/`NOT_TEMPORARILY_CLOSED` (55000), and write `OPERATING_HOURS_UPDATED`/`RESTAURANT_TEMPORARILY_CLOSED`/`RESTAURANT_REOPENED` audit rows (entity `restaurant_settings`, before/after row JSON) in the same transaction.
- `restaurant_public_status`: sanitized, trigger-maintained projection of public opening/temporary-closure fields. It contains no staff identifiers and is published to Realtime for the customer catalog.
  - Implemented in Phase 2 with `opening_time`, `closing_time`, `temporary_close_reason`, `temporary_close_reason_other`, `temporary_close_until`, `updated_at` (no `updated_by`/`temporarily_closed_at`). Kept in sync by an `AFTER INSERT OR UPDATE` trigger on `restaurant_settings`; `anon` and `authenticated` may only `SELECT`; it is in the `supabase_realtime` publication.
- `catalog_change_notices`: a sanitized revision counter published to Realtime; catalog mutations increment it so public clients can refetch only currently visible rows without receiving inactive record payloads.
- `api_rate_limits`: short-lived request counters keyed by SHA-256 fingerprints; table access is restricted to a server-only atomic rate-limit RPC.
- `table_sessions`: table_id, started_at, expires_at, closed_at, status. Enforce at most one active session per table with partial unique index. Initial expiry is 60 minutes; only valid order/payment activity may extend it.
- `audit_logs`: append-only administrative event records; Phase 2 writes settings and table mutations, while the UI is planned for Phase 7. Implemented with nullable `actor_staff_id` (FK `staff_profiles`, restrict), `action` (`UPPER_SNAKE`), `entity_type` (`lower_snake`), `entity_id`, `before`/`after`/`metadata` JSONB, `created_at`; indexed by `created_at` and `(entity_type, entity_id)`. A trigger rejects updates/deletes, and clients have no grants until the Phase 7 read UI.
- Phase 7 Admin cancellation, Staff account changes, and successful login/logout events append audit records. Admin cancellation updates the order, payment attempts, voucher reservation, and audit log in one RPC transaction.
- Phase 7 analytics are exposed through bounded, Admin-checked aggregate RPCs; source orders are filtered by `operational_date` and paid status.

### Catalog
- `categories`: name, sort_order, is_active, timestamps.
  - Implemented in Phase 3: `name` trimmed 1–50 chars with a unique `lower(name)` index; `sort_order` ≥ 1 and unique (deferrable). `id`/`created_at` are immutable by trigger; `updated_at` is maintained by trigger.
- `menus`: category_id, name, description, price, image_path, is_active, sort_order, timestamps.
  - Implemented in Phase 3: `category_id` FK (restrict); `name` trimmed 1–100 chars (not unique); `description` null or trimmed 1–500 chars; `price` integer 1–99,999,999 (Rupiah); `image_path` null or `menus/<id>/<uuid>.(jpg|png|webp)`; `(category_id, sort_order)` unique (deferrable); index `(category_id, is_active, sort_order)`. A menu's `is_active` is independent of its category's.
  - Active Admins read both tables through RLS; there are no client write grants. Writes go through SECURITY DEFINER RPCs that check the active Admin: `admin_create_category`, `admin_update_category`, `admin_delete_category`, `admin_reorder_categories(p_ids)`, `admin_create_menu`, `admin_update_menu`, `admin_delete_menu`, `admin_reorder_menus(p_category_id, p_ids)`, and `admin_set_menu_image(p_id, p_image_path)` (returns the previous path; `null` removes the photo). They raise `FORBIDDEN` (42501), `VALIDATION_ERROR` (22023), `CATEGORY_NOT_FOUND`/`MENU_NOT_FOUND` (P0002), `CATEGORY_NAME_TAKEN` (23505), `CATEGORY_HAS_MENUS`/`REORDER_MISMATCH` (55000), or `CATEGORY_HAS_HISTORY`/`MENU_HAS_HISTORY` (23503, foreign-key history), and write the matching audit row (entity `category`/`menu`) in the same transaction. Reorders lock the affected rows and require the complete current id set.
- `menu_variant_groups`: menu_id, name, required, selection_type (single), sort_order.
- `menu_variant_options`: group_id, name, pricing_mode (`ADJUSTMENT|OVERRIDE`), price_value, is_active, sort_order.
- `menu_addon_groups`: menu_id, name, required, min_select, max_select, sort_order.
- `menu_addon_options`: group_id, name, unit_price, is_active, sort_order.

### Templates
- `template_categories`: name, sort_order, created_by, updated_by, timestamps.
- `option_templates`: name, nullable category_id, configuration JSONB with schema version, created_by, updated_by, version integer, timestamps.
- Built-in templates live in frontend configuration and are immutable.
- At most one variant group per menu may contain `OVERRIDE` options. Selecting one replaces the base price; adjustments in other selected groups are added.
- No FK from menu configuration to template. Applying a template copies values into menu-owned groups/options.

### Vouchers
- `vouchers`: unique normalized `code` (trim + uppercase), name, discount_type (`PERCENT|FIXED`), discount_value, min_transaction, max_discount nullable, quota nullable, used_count, inclusive `starts_on`/`ends_on` calendar dates, daily `starts_time`/`ends_time` in WIB, is_active, actor IDs, timestamps. Daily time windows may cross midnight; start is inclusive and end is exclusive.
- `voucher_category_scopes`: voucher_id/category_id.
- `voucher_reservations`: voucher_id/order_id unique, reserved_until, status (`RESERVED|CONSUMED|RELEASED`), timestamps. An elapsed `reserved_until` does not release quota by itself; order/payment state must first be verified.
- `voucher_redemptions`: voucher_id/order_id unique, redeemed_at, discount_snapshot.

### Orders and payments
- `operational_sequences`: operational_date primary key, last_sequence.
- `operational_sequences`: operational_date primary key, last_sequence; update and order insertion occur in one transaction.
- `orders`: order_number unique (`ORD-DDMMYYNNN`, sequence expands above 999), unique `(session_id, idempotency_key)`, table_id, table_number_snapshot, session_id, customer_name nullable, receipt_email nullable, order_notes, order_status, payment_status, subtotal, discount_amount, total_amount, voucher_id nullable, voucher_snapshot JSONB, unique SHA-256 `access_token_hash`, `access_token_revoked_at`, operational_date, created_at, expires_at, paid_at, cancelled_at, cancellation_reason. Phase 4 creates orders with `PENDING_PAYMENT` and a 15-minute deadline. The customer creates and retains the idempotency key and raw high-entropy access token for retry; only the token hash is stored server-side.
- `order_items`: order_id, menu_id nullable, menu_name_snapshot, category_name_snapshot, menu_description_snapshot, base_price_snapshot, unit_price_snapshot, quantity, item_note, variant_snapshot JSONB, addon_snapshot JSONB, line_total.
- Checkout locks the active menu/category rows while snapshotting. Variant/add-on configuration writes lock the parent menu so checkout cannot mix catalog versions during concurrent Admin edits.
- `payments`: order_id, attempt_number, provider (`MIDTRANS`), provider_order_id, provider_transaction_id, method (`QRIS`), status, amount, qr_url, expires_at, paid_at, provider_response_safe JSONB, idempotency_key, timestamps. Provider order ID, transaction ID, attempt number per order, and idempotency key per order are unique.
- `payment_webhook_events`: provider, event_key unique, payload_hash, received_at, processed_at, processing_status, safe_error. Raw notification payload and credentials are not stored.

### Kitchen and receipt
- `kitchen_tickets`: order_id unique, paid_at, operational_date, immutable ticket_payload_snapshot JSONB, archive_after, archived_at, created_at. The archive deadline is derived from the configured daily closing time when payment succeeds; Staff queue/history reads idempotently archive due tickets and clear their read markers.
- `kitchen_ticket_reads`: ticket_id, staff_profile_id, first_viewed_at; unique(ticket_id, staff_profile_id). Per-account BARU marker.
- `receipts`: order_id unique, email_status (`NOT_REQUESTED|PENDING|SENDING|SENT|FAILED`), checkout email nullable, attempt/claim metadata, one automatic-attempt marker, email_sent_at, last_email_error, created_at. A missing checkout email stays `NOT_REQUESTED`; a failed email can be manually retried to the same address. The per-order customer access token is stored only as `orders.access_token_hash`; do not create a second receipt token hash.
- No production `print_jobs` in V1. Do not implement physical printer pipeline.

## 2. Status model

Keep order and payment status separate.

Suggested order status:
- `PENDING_PAYMENT`
- `PAID`
- `CANCELLED`
- `EXPIRED`

Suggested payment attempt status:
- `PENDING`
- `PAID`
- `FAILED`
- `EXPIRED`
- `CANCELLED`

Do not introduce kitchen preparation statuses in V1. A kitchen ticket exists only after successful payment; payment processing updates order/payment atomically, and Phase 6 creates the ticket idempotently.

## 3. Snapshot requirements

Order item snapshots must preserve menu name, category name, base/unit price, chosen variants, chosen add-ons, quantity, item note, and calculated line total. Order snapshot also preserves table number, voucher code/name/rule/discount, order note, totals, payment method and payment details. Historical views must not depend on current menu/category/template records.

## 4. Critical constraints and indexes

- Unique order number.
- Unique stable table code; table number unique and retired numbers never reused by service rule.
- Partial unique active session per table.
- Unique receipt/order; unique access token hash.
- Unique voucher reservation per order; unique redemption per order.
- Unique kitchen ticket per order.
- Unique staff read marker per ticket/account.
- Index orders by `operational_date`, `created_at`, `paid_at`, `order_number`, `table_id`.
- Index tickets by `operational_date`, `paid_at`.
- Index menus by `category_id`, `is_active`, `sort_order`.
- Index voucher code and validity.
- Index audit log by created_at and entity.

## 5. Implementation notes

This is a logical target model, not a substitute for reviewed SQL migrations. Choose exact enum/check constraints, delete behavior, generated columns, and RPC signatures during migration authoring. Prefer restrictive FK behavior for historical entities; use soft deactivation where history exists. Store token hashes, not raw customer access tokens.

Phase 3 stores menu images in the public `menu-images` Storage bucket (2 MB maximum; JPEG, PNG, WebP). Public object URLs support the unauthenticated catalog; no broad Storage object-list policy is granted. Storage write/delete policies require an active Admin. The catalog tables and sanitized revision/status projections publish changes through Supabase Realtime.
