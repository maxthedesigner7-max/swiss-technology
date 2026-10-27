# Deployment & operations guide

Everything needed to take the shop from "runs on this laptop" to "runs on a real
server" — what is already hardened, what to change, and how to operate it.

---

## 1. What is already hardened in the app

| Area | What the code does now |
| --- | --- |
| Session secret | `SESSION_SECRET` is **required** in production: the app refuses to boot with a missing, short (<32 chars) or placeholder `dev-only-…` value. |
| Session cookie | `httpOnly`, `sameSite=lax`, `path=/`, 7-day expiry, and `secure` in production. |
| Re-authorisation | Every protected page, server action and export re-reads the `AdminUser` row, so a deactivated or demoted account loses access immediately. |
| Login throttling | 5 failed attempts per account+IP per 15 minutes, 30 per IP per 15 minutes, with a clear "try again in N minutes" message. Counters live in the `RateLimitBucket` table, so they survive restarts and are shared by every instance. |
| Public form throttling | Coupon previews (30/min), contact + trade-in + reservation forms (5/10 min) and checkout (10/10 min) are limited per IP. |
| Security headers | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control` on every route; `Strict-Transport-Security` and a Content-Security-Policy in production only. |
| No fingerprinting | `poweredByHeader` is off; admin URLs stay out of `robots.txt` and out of search engines. |
| Health probe | `GET /api/health` returns `200` with a database round-trip, `503` when the database is unreachable. |
| Uploads | Written outside the project folder when `UPLOAD_DIR` is set, served through `/media/[...path]` with path-traversal protection, a 10 MB cap and MIME allow-listing. |
| Backups | `npm run db:backup` checkpoints the SQLite WAL and copies a timestamped snapshot, keeping the last 14. |

### Not covered by the limiter

The counters are stored in the database, so they are shared by every instance
and survive restarts. Two things still need care:

* Rows are swept lazily (one cleanup pass every 50 throttled calls) — a quiet
  site keeps a handful of rows, which is nothing.
* A distributed attacker rotating IPs is not stopped by per-IP limits. Put a
  WAF or a CDN rule in front of the app if that matters.

---

## 2. Where the data lives today (local development)

This project sits in a **OneDrive-synced folder**. OneDrive can sync a SQLite
file while it is being written, which is the classic way to end up with a
corrupted database. The live data therefore lives outside the project:

```
C:\Users\swiss\AppData\Local\SwissTechnology\
├── dev.db          ← the live SQLite database
├── uploads\        ← admin-uploaded product photos
└── backups\        ← npm run db:backup output
```

`.env` points at it:

```ini
DATABASE_URL="file:C:/Users/swiss/AppData/Local/SwissTechnology/dev.db"
UPLOAD_DIR="C:/Users/swiss/AppData/Local/SwissTechnology/uploads"
```

`DATABASE_URL` may be a relative `file:./dev.db` (resolved next to
`prisma/schema.prisma`) or an absolute path as above. `UPLOAD_DIR` is optional:
leave it unset to fall back to `public/uploads` inside the project.

---

## 3. Moving to PostgreSQL (recommended before real customers)

SQLite is a single-writer database: it is fine for one shop on one machine, but
it does not survive two app instances, and backups have to be coordinated. The
schema uses no SQLite-specific features, so the switch is small.

### 3.1 Switch the provider

The Docker image does this for you: the `Dockerfile` rewrites the provider to
`postgresql` before `prisma generate` (override with
`--build-arg DATABASE_PROVIDER=sqlite`), so `prisma/schema.prisma` can stay on
SQLite for local development. For a plain-Node deployment, edit
`prisma/schema.prisma` yourself:

```prisma
datasource db {
  provider = "postgresql"   // was "sqlite"
  url      = env("DATABASE_URL")
}
```

### 3.2 Create the database and apply the schema

```bash
export DATABASE_URL="postgresql://swiss:STRONG-PASSWORD@localhost:5432/swiss?schema=public"
npx prisma generate
npx prisma db push            # first time
```

### 3.3 Bring the existing data across

The quickest route is `pgloader`, which copies schema and rows:

```bash
pgloader sqlite:///path/to/dev.db postgresql://swiss:STRONG-PASSWORD@localhost:5432/swiss
```

For a fresh server you can skip the migration and re-seed instead:

```bash
NODE_ENV=production ADMIN_PASSWORD='choose-a-long-password' npm run db:seed
# 33 products, store settings and the owner account — no sample orders,
# customers or suppliers (add SEED_DEMO=1 for those on a staging server)
```

### 3.4 Switch the backup procedure

```bash
pg_dump "$DATABASE_URL" -Fc -f /var/backups/swiss-$(date +%F).dump
```

Keep the last 14 and copy them off the machine.

---

## 4. Deploying the app

### 4.1 Docker Compose (Postgres + app)

```bash
cp .env.production.example .env.production   # fill in the secrets
docker compose --env-file .env.production up -d --build
```

The stack contains:

* `db` — PostgreSQL 16 with a named volume, not published to the host.
* `app` — the Next.js production build, published on `127.0.0.1:3000` so only
  the reverse proxy can reach it, with `/api/health` as the container health
  check.

Apply the schema on every deploy (`--skip-generate`: the client is already
generated into the image, and the container user cannot rewrite it):

```bash
docker compose --env-file .env.production run --rm app npx prisma db push --skip-generate
```

On the first deploy only, load the catalogue and create the owner account:

```bash
docker compose --env-file .env.production run --rm \
  -e ADMIN_EMAIL=you@swisstechnologies.ae -e ADMIN_PASSWORD='choose-a-long-password' \
  app npm run db:seed
