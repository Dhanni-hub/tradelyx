# Tradelyx

> See the Signal. Know the Move.

Premium trading signals platform for Forex, Crypto and Stocks.

## Stack
- **Framework**: Next.js 16 App Router
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS 4 + custom Liquid Glass design system
- **Database**: Prisma + Neon PostgreSQL
- **Payments**: Paystack (NGN, one-time)
- **Deployment**: Vercel

## Getting Started

### 1. Clone and install
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env.local
# Fill in your values
```

### 3. Set up the database
```bash
npm run db:generate
npm run db:verify
npm run db:migrate
npm run db:seed
```

`DATABASE_URL` is the Neon pooled connection used by the application. Set
`DIRECT_URL` to Neon’s direct/unpooled connection for migration and setup
commands when the pooled endpoint does not support them. The migration
configuration uses `DIRECT_URL` when it is present and never resets the
database.

### 4. Bootstrap Super Admin (first run only)
```bash
npm run bootstrap:admin
```
> Remove `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` from `.env.local` after this.

### 5. Run development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 6. Health check
```
GET /api/health
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | Neon pooled PostgreSQL connection string for application queries |
| `DIRECT_URL` | Optional | Neon direct/unpooled connection for Prisma migrations and setup |
| `AUTH_SECRET` | ✅ | NextAuth secret (run `openssl rand -base64 32`) |
| `APP_URL` | ✅ | Full app URL (e.g. `https://tradelyx.com`) |
| `PAYSTACK_SECRET_KEY` | Production | Paystack secret key |
| `PAYSTACK_PUBLIC_KEY` | Production | Paystack public key |
| `SUPER_ADMIN_EMAIL` | Bootstrap only | Remove after first run |
| `SUPER_ADMIN_PASSWORD` | Bootstrap only | Remove after first run |

## Scripts

```bash
npm run dev          # Development server
npm run build        # Production build
npm run lint         # ESLint
npm run typecheck    # TypeScript check
npm run test         # Vitest
npm run db:verify    # Read-only Neon connectivity/table status
npm run db:seed      # Repeatable application defaults seed
npm run db:migrate:deploy # Apply committed migrations without reset
```

## Project Structure

```
src/
├── app/             # Next.js App Router pages
│   ├── (public)/    # Public marketing pages
│   ├── (member)/    # Auth-gated member pages
│   ├── (admin)/     # Admin-only pages
│   └── api/         # API routes
├── components/      # Reusable components
│   ├── brand/       # SiriOrb, logo
│   ├── ui/          # Design system primitives
│   ├── signals/     # Signal components
│   ├── dashboard/   # Member dashboard
│   └── admin/       # Admin components
├── lib/             # Business logic
│   ├── auth/        # Auth + entitlement
│   ├── db/          # Prisma client
│   ├── payments/    # Paystack
│   ├── charts/      # SVG chart engine
│   └── audit/       # Audit logging
├── types/           # Shared TypeScript types
└── prisma/          # Schema + migrations
```

## Security Notes

- Never commit `.env.local`
- Paystack secret key is server-only
- Paystack webhook HMAC-SHA512 signatures use `PAYSTACK_SECRET_KEY`; no separate webhook secret is used
- Super Admin bootstrap script is a one-time server operation
- All entitlement checks run server-side
- Pro signal content is never returned to Free users

## Legal

Tradelyx is a trading signals information platform. It is not a broker, exchange, or financial advisor. See `/risk-disclosure`, `/terms`, and `/privacy` for full disclosures.
