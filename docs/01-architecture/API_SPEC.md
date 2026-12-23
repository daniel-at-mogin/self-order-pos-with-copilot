# API Specification (Logical Contract)

All routes are versioned under `/api/v1`. Exact DTOs should be typed and validated with Zod. Use consistent response envelope:

```json
{ "status": "success", "message": "...", "data": {} }
```

Errors use appropriate HTTP status and stable error codes; never leak provider secrets or stack traces.

## Public customer endpoints

- `GET /tables/{tableCode}/catalog` — resolve active table/session context and return active categories, a server-filtered page of active menus and their variant/add-on config, operating status, and `{ page, pageSize, totalItems, totalPages }` pagination metadata. Optional `search` matches menu name/description case-insensitively; `category` accepts an active category UUID; `page` is 1-based with a page size of 12. Repeated `retainMenuId` values may request active cart/selected-menu snapshots separately from the visible page so pagination does not invalidate cart state. A `sessionId` query parameter validates the existing browsing session during catalog refresh; expired sessions return `409 SESSION_EXPIRED` and are not silently replaced. Query parameters are validated and catalog reads remain subject to anonymous RLS. Do not expose internal staff data.
- `POST /sessions/{sessionId}/orders` — body: `tableCode`, customer-generated `idempotencyKey` and `accessToken`, `items` (`menuId`, `quantity`, `note`, `variantSelections`, `addonSelections`), optional `voucherCode`, `customerName`, `receiptEmail`, and `orderNotes`. Validate session, hours, menu/category state, current prices/configuration, and voucher; calculate immutable snapshots and create a `PENDING_PAYMENT` order with a 15-minute deadline atomically. Retrying the same key and token returns the existing order. Store only the access token's SHA-256 hash.
- `POST /orders/{orderId}/payment-attempts` — body: `tableCode`, `accessToken`, and client-generated `idempotencyKey`. Create/reuse a server-validated Midtrans QRIS attempt while the order remains payable. Return only the QR image URL, amount-derived order context, and safe status.
- `GET /orders/{orderId}/payment-status` — provide the order token in `Authorization: Bearer …`; return order/payment status and QR URL after constant-time token-hash comparison. The UUID alone never grants access, and the token is kept out of the URL.
- `POST /orders/{orderId}/cancel` — body: `tableCode` and `accessToken`. Verify current provider status, request provider cancellation while pending, verify again, then atomically cancel only if unpaid. A confirmed payment wins the race.
- `GET /receipt/{token}` — token-protected receipt/confirmation.
- `POST /receipt/{token}/email` — manually retry a failed webhook-triggered email to the address saved at checkout; no request body or recipient changes. If checkout had no email, return a conflict and do not send.
- `GET /receipt/{token}/pdf` — generate/download receipt PDF.
- `POST /vouchers/validate` — body: `tableCode`, `sessionId`, normalized `code`, and current cart `items`. Recompute current prices and eligible category subtotal; return `{ valid, reason?, eligibleSubtotal?, discountAmount?, totalAmount? }`. Authoritative revalidation occurs during atomic order creation.

## Provider webhook

- `POST /webhooks/midtrans` — verify notification signature, refetch authoritative provider status, deduplicate the event, verify amount and transaction IDs, then atomically update payment/order and consume/release voucher reservation. Kitchen ticket creation and receipt email dispatch belong to Phase 6.

## Staff endpoints

- `GET /staff/kitchen/queue` — active tickets FIFO, with per-account read state; reconcile overdue archive records before returning the queue.
- `GET /staff/kitchen/history` — search/filter operational date/table/order number, server-side pagination 20.
- `GET /staff/kitchen/tickets/{ticketId}` — read-only detail.
- `POST /staff/kitchen/tickets/{ticketId}/read` — persist per-staff viewed marker; this changes read marker only, not order/ticket status.
- `GET /staff/orders` and `GET /staff/orders/{orderId}` — read-only operational transaction/order details.
- `GET /staff/profile` — current profile.
- `POST /staff/profile/password-reset` — initiate Supabase Auth reset flow if needed.

## Admin endpoints

