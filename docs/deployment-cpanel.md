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
| `~/swisstech/backup.sh` | The backup script. |
| `~/new.swisstechnology.ae/.htaccess` | Document root: cPanel's Passenger block plus our HTTPS redirect and cache header ([htaccess-snippet.txt](../deploy/cpanel/htaccess-snippet.txt)). |

Database `swissp14_swisstech`, user `swissp14_stapp`. The password lives only
in `~/swisstech/app/.env`.

## Releasing an update

```bash
# on your machine, from a clean commit
deploy/cpanel/build.sh https://new.swisstechnology.ae     # → dist/swisstech-<commit>.tar.gz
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

`NEXT_PUBLIC_SITE_URL` is compiled into the build, so pass the address the
bundle will serve (`https://swisstechnology.ae` after go-live).

## Things this host does differently

- **SSH is on port 2222** and new connections are rate-limited. Reuse one
  connection (`ControlMaster auto`, `ControlPersist`) for a deploy.
- **Prisma can't detect the OS** (CloudLinux hides `/etc/os-release`).
  `app.js` points `PRISMA_QUERY_ENGINE_LIBRARY` at the bundled
  `rhel-openssl-3.0.x` engine. Scripts run outside the app (the seed) need the
  same variable.
- **LiteSpeed starts the app with the server's own `TZ` (US time).** `app.js`
  lets `.env` override inherited variables so `TZ=Asia/Dubai` applies.
- **An nginx cache sits in front of LiteSpeed** (`X-Proxy-Cache` header) and
  ignores `Cache-Control: no-store`. The `X-Accel-Expires: 0` header in the
  `.htaccess` snippet turns it off. Purge old entries in cPanel → Cache Manager.
- **ModSecurity** answers `406` to clients without a browser user agent
  (plain `curl`). Real visitors are unaffected.
- The app sees the real visitor IP in `X-Forwarded-For`, so per-IP login and
  form limits work as designed.

## Going live on swisstechnology.ae

1. Rebuild with `https://swisstechnology.ae` and deploy it to the app root.
2. In cPanel → Setup Node.js App, point the `swisstechnology.ae` domain at
   `swisstech/app`. The old app currently registered for that domain (an
   earlier, different project in `~/swisstechnology.ae`) has to be removed
   from that domain first. Copy the snippet into that docroot's `.htaccess`.
3. In cPanel → Zone Editor, change the `A` records for `swisstechnology.ae`
   and `www` from Vercel (`76.76.21.21`) to `23.235.219.244`.
4. Run AutoSSL once DNS has switched, then check `/api/health` over HTTPS.
