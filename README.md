# Ledgeruli

Ledgeruli helps Georgian individual entrepreneurs track income in GEL, prepare monthly declarations,
and manage invoices. It runs locally or as a single-business app on Cloudflare Workers, with D1
for ledger data and R2 for attachments.

## Configure Wrangler

From the repository root, copy [the example config](example.wrangler.toml) if you don't already have
`wrangler.toml`. Git ignores `wrangler.toml`, so keep your Cloudflare settings in that file.

```bash
test -e wrangler.toml || cp example.wrangler.toml wrangler.toml
```

## Run locally

Use Node.js 22 or later and pnpm 10. Set up `wrangler.toml` as shown above, then run these
commands from the repository root.

```bash
pnpm install
pnpm exec wrangler d1 migrations apply DB --local
pnpm dev
```

Open `http://localhost:3000`. D1 and R2 are simulated locally under the gitignored `.wrangler/`
directory. The `database_id = "local"` placeholder in `wrangler.toml` works for local development.
A Cloudflare account is required only for a hosted deployment.

## Self-host on Cloudflare

Use a Cloudflare account with R2 enabled and an active domain on that account. Pick an unused
hostname such as `ledger.example.com`. Set up `wrangler.toml` as shown above and run the
following commands from the repository root.

1. Install the dependencies and sign in to Cloudflare. Check that Wrangler sees the account you
   intend to use.

   ```bash
   pnpm install --frozen-lockfile
   pnpm exec wrangler login
   pnpm exec wrangler whoami
   ```

2. Create a D1 database and a private R2 bucket. Use different names if these are already taken in
   your account. Copy the `database_id` UUID printed by the D1 command.

   ```bash
   pnpm exec wrangler d1 create ledgeruli-db --no-update-config
   pnpm exec wrangler r2 bucket create ledgeruli-attachments --no-update-config
   ```

3. Set up [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
   before connecting the hostname to the Worker. In **Zero Trust → Access controls → Applications**,
   create a self-hosted application for the full hostname and leave the path blank to cover all
   routes, including APIs. Add an Allow policy for your sign-in email.

4. Edit your local `wrangler.toml`. Set `name` to your Worker name. Uncomment the top-level
   `routes` line above `[build]` and replace `ledger.example.com` with your protected hostname.
   Set `database_name` and `bucket_name` to the names you created, and replace
   `database_id = "local"` with the D1 UUID from step 2. Keep the `DB` and `ATTACHMENTS` binding
   names and leave `workers_dev` and `preview_urls` set to `false`.

5. Deploy. The command applies migrations to your remote D1 database, then builds and deploys the
   Worker. In a private browser window, visit your hostname and confirm that Cloudflare Access
   asks you to sign in before entering any business details.

   ```bash
   pnpm deploy
   ```

If you use Workers Builds, supply your production `wrangler.toml` in the build environment before
running `pnpm deploy`. The build token needs permission to write to your D1 database.

## Telegram declaration reminders

The optional Worker schedule starts reminders at noon Tbilisi time on the 5th, 10th, and 14th of
each month. Each reminder sends the previous month's GEL turnover and tax, including zeroes for
an empty month. Mark the month filed in Ledgeruli after submitting on RS.ge to stop follow-ups.

1. Create a bot with [@BotFather](https://t.me/BotFather) and send `/start` in a private chat with it.
   In a trusted local HTTP client, call Telegram's [`getUpdates`](https://core.telegram.org/bots/api#getupdates)
   with the bot token and copy `message.chat.id` from the update where `message.chat.type` is `private`.
2. Add `NUXT_TELEGRAM_BOT_TOKEN` and `NUXT_TELEGRAM_CHAT_ID` as Worker secrets. Only the configured
   private chat receives the totals.
3. Set `NUXT_LEDGERULI_ORIGIN` under `[vars]` in `wrangler.toml` to your HTTPS origin, with no trailing
   slash or path. The message includes a button for that month's Declaration Assistant when this
   origin is set.

On reminder dates, the Worker runs hourly from noon through 23:00 Tbilisi time and stops after
Telegram confirms delivery. If the widget attempt fails, the Worker tries a formatted text message
with the same amounts and deadline.

### Test reminders

For local testing, add the Telegram values to a gitignored `.env` next to `nuxt.config.ts`.

```dotenv
NUXT_TELEGRAM_BOT_TOKEN=your-bot-token
NUXT_TELEGRAM_CHAT_ID=your-private-chat-id
```

Open `http://localhost:3000/debug`. The default test sends dummy figures. To test with local D1
figures, apply the migrations and turn on **Use real ledger data**. Test sends leave filing records
and the scheduled reminder log alone.

To enable `/debug` on a hosted instance, add your Access team issuer and application audience under
`DEBUG_ACCESS_ISSUER` and `DEBUG_ACCESS_AUDIENCE` in `[vars]`. Set `DEBUG_ACCESS_EMAIL` as a Worker
secret with the owner's sign-in address. The debug page and its APIs require a signed Access token
matching these settings and the host in `NUXT_LEDGERULI_ORIGIN`.

## Checks

For every change, set the version label in [AppVersion.vue](app/components/AppVersion.vue) to the
date of the change in `YYYYMMDD` format. Changes made on the same day share the same version.

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
```

Apply the local D1 migrations before running Playwright. The browser tests write test data to the
local database, so use a separate checkout when developing against a populated ledger.