- CRUD `/admin/categories`, `/admin/menus`, `/admin/tables`, `/admin/vouchers`, `/admin/staff`. Voucher fields: normalized code, name, discount type/value, minimum transaction, optional cap/quota, inclusive calendar dates, daily WIB times, active status, and category scopes. Voucher create/update/delete and audit entry are atomic.
- `PATCH /admin/categories/reorder` and `PATCH /admin/menus/reorder` persist manual ordering.
- `POST /admin/menus/image` validates and uploads a menu photo; menu endpoints include image path, sort order, active status, and variant/add-on config.
- Template endpoints: list/create/update/delete, duplicate, template category CRUD, save-from-menu, preview in Admin UI, and apply to a menu with `REPLACE_ALL` or `REPLACE_BY_TYPE`. Update uses `version` for optimistic locking.
- `GET/PUT /admin/settings/operating-hours`.
- `POST /admin/restaurant/temporary-close`; `POST /admin/restaurant/reopen`.
- `GET /admin/transactions` and `GET /admin/transactions/{orderId}` — read-only order/payment data for all payment statuses; supports order number search, operational date range, status filter, and server-side pagination.
- `POST /admin/orders/{id}/cancel` — unpaid only. Body: `reasonCode` (`CUSTOMER_REQUEST|DUPLICATE_ORDER|ITEM_UNAVAILABLE|OPERATIONAL_ISSUE|OTHER`) and optional `reasonOther`, required only for `OTHER`. Verify Midtrans status, cancel pending provider payment, verify again, then atomically update order/payment/voucher reservation and write audit.
- `GET /admin/staff` — list accounts without Auth credentials.
- `POST /admin/staff` — invite by email with `{ email, name, role }`; invited user sets their password through Supabase Auth.
- `PATCH /admin/staff/{profileId}` — update `{ name, role, isActive }`; cannot change own role/status or deactivate the last active Admin.
- `GET /admin/audit-logs` — read-only, paginated, date/action-filtered audit events.
- `GET /admin/analytics/summary`, `/sales-chart`, `/top-menus`, `/payment-methods`.
- `GET /admin/audit-logs`.
- `GET /admin/tables/qr-pdf` and individual QR download.

### Tables (implemented in Phase 2)

All routes require an active Admin (401 `UNAUTHENTICATED`, 403 `FORBIDDEN`) and respond with `Cache-Control: private, no-store`. Table DTO: `{ id, tableCode, tableNumber, label, isActive, orderUrl, createdAt, updatedAt }`, where `orderUrl` is `<APP_BASE_URL>/order/<tableCode>` and `label` is `Meja NN`.

- `GET /admin/tables` — `{ tables: TableDto[] }` ordered by table number.
- `POST /admin/tables` — body `{ tableNumber }` (integer 1–999; unknown fields such as `tableCode` are rejected). `201 { table }`. The server generates the permanent UUIDv4 `tableCode`.
- `PATCH /admin/tables/{id}` — body `{ tableNumber?, isActive? }` (at least one). `200 { table }`. Renumbering keeps the `tableCode`; the old number is retired and can never be reused. There is no delete endpoint.
- `GET /admin/tables/{id}/qr` — PNG of the order URL for an active table (`qr-meja-NN.png`); `409 TABLE_INACTIVE` for inactive tables.
- `GET /admin/tables/qr-pdf` — A4 PDF with one page per active table (`qr-meja.pdf`); `409 NO_ACTIVE_TABLES` when none are active.
- Errors: `422 VALIDATION_ERROR` (invalid body/number/id, malformed JSON), `404 TABLE_NOT_FOUND`, `409 TABLE_NUMBER_UNAVAILABLE` (number in use or retired), `500 INTERNAL_ERROR`. Each create/update writes a `TABLE_CREATED`/`TABLE_UPDATED` audit entry in the same transaction.

### Operating hours and temporary close (implemented in Phase 2)

All routes require an active Admin, return `Cache-Control: private, no-store`, and use the standard envelope. Each returns `RestaurantSettingsDto`: `{ timezone, openingTime, closingTime, status, updatedAt }` where times are `HH:MM` (WIB) or `null` when not configured, and `status` is `{ code: OPEN | TEMPORARILY_CLOSED | OUTSIDE_HOURS, label, canOrder, temporaryClose: { reasonCode, reasonOther, reasonLabel, closedAt, until } | null, nextOpeningAt }`.

- `GET /admin/settings/operating-hours` — current settings and computed status. Unconfigured hours resolve to `OUTSIDE_HOURS` with `nextOpeningAt: null`.
- `PUT /admin/settings/operating-hours` — body `{ openingTime, closingTime }` (`HH:MM`, must differ; closing earlier than opening means overnight). Applies immediately; an active temporary close is re-anchored to the next opening under the new hours. Unchanged hours write no audit row.
- `POST /admin/restaurant/temporary-close` — body `{ reasonCode, reasonOther? }` with `reasonCode` in `OUT_OF_STOCK | OPERATIONAL_ISSUE | EMERGENCY | OTHER`; `reasonOther` (trimmed, 1–200 chars) is required for `OTHER` and rejected otherwise. The close lasts until the next opening time and then lapses automatically.
- `POST /admin/restaurant/reopen` — no body; the UI asks for confirmation first. Ordering resumes only if within regular hours.
- Errors: `422 VALIDATION_ERROR`, `409 OPERATING_HOURS_NOT_CONFIGURED` (close before hours are set), `409 ALREADY_TEMPORARILY_CLOSED`, `409 NOT_TEMPORARILY_CLOSED` (reopen while not closed, including after the close has lapsed), `500 INTERNAL_ERROR`. Audit actions: `OPERATING_HOURS_UPDATED`, `RESTAURANT_TEMPORARILY_CLOSED`, `RESTAURANT_REOPENED` (entity `restaurant_settings`).
- Customers read the sanitized `restaurant_public_status` row (anon RLS + Realtime); the Phase 3 catalog resolves it with the same `resolveRestaurantStatus` used here.

