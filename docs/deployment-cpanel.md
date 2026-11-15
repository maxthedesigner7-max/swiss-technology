# Deploying on the cPanel host (InMotion, CloudLinux + LiteSpeed)

The shop runs as a cPanel **Node.js app** (CloudLinux Node selector, Node 22)
with its own **PostgreSQL** database. No Docker or root access is needed. The
Docker setup in [deployment.md](deployment.md) is still the reference for a
plain VPS.

## Layout on the server

| Path | What it is |
| --- | --- |
| `~/swisstech/app/` | App root: the standalone build, `app.js` (startup file) and `.env` (secrets, mode 600). Outside the web root. |
| `~/swisstech/uploads/` | Admin-uploaded photos (`UPLOAD_DIR`), served by the app under `/media/`. |
| `~/swisstech/releases/` | Uploaded bundles, one per commit. |
| `~/swisstech/backups/` | Nightly database dumps and photo archives (14 days). |
| `~/swisstech/backup.sh` | The backup script. Cron runs it every night at 15:30 server time (03:30 Dubai); errors go to `backups/backup.log`. |
| `~/swisstech/ADMIN-GATE.txt` | The admin's secret entry address (mode 600). Its setting is `ADMIN_ENTRY_PATH` in `app/.env`; see `src/proxy.ts`. |
| `~/swisstechnology.ae/.htaccess` | Document root of the live domain: our HTTPS and www→apex redirects and cache header ([htaccess-snippet.txt](../deploy/cpanel/htaccess-snippet.txt)) above cPanel's Passenger block. Keep any other files out of this folder. |
| `~/new.swisstechnology.ae/.htaccess` | The old test address; 301-redirects everything to https://swisstechnology.ae. |
| `~/swisstech/old-site/` | The earlier project that used to sit in the live domain's document root, moved out on go-live (archive in `backups/old-swisstechnology.ae-2026-10-28.tar.gz`). |

Database `swissp14_swisstech`, user `swissp14_stapp`. The password lives only
in `~/swisstech/app/.env`.

## Releasing an update

```bash
# on your machine, from a clean commit
deploy/cpanel/build.sh https://swisstechnology.ae         # → dist/swisstech-<commit>.tar.gz
scp -P 2222 dist/swisstech-<commit>.tar.gz swissp14@23.235.219.244:swisstech/releases/

# on the server
cd ~/swisstech/app
~/swisstech/backup.sh                                       # backup first
find . -mindepth 1 -maxdepth 1 ! -name .env ! -name tmp -exec rm -rf {} +
tar -xzf ~/swisstech/releases/swisstech-<commit>.tar.gz
cloudlinux-selector restart --json --interpreter nodejs --app-root swisstech/app
```

If the schema changed, apply the difference before restarting. Generate it on
your machine with `npx prisma migrate diff --from-url <old> --to-schema-datamodel
prisma/schema.prisma --script`, review it, and run it with `psql`.
Reviewed scripts are kept in `deploy/cpanel/migrations/` (newest:
`2026-11-15-customer-dashboard.sql`, the customer dashboard: an address-book
table and new columns; it needs `2026-11-14-customer-accounts.sql` first). The app tolerates a
missing Category table (it falls back to the default categories), but run the
script before or right after the swap so Admin → Categories and Visitors work.

Email is optional: set the `SMTP_*` variables from `.env.production.example`
in `~/swisstech/app/.env` and restart. Without them, receipts are still
available by link and on the Track order page.

`NEXT_PUBLIC_SITE_URL` is compiled into the build, so pass the address the
bundle will serve (`https://swisstechnology.ae`).

## Things this host does differently

- **SSH is on port 2222** and new connections are rate-limited. Reuse one
  connection (`ControlMaster auto`, `ControlPersist`) for a deploy.
- **Prisma can't detect the OS** (CloudLinux hides `/etc/os-release`).
  `app.js` points `PRISMA_QUERY_ENGINE_LIBRARY` at the bundled
  `rhel-openssl-3.0.x` engine. Scripts run outside the app (the seed) need the
  same variable.
- **The machine has 128 cores.** Prisma's engine starts one worker thread per
  core, which exhausts the account's process limit: database pages then hang
  while static files still load, and SSH logins get dropped. `app.js` caps it
  with `TOKIO_WORKER_THREADS=2`. The same applies to scripts run outside the app.
- **Next.js can't reach itself.** LiteSpeed gives the app a socket and
  ignores the port, but Next.js fetches its own pages from `127.0.0.1:PORT`
  after a server action redirects — and port 3000 is the account's PM2 app
  (`swiss-property`). `app.js` sets `PORT=1` so that fetch fails and the
  browser follows the redirect instead.
- **LiteSpeed starts the app with the server's own `TZ` (US time).** `app.js`
  lets `.env` override inherited variables so `TZ=Asia/Dubai` applies.
- **An nginx cache sits in front of LiteSpeed** (`X-Proxy-Cache` header) and
  ignores `Cache-Control: no-store`. The `X-Accel-Expires: 0` header in the
  `.htaccess` snippet turns it off. Purge old entries in cPanel → Cache Manager.
- **ModSecurity** answers `406` to clients without a browser user agent
  (plain `curl`). Real visitors are unaffected.
- The app sees the real visitor IP in `X-Forwarded-For`, so per-IP login and
  form limits work as designed.

## Go-live record (28 October 2026)

1. Rebuilt with `https://swisstechnology.ae` and deployed it to the app root.
2. Backed up and unregistered the earlier Node app on `swisstechnology.ae`,
   moved its files out of the document root to `~/swisstech/old-site/`, and
   re-pointed the `swisstech/app` app to `swisstechnology.ae`.
3. Changed the apex `A` record from Vercel (`76.76.21.21`) to
   `23.235.219.244`; `www` is a CNAME to the apex. TTL 900.
4. The account's AutoSSL certificate already covers `swisstechnology.ae` and
   `*.swisstechnology.ae` and renews automatically.
