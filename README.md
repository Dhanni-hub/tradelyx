# Tradelyx

> See the Signal. Know the Move.

Premium trading signals platform for Forex, Crypto and Stocks.

## Region and international rollout

- The current launch region is Nigeria. Registration is open and the app does
  not impose a Nigeria-only account or network restriction.
- Site dates default to Nigerian English and `Africa/Lagos`; regional
  formatting is centralized so user locale and time-zone preferences can be
  added without changing each page independently.
- Pro plans and Paystack checkout are NGN-only today. Prices are stored as
  NGN minor units, and payment verification rejects other currencies. Do not
  advertise or enable international billing until regional plan prices,
  payment routing, refunds, and currency validation have been implemented and
  tested.
- Before enabling another country, add reviewed translations, explicit user
  locale/time-zone preferences where needed, regional plan pricing and payment
  providers, plus country-specific privacy, consumer, tax, and financial
  regulatory review. No additional region is currently enabled.

## Stack
- **Framework**: Next.js 16 App Router
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS 4 + custom Liquid Glass design system
- **Database**: Prisma + Neon PostgreSQL
- **Payments**: Paystack (NGN, one-time)
- **Deployment**: Vercel

## Getting Started

See [Browser Push and Smart Signal Paste setup](docs/web-push-and-smart-signal-paste.md) for VAPID configuration, the additive migration, device testing, sourced-market-news rules, and supported signal-paste labels.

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
| `EMAIL_SERVER_HOST` | Contact form | SMTP host; all active Admin and Super Admin emails receive submissions |
| `EMAIL_SERVER_PORT` | Contact form | SMTP port, usually `587` or `465` |
| `EMAIL_SERVER_USER` | Contact form | SMTP username |
| `EMAIL_SERVER_PASSWORD` | Contact form | SMTP password or provider app password |
| `EMAIL_FROM` | Contact form | Sender name and address accepted by the SMTP provider |
| `TELEGRAM_BOT_TOKEN` | Telegram | Bot token from BotFather; keep server-side |
| `TELEGRAM_BOT_USERNAME` | Telegram | Bot username without the `@` |
| `TELEGRAM_WEBHOOK_SECRET` | Telegram | Random 32+ character URL-safe secret used to authenticate webhook requests |
| `TELEGRAM_CHANNEL_ID` | Optional | Public channel for the separate public signal feed |
| `TELEGRAM_ADMIN_CHAT_ID` | Optional | Private chat for site-operation alerts to the owner/admin |
| `SUPER_ADMIN_EMAIL` | Bootstrap only | Remove after first run |
| `SUPER_ADMIN_PASSWORD` | Bootstrap only | Remove after first run |

## Contact form delivery

Configure the SMTP variables above in the production environment. Submissions
are sent separately to every active account whose role is Admin or Super Admin;
the sender's email is set as Reply-To. If SMTP is missing or every delivery
fails, the form reports that it could not deliver the message.

## Member Telegram updates

1. In Telegram, start a chat with `@BotFather`, run `/newbot`, and follow its
   prompts. Save the bot token in the server environment as `TELEGRAM_BOT_TOKEN`
   and its username (without `@`) as `TELEGRAM_BOT_USERNAME`.
2. Generate a URL-safe random secret of at least 32 characters and set it as
   `TELEGRAM_WEBHOOK_SECRET` in the same environment. Do not share the bot token
   or secret publicly.
3. Deploy the site, then configure Telegram's webhook to
   `https://YOUR_DOMAIN/api/telegram/webhook`, passing the same value as
   `secret_token`. Telegram sends that value in the request header the app
   validates. Webhooks require an HTTPS endpoint. See the official
   [setWebhook documentation](https://core.telegram.org/bots/api#setwebhook).
4. Apply the committed database migration with `npm run db:migrate:deploy`.
   Users can then open **Profile → Activate Telegram** and approve the link in
   the bot chat. `/stop` in Telegram or **Disconnect** in Profile disables it.

Linked users receive signal publications and results, admin announcements
targeted to their tier, and their own payment or membership changes. Pro signal
levels are sent only to eligible linked Pro members/admins; the public channel
continues to receive teasers for Pro signals.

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
│   ├── brand/       # Brand identity components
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
- SMTP credentials, Telegram bot credentials, and webhook secrets are server-only

## Legal

Tradelyx is a trading signals information platform. It is not a broker, exchange, or financial advisor. See `/risk-disclosure`, `/terms`, and `/privacy` for full disclosures.