```

The seed refuses to touch a database that already has products or orders, so
running it again by mistake cannot wipe live data. (`npm run db:reset` does
wipe it — never run that against production.)

### 4.2 Plain Node (no containers)

```bash
npm ci
npm run build
TZ=Asia/Dubai DATABASE_URL=... SESSION_SECRET=... UPLOAD_DIR=/var/lib/swiss/uploads npm run start
```

`TZ=Asia/Dubai` matters: the dashboard and reports split days at the server's
local midnight, and most servers run on UTC — four hours behind the shop. (The
Docker image already sets it.)

Run it under systemd:

```ini
[Unit]
Description=Swiss Technology storefront
After=network.target

[Service]
Type=simple
WorkingDirectory=/srv/swiss-technology
EnvironmentFile=/srv/swiss-technology/.env
Environment=TZ=Asia/Dubai
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start
Restart=always
User=swiss
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/var/lib/swiss

[Install]
WantedBy=multi-user.target
```

### 4.3 TLS

`deploy/nginx.conf` is a ready-to-edit reverse proxy: HTTP → HTTPS redirect,
TLS 1.2/1.3, HSTS, a 12 MB body cap, static caching for uploaded photos under `/media/` and a
`/api/health` location with logging switched off. Point the certificate paths
at your certificates and reload nginx.

---

## 5. Secrets

| Variable | Purpose | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Database connection | Never commit it. |
| `SESSION_SECRET` | Signs the admin session cookie | 32+ random characters; rotating it signs everyone out. |
| `UPLOAD_DIR` | Where product photos are written | Point at a volume. |
| `NEXT_PUBLIC_SITE_URL` | Public URL for metadata | `https://swisstechnologies.ae`. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First seeded owner | Only used by `npm run db:seed`. |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Store production values in the host's secret store, a systemd `EnvironmentFile`
with `chmod 600`, or your platform's secret manager — never in the repository
and never in a synced folder.

---

## 6. Backups and restore drills

| Database | Command | Where it lands |
| --- | --- | --- |
| SQLite | `npm run db:backup` | `<db folder>/backups` (override with `BACKUP_DIR`) |
| Postgres | `pg_dump "$DATABASE_URL" -Fc -f backup.dump` | Wherever you point it |

A backup that has never been restored is not a backup. Once a quarter:

```bash
# SQLite
cp .../backups/swiss-technology-<stamp>.db /tmp/restore-test.db
sqlite3 /tmp/restore-test.db "select count(*) from Product;"   # 33

# Postgres
pg_restore --list backup.dump | head
createdb swiss_restore && pg_restore -d swiss_restore backup.dump
```

Automate it with a cron entry and copy the snapshots off the machine:

```cron
15 3 * * * cd /srv/swiss-technology && /usr/bin/pg_dump "$DATABASE_URL" -Fc -f /var/backups/swiss-$(date +\%F).dump && find /var/backups -name 'swiss-*.dump' -mtime +14 -delete
```

---

## 7. Operating notes

* **Health checks** — point your uptime monitor at `GET /api/health`; it returns
  `503` when the database is unreachable, so the monitor catches a broken
  database as well as a dead process.
* **Logs** — `next start` writes to stdout; run it under systemd or Docker and
  ship the logs to your aggregator.
* **Rate limiting** is stored in the database and shared by every instance. A
  distributed attacker rotating IPs still needs a WAF or CDN rule in front.
* **Uploads** are written to `UPLOAD_DIR`; back that volume up too, and serve it
  through nginx with a long cache lifetime.
* **Upgrades** — `git pull` equivalent, `npm ci`, `npm run build`, restart the
  service, then `npx prisma db push` if the schema changed. Keep the previous
  build directory until the new one is healthy.
* **OneDrive** — keep the project folder out of the sync, or at least keep the
  database and uploads out of it (which is what §2 does).

---

## 8. Pre-launch checklist

- [ ] `SESSION_SECRET` is a fresh 32+ character random value.
- [ ] Database is PostgreSQL (or SQLite on a single machine with backups).
- [ ] TLS is terminated and HSTS is on.
- [ ] `npm run db:backup` / `pg_dump` runs on a schedule and a restore was tested.
- [ ] The owner account has a strong password (seeded with `ADMIN_PASSWORD`, and
      never the old demo `admin123` from earlier seeds).
- [ ] Store details, delivery fee, VAT rate, TRN and bank details are set in
      **Admin → Settings**.
- [ ] `/api/health` is monitored.
- [ ] Uploads directory is on a volume with its own backup.