### Categories and menus (implemented in Phase 3)

All routes require an active Admin (401 `UNAUTHENTICATED`, 403 `FORBIDDEN`), return `Cache-Control: private, no-store`, and put the result directly in `data`. Bodies are strict JSON objects; unknown fields are rejected.

- `CategoryDto`: `{ id, name, sortOrder, isActive, menuCount, createdAt, updatedAt }`.
- `MenuDto`: `{ id, categoryId, name, description, price, imagePath, imageUrl, isActive, sortOrder, createdAt, updatedAt }`. `price` is an integer Rupiah amount; `imageUrl` is the public `menu-images` object URL or `null`.
- `GET /admin/categories` — `CategoryDto[]` ordered by `sortOrder`.
- `POST /admin/categories` — `{ name }` (trimmed, 1–50 chars, unique case-insensitively). `201 CategoryDto`, appended at the end of the order.
- `PATCH /admin/categories/{id}` — `{ name?, isActive? }` (at least one). Deactivating a category does not change its menus' own `isActive` values.
- `DELETE /admin/categories/{id}` — only an empty category with no order history; returns `{ id }`.
- `PATCH /admin/categories/reorder` — `{ ids }` with every category id exactly once; returns the reordered `CategoryDto[]` (`sortOrder` 1..n).
- `GET /admin/menus?categoryId=` — `MenuDto[]` for one category ordered by `sortOrder` (all menus when omitted).
- `POST /admin/menus` — `{ categoryId, name, description?, price }`: name trimmed 1–100 chars (not unique), description trimmed ≤ 500 chars (blank stores `null`), price integer 1–99,999,999. `201 MenuDto`, appended at the end of its category.
- `GET /admin/menus/{id}`, `PATCH /admin/menus/{id}` — `{ categoryId?, name?, description?, price?, isActive? }` (at least one). Moving to another category appends the menu to the end of the target category.
- `DELETE /admin/menus/{id}` — only a menu with no order history; also removes its photo object. Returns `{ id }`.
- `PATCH /admin/menus/reorder` — `{ categoryId, ids }` with every menu of that category exactly once; returns the category's reordered `MenuDto[]`.
- `POST /admin/menus/image` — `multipart/form-data` with `menuId` and `file`. JPEG, PNG, or WebP up to 2 MB; the declared type must match the file signature (SVG and spoofed files are rejected). Stores `menus/<menuId>/<uuid>.<ext>`, updates the menu, then deletes the previous object. If the database update fails the new object is removed and the old photo is kept. Returns `MenuDto`.
- `DELETE /admin/menus/{id}/image` — clears the photo and deletes the object. Returns `MenuDto`.
- Errors: `422 VALIDATION_ERROR`, `422 IMAGE_TOO_LARGE`, `422 UNSUPPORTED_IMAGE_TYPE`, `404 CATEGORY_NOT_FOUND`, `404 MENU_NOT_FOUND`, `409 CATEGORY_NAME_TAKEN`, `409 CATEGORY_HAS_MENUS`, `409 CATEGORY_HAS_HISTORY`, `409 MENU_HAS_HISTORY`, `409 REORDER_MISMATCH` (stale or incomplete id list), `500 INTERNAL_ERROR`.
- Audit actions (same transaction as the change): `CATEGORY_CREATED`, `CATEGORY_UPDATED`, `CATEGORY_DELETED`, `CATEGORY_REORDERED`, `MENU_CREATED`, `MENU_UPDATED`, `MENU_DELETED`, `MENU_REORDERED`, `MENU_IMAGE_UPDATED`, `MENU_IMAGE_REMOVED`. No-op updates write no audit row.
- The public table catalog and `catalog_change_notices` Realtime revisions are a later Phase 3 task.

## API behavior

- Validate all request bodies, params, and query strings.
- Server computes all monetary totals.
- Use pagination cursors or page/limit with bounded max; history default 20.
- Analytics functions accept an inclusive `from`/`to` operational date range bounded to 367 calendar dates. Metrics include paid orders only. Sales chart granularity is hourly for today/yesterday, daily for 7/30-day and custom ranges through 31 days, and weekly for longer custom ranges.
- Use idempotency keys for order/payment creation where appropriate.
- Customer payment state is broadcast on an order-token-derived Realtime topic; the payload is only a change notice. Clients refetch the token-protected status endpoint. Poll every 5 seconds when Realtime is unavailable and continue reconciliation at the order expiry deadline.
- Rate limit public table/catalog/order/receipt endpoints.
- Voucher validation and order creation are limited to 60 requests per minute by source IP and table code. They use separate counters from catalog reads.
- Catalog requests are limited to 60 requests per minute for both the source IP and table code; excess requests receive `429 RATE_LIMITED` with `Retry-After`.
- Return 401 unauthenticated, 403 unauthorized/inactive, 404 non-disclosing for inaccessible token resources, 409 business conflict, 422 validation failure, 429 rate limited.
- Realtime changes should not be implemented as unauthenticated write endpoints.
