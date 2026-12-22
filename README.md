# QR Restaurant Ordering System V1

This is a self-service ordering system for a single-outlet restaurant that starts by scanning a table QR code. Customers can browse the menu, build an order, apply a voucher, pay with Midtrans QRIS, and open their confirmation or receipt using an order-specific token.

The project documentation defines the product scope, business rules, architecture, user journeys, UI specifications, and implementation plan.

## Product Goals

- Let customers place and pay for orders without creating an account.
- Add orders to the kitchen queue only after payment is verified.
- Preserve immutable order and transaction snapshots when menu or price information changes.
- Give Admin users control over the catalog, tables, vouchers, staff, operations, transactions, reports, and audit history.
- Give Staff users read-only access to the kitchen queue and operational data.

## Implementation Status

The project is in **Phase 0 — Foundation**. The Next.js scaffold is in place; see the [progress tracker](docs/03-implementation/PROGRESS.md) for verification and remaining work.

The planned phase sequence is:

| Phase | Scope |
|---|---|
| 0 | Next.js foundation, Supabase, tooling, and observability |
| 1 | Authentication, roles, and navigation shell |
| 2 | Restaurant settings, tables, and table sessions |
| 3 | Catalog and customer journey |
| 4 | Vouchers and order creation |
| 5 | QRIS payments |
| 6 | Confirmation, receipts, and kitchen queue |
| 7 | Transactions, Admin operations, and analytics |
| 8 | Hardening, testing, and release |

See the [implementation plan](docs/03-implementation/IMPLEMENTATION_PLAN.md) for the detailed execution sequence.

## Agreed Technology

- **Frontend/backend:** Next.js App Router with React and TypeScript
- **Database and services:** Supabase PostgreSQL, Auth, Realtime, and Storage
- **UI:** Tailwind CSS and shadcn/ui
- **Payment:** Midtrans QRIS
- **Email:** Resend
- **Validation:** Zod
- **Hosting:** Vercel for the application and hosted Supabase for production
- **Local development:** Docker Desktop and the Supabase CLI
- **Product language:** Indonesian
- **Operational time zone:** `Asia/Jakarta`

The target architecture and proposed code organization are documented in [the project architecture](docs/01-architecture/ARCHITECTURE.md).

## Repository Structure

```text
.
|-- AGENTS.md                         # Repository working instructions
|-- PRODUCT.md                        # Platform summary and product principles
|-- README.md                         # Repository guide
|-- src/                              # Next.js application and tests
|-- supabase/                         # Local CLI configuration and migration workspace
`-- docs/
    |-- README.md                     # Documentation map
    |-- 00-product/                   # PRD, business rules, journeys, and UI specifications
    |-- 01-architecture/              # Architecture, database, API, security, and integrations
    |-- 02-quality/                   # Testing strategy and acceptance criteria
    |-- 03-implementation/            # Implementation plan and progress tracker
    |-- 04-ai/                        # Coding-agent instructions
    |-- reference/                    # Consolidated reference document
    `-- legacy/                       # Historical reference
```

## Main Documentation

- [Documentation overview](docs/README.md)
- [Product Requirements Document](docs/00-product/PRD.md)
- [Business rules](docs/00-product/BUSINESS_RULES.md)
- [User journeys](docs/00-product/USER_FLOWS.md)
- [UI/UX specification](docs/00-product/UI_UX_SPEC.md)
- [Architecture](docs/01-architecture/ARCHITECTURE.md)
- [Database](docs/01-architecture/DATABASE.md)
- [Local development](docs/01-architecture/LOCAL_DEVELOPMENT.md)
- [Testing strategy](docs/02-quality/TESTING.md)
- [Implementation plan](docs/03-implementation/IMPLEMENTATION_PLAN.md)
- [Progress and execution log](docs/03-implementation/PROGRESS.md)

Topic-specific documents are authoritative for their subjects. The `docs/legacy/` directory is historical and must not take precedence over the current V1 documentation.

## Local Development Requirements

The agreed local setup is:

- Node.js 24
- npm 11.13.0
- Docker Desktop
- Supabase CLI
- Supabase local stack
- A Next.js development server

The complete operational guide, including database migrations and seed data, is available in the [local development guide](docs/01-architecture/LOCAL_DEVELOPMENT.md).

With Docker Desktop running, install the pinned dependencies and start Supabase locally:

```bash
npm ci
npx --no-install supabase start
```

Configure local-only Supabase values as described in the [local development guide](docs/01-architecture/LOCAL_DEVELOPMENT.md), then start the app with `npm run dev`. Never use hosted production credentials for this workflow.

## Important Technical Principles

- The database and server are the source of truth for prices, totals, discounts, voucher quotas, order status, and payment status.
- Money values use integer Indonesian rupiah or `NUMERIC(precision, 0)`; floating-point values must not be used.
- Financial and concurrency-sensitive operations use database transactions or Postgres RPC functions.
- Order snapshots are immutable.
- Realtime is only a refresh mechanism, not proof of authorization or payment.
- Payment webhooks must be verified, deduplicated, and processed idempotently.
- Service-role keys and provider credentials may only be used on the server.
- Customers access orders through random tokens whose hashes are stored, not the raw tokens.
- Only paid and verified orders may enter the kitchen queue.

## Contribution Workflow

1. Read the [project documentation](docs/README.md) and [repository instructions](AGENTS.md).
2. Check the scope in the [implementation plan](docs/03-implementation/IMPLEMENTATION_PLAN.md).
3. Select one small, reviewable vertical slice within a phase.
4. Update the [progress tracker](docs/03-implementation/PROGRESS.md) for every execution.
5. Implement the work according to the agreed business rules and architecture.
6. Run the available test, lint, typecheck, and production build commands.
7. Update documentation affected by the implementation.
8. Never use production credentials for local development or testing.
