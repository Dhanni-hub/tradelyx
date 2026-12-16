# Browser Push and Smart Signal Paste

## Browser Push setup

Web Push is optional and independent from in-site notifications and Telegram. Signal and announcement notifications are written to the existing in-app notification records first. The application then attempts delivery to each eligible user's registered browser devices.

### Required server environment

Configure these values in the server environment (for example, Vercel Project Settings). Do not expose the private VAPID key or subscription-encryption key to browser code.

- `WEB_PUSH_VAPID_PUBLIC_KEY`
- `WEB_PUSH_VAPID_PRIVATE_KEY`
- `WEB_PUSH_SUBJECT` (a `mailto:` contact or HTTPS URL)
- `WEB_PUSH_SUBSCRIPTION_KEY` (base64 encoding of exactly 32 random bytes)
- `APP_URL=https://www.tradelyx.com.ng` or the canonical production origin configured by the deployment

Generate the VAPID pair in a trusted terminal with `npx web-push generate-vapid-keys --json`. Store the public and private values in the matching server environment variables. Keep the private value private.

On PowerShell, generate the independent AES-256 key for `WEB_PUSH_SUBSCRIPTION_KEY` with:

```powershell
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$pushKeyBytes = New-Object byte[] 32
$rng.GetBytes($pushKeyBytes)
[Convert]::ToBase64String($pushKeyBytes)
$rng.Dispose()
Remove-Variable pushKeyBytes, rng
```

Copy the printed value directly into the server environment variable. The application encrypts push endpoints and browser keys at rest with AES-256-GCM. Keep this key stable: rotating it requires decrypting and re-encrypting every stored subscription before changing the configured value. If it is lost, existing subscriptions cannot be decrypted and members will need to reconnect their devices.

### Database and release steps

The migration `20261215100000_web_push_and_news_preferences` is additive. It adds notification category/source fields and creates member preferences, encrypted device subscriptions, and delivery records. It has **not** been applied by this implementation session.

1. Back up the production database using the existing Neon backup procedure.
2. Deploy the code and apply the migration with `npm run db:migrate:deploy` from the release pipeline or an authorized operator environment.
3. Confirm `npm run db:generate` and the production build complete.
4. Add all four Web Push server values in the target deployment environment and redeploy/restart the server.
5. Sign in on a supported browser, open Account Settings, enable notifications, and use **Send test notification**.
6. Repeat once on a second device to verify independent subscriptions, then test publishing and closing a signal with a Free and a Pro account.

The settings page reports whether server configuration is present. It never requests browser permission until the member clicks Enable. In-site notifications and Telegram continue when Web Push is unavailable or disabled. Each device has its own subscription. A transient provider failure is retried up to three times in the request and recorded with its status and attempt count. An administrator can retry failed deliveries from Admin → Notifications; each device is capped at six total attempts for one notification, and successful devices are never sent a duplicate. Expired provider endpoints are removed while their delivery records remain. Quiet-hours and daily-limit deliveries are recorded as suppressed; the member can still read the in-site notification.

On iPhone or iPad, members must add the site to the Home Screen and open that installed web app before enabling browser push. Web Push for Home Screen web apps is available on iOS/iPadOS 16.4 and later ([Apple's Web Push documentation](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)). Browser and operating-system notification settings must also allow TRADElyx notifications.

## Sourced market news

Market-news broadcasts require `MARKET_NEWS_ALLOWED_DOMAINS`, a comma-separated list of reviewed publisher hostnames (for example, `publisher.example,market.example`). The server accepts HTTPS URLs whose hostname is exactly an allowed domain or one of its subdomains. Administrators must provide a source name and original URL and confirm that they checked the source. This is an internal source-check record, not a claim of independent verification. The application does not scrape, generate, or fabricate market headlines.

Telegram delivery remains independent and is not controlled by browser notification preferences.

## Smart signal paste

On the Create Signal form, paste analyst notes in the Smart signal paste panel. The parser recognizes explicit labels such as:

```text
Market: Forex
Symbol: EURUSD
Direction: BUY
Entry: 1.0800 - 1.0820
SL: 1.0750
TP1: 1.0900
TP2: 1.1000
Timeframe: 4H
Analysis: Price reclaimed the prior session range.
Reason: Breakout retest
```

It also recognizes common aliases including FX/crypto/equities, pair/ticker/asset, LONG/SHORT, stop loss, Target/TP, and timeframe/TF. The parser preserves the original pasted text, shows the recognized values and missing/conflicting/unmapped lines, and applies only unambiguous values when the administrator explicitly chooses Apply. It does not create instruments automatically, save a signal, submit for review, or publish. The existing server-side signal validation remains authoritative.
