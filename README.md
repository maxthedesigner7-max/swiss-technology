# Swiss Technology — storefront & admin panel

A local, fully editable rebuild of [swisstechnology.ae](https://swisstechnology.ae): an
English-language storefront for certified pre-owned phones, tablets and laptops in the UAE, plus a
private admin panel for managing the catalogue, orders, customers, inventory, purchasing, discounts,
store settings and staff accounts.

Built with **Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Prisma 6 · SQLite**.

---

## What's included

### Storefront

| Route | Description |
| --- | --- |
| `/` | Hero, category tiles, featured devices, trust bar, trade-in CTA |
| `/shop` | Filter by category / condition, search, sort by price or popularity |
| `/products/[slug]` | Gallery, specs, condition grade, add to cart / buy now, reserve, enquiry, related devices |
| `/cart` | Cart with quantity stepper, stock warnings and an order summary (browser `localStorage`) |
| `/checkout` | Name, email, phone, address, delivery or pickup, payment method — creates a real order |
| `/wishlist` | Saved devices (stored in the browser via `localStorage`) |
| `/sell` | Trade-in valuation request form |
| `/about` | Store story, grading standards, location |
| `/contact` | Contact form, phone / WhatsApp / email, opening hours, map link |
| `/faq`, `/privacy`, `/terms` | Supporting content pages |
| `/ar`, `/ar/shop`, `/ar/products/[slug]`, `/ar/cart`, `/ar/checkout`, `/ar/wishlist` | The same storefront in Arabic, right-to-left |
| `/ar/about`, `/ar/faq`, `/ar/contact`, `/ar/sell`, `/ar/privacy`, `/ar/terms` | Arabic content pages |
| `not-found` | Branded 404 page |

Customers add devices from any product card or detail page, review them in `/cart`, then check out by
entering their details. The order is created server-side (prices and stock are re-validated in a
transaction, never trusted from the browser), stock is held while the order is open, and the customer
gets a reference like `SWT-8K3F2A` plus a WhatsApp confirmation link. Delivery and payment rules come
from the owner-managed **Store settings** page: the current defaults are free delivery over AED 1,000,
otherwise AED 25, with store pickup always free and cash on delivery, pay in store and bank transfer
available. Discount codes are validated again server-side before the order is written.

### Arabic storefront

The whole shop is available in Arabic at `/ar`, right-to-left, with a language switch in the header and
footer. The Arabic copy is the wording the original site used — extracted from the live site rather
than machine-translated — and the shared components (header, footer, product cards, cart, checkout,
wishlist and the enquiry/reservation/trade-in forms) read their labels from one dictionary, so the two
languages cannot drift apart. The **catalogue copy** (each product's description, feature list, colour
and battery label) is translated in `prisma/ar-catalog.json` and applied with `npm run db:sync-ar`; the
product editor has Arabic fields so staff can correct or extend it, and the Arabic page falls back to
English wherever a translation is missing. The admin panel stays English: it is a back office, not a
shopfront.

### Customer accounts (`/account`)

Shoppers create an account with their **name, mobile number, email and a password**, and sign in
with either the mobile number (any format: `050…`, `+971 50…`) or the email. By default an account
is required to check out (**Admin → Settings → Customer accounts** switches guest checkout back on);
the cart waits in the browser while they sign in, and checkout is then filled in from their profile.

| Route | Description |
| --- | --- |
| `/account/login`, `/account/register` | Sign in / create an account (`?next=` returns to where they came from, e.g. checkout) |
| `/account/forgot`, `/account/reset` | Emailed one-hour reset link (needs SMTP; otherwise staff help — see below) |
| `/account` | Overview: order counts, total spent, saved devices, recent orders, details |
| `/account/orders` | Every order with live status, receipt link, *Buy again*, and "Missing an order?" |
| `/account/wishlist` | The wishlist, stored on the account and synced across devices |
| `/account/profile` | Edit details and delivery address, change password, sign out |
| `/ar/account/…` | The same in Arabic |

How it is protected:

- Sessions are server-side (`CustomerSession`) behind an HMAC-signed, httpOnly cookie separate from
  the staff login; passwords use scrypt; sign-in, sign-up, reset and claim forms are rate-limited.
- Phone numbers aren't verified by SMS, so an account only shows orders **placed while signed in**,
  or older guest orders the customer adds with the order **reference + mobile number** (the same proof
  the Track order page asks for). Signing up with a number that has a guest profile turns that profile
  into the account but clears its saved address.
- A guest checkout with an account holder's number is linked to them for staff but never edits the
  account (so nobody can change its email and take it over via a reset link).
- Staff see an *Online account* badge on customers, and a **Create a temporary password** button for
  a customer who is locked out (it signs them out everywhere).
- Hearts saved before signing in are merged into the account; signing out removes the account's list
  from that browser.

`npm run db:seed` (demo data) makes the busiest sample customer an account holder and prints their
sign-in details; set `DEMO_CUSTOMER_PASSWORD` to choose the password.

### Admin panel (`/admin`)

- **Dashboard** — date-range selector (7 / 30 / 90 days / all time) that drives every metric, KPI tiles
  with period-over-period deltas (booked revenue, orders, average order, **gross margin**), an
  order-activity chart, a "needs your action" worklist (orders
  awaiting confirmation, stale reservations, confirmed-but-unpacked orders, cash-on-delivery payments
  to collect, unread messages, out-of-stock products, units aged 90+ days, returns awaiting inspection,
  purchase orders due or overdue) with one-click confirm, recent orders, recent activity feed, best sellers, latest enquiries and
  low-stock alerts.
- **Notification bell** — in the sidebar (desktop) and top bar (mobile), with a live count of
  everything that needs attention and links straight into the filtered lists.
- **Activity log** — a cross-record audit trail of everything that changed in the store and who changed
  it: orders, stock movements, products (including device records), customers, suppliers, purchase
  orders, discounts, staff accounts and store settings. Search by summary, person or action; filter by
  area, person and date range; every entry links to the record it touched, and the structured details
  (what actually changed) expand on demand. Owner and manager only — it is the answer to "who changed
  this, and when?".
- **Store settings** — owner-only singleton configuration for store name, contact details and address,
  delivery fee, free-delivery threshold, VAT rate (stored in basis points), TRN, bank-transfer
  instructions and the three checkout payment methods. Checkout, invoices and delivery totals read these
  values live; missing settings fall back to documented defaults.
- **Staff & roles** — owner-only account management with three roles: **owner** (everything), **manager**
  (operations, reports, purchasing and discounts) and **staff** (products, inventory, orders, customers
  and messages). On top of the role, the owner can grant **extra access** per person — e.g. hand a
  staff member the reports or the discount codes without making them a manager. Store settings and
  staff accounts stay with the owner. Owners can create accounts, reset passwords and deactivate staff
  safely. Sessions are re-checked against the database on every protected request, so a deactivation,
  demotion or grant change takes effect immediately; the last active owner cannot be demoted or
  removed. Saved views and column choices are stored on the account, so they follow the person between
  devices.
- **Discounts** — percentage, fixed-amount and free-delivery codes with minimum spend, start/end dates,
  usage limits and an active toggle. The checkout previews a code, then revalidates it inside the order
  transaction so client-side values are never trusted. Orders snapshot the code, type, value and amount;
  cancelling an order releases its redemption, and editing an order recalculates the snapshot.
- **Reports & analytics** — 7 / 30 / 90 day / 12 month / all-time presets plus a custom date range,
  KPI cards with previous-period deltas, a daily/weekly/monthly/quarterly revenue trend, payment mix,
  and category, product, customer, returns and inventory breakdowns. Current stock ageing, signed
  ledger flow and the open purchasing position sit alongside the sales report. Authenticated CSV
  downloads cover sales lines, product performance, category summary, customer spend, inventory &
  ageing, and returns & refunds; every export uses the same range and calculations as the page.
- **Products** — searchable table with status tabs, category and sort filters, thumbnails, stock,
  price and margin at a glance, duplicate as draft, toggle active/draft, delete, and a "view on
  storefront" link. Multi-select bulk actions change status, featured state, category or price by a
  percentage. Catalogue CSV export and an authenticated template use the same column format as the
  preview-first importer; rows are matched by slug, validated again on commit, capped at 500 rows / 1 MB,
  and stock changes write inventory movements.
  **Saved views** turn any filter combination into a named one-click view ("iPhones only", "COD to
  collect"), and a **column control** hides the columns you never look at. Both are stored on the
  staff account, so they follow the person between devices.
  The editor supports **photo uploads straight from your computer** (drag & drop or file picker),
  drag-to-reorder, cover image selection, paste-an-URL, a live storefront preview, highlight chips,
  pricing with cost price and a live margin readout, automatic discount display and inline stock steppers.
- **Inventory** — an asset view of on-hand stock: units, capital tied up, retail value and potential
  margin, ageing buckets (0–30 / 31–60 / 61–90 / 90+ days), and a filtered table showing each device's
  age, cost, margin, value and last movement. **Receive stock** adds units at a supplier cost and blends
  the product's cost (weighted average), while **adjust stock** handles damage, count fixes or found
  stock with a required reason. Every change lands in the append-only **stock ledger** (intake, sale,
  return, release, adjustment) with actor, order reference and note; each product editor also shows its
  own stock history. Deleting a listing writes off any remaining units to the ledger, keeping the
  product name even after the record is gone.
- **Per-device tracking (serials)** — a product can be flagged to track every physical device
  individually. Each device gets a record with its **serial / IMEI**, its own condition, cost and note
  and its own **acquisition date** (so ageing is per device). For a tracked product the device records
  *are* the stock: the catalogue count is the number of devices on hand, and **every stock movement
  names the device it moved** — receiving stock, sales, releases, returns and write-offs all write one
  ledger line per device. Receiving stock (inventory) accepts the serials as a list, one per line;
  purchase-order receipts create the device records straight away so the IMEI can be typed in
  afterwards. When the device is sold, the order line takes it automatically; the serial is printed on
  the VAT invoice and the packing slip, shows on the order console, and cancelling the order, removing
  the line or receiving a return puts the device back into the free pool. A device written off (cracked
  screen, count fix) is marked **faulty** and leaves the sellable count but keeps its history.
  **Admin → Serials** is the warranty-claim lookup: every tracked device with its status, condition,
  cost, age and the order (and customer) it was sold on, searchable by serial, device or brand. Orders
  can also be searched by serial.
- **Purchasing** — a supplier directory with contact person, phone/email, address, payment terms, notes
  and an active/archived flag. Purchase orders (`PO-YYYY-NNN`) move through
  `draft → ordered → partially-received → received`, or `cancelled`. The editor searches the catalogue
  (including sold-out listings), sets agreed unit costs and expected dates, and shows live totals.
  Receiving a delivery updates stock, the weighted-average landed cost, the batch date and the PO's
  received quantities in one transaction, and writes an immutable *Intake* ledger line linked to the PO
  reference. Overdue deliveries surface on the dashboard and notification bell. Only drafts can be
  edited; orders with receipts cannot be deleted; cancellation keeps the receipt history; supplier
  deletion keeps a name snapshot on every PO.
- **Customers** — profiles are created automatically from checkout and reservation details (matched on
  normalized phone, then email, so repeat buyers collapse into one record). The list shows orders,
  lifetime value and last purchase, with search and sorting (newest, highest value, most orders) plus a
  manual "add customer" form for phone/WhatsApp sales. Each profile has full order history, editable
  contact/address, private notes, a marketing-consent flag, WhatsApp/call shortcuts and its own
  activity log.
- **Orders** — checkout orders and reservations with search (reference, name, phone, address, tracking
  number), status tabs (`pending → confirmed → completed / cancelled`, plus `reserved`), payment and
  fulfilment filters, and badges for payment state (`Unpaid`, `COD pending`, `Paid`, `Partly refunded`,
  `Refunded`) and fulfilment state (`Unfulfilled`, `Packed`, `Shipped`, `Delivered`, `Collected`).
- **Order detail** — an operations console per order:
  - **Items** — edit the order in place: add devices from a catalogue search, change quantities or
    remove lines (stock moves with it, in a transaction), adjust the delivery fee and save.
  - **Payment** — COD / transfer / in-store status, reference number and paid timestamp.
  - **Fulfilment** — status, carrier and tracking number, delivered/collected timestamp.
  - **Returns & refunds** — record a return against specific lines with a reason, mark it received back
    (restocks the units), issue a full or partial refund (updates the order's refunded amount and
    payment state) or reject it.
  - **Message the customer** — ready-to-send templates for the everyday messages: *order received*,
    *ready for collection*, *payment reminder* and *status update*. Each one exists in **English and
    Arabic**, pre-filled with the reference, the items, the total and the delivery or pickup details.
    Staff can edit the wording before sending, then send it on **WhatsApp** (a `wa.me` link to the
    customer, with the number normalised to a country code) or by **email**, or copy it to the
    clipboard. The orders list has a one-click *Message on WhatsApp* for every order.
  - **Activity timeline** — every status change, payment, fulfilment, edit, note and return with who did
    it and when, plus an internal-note box for calls and promises.
  - **Next steps checklist**, customer details with call/WhatsApp, delivery address with a Maps link,
    totals with the discount snapshot and 5% VAT share, **cost of goods and gross profit** (when the
    products have a cost price), and print-ready **VAT invoice** and **packing slip** documents.

Order stock rules: placing an order decrements stock; cancelling or deleting it returns the units to
the catalogue. Re-opening a cancelled order does **not** re-hold stock — adjust it in the product
editor if needed. Editing an open order and receiving a return move stock in the same way. Every one of
these movements is recorded in the stock ledger with the order reference, so the inventory page always
explains how the current count was reached.

Authentication is a signed HTTP-only cookie session. Passwords are hashed with `scrypt`; there is no
external auth service. Every protected page, server action and export re-reads the `AdminUser` row and
enforces the role required by that route, so stale cookies cannot keep access after an account is
deactivated or demoted. Admin URLs are disallowed in `robots.txt`.

---

## Quick start (Windows PowerShell)

```powershell
cd "C:\Users\swiss\OneDrive\Desktop\Swiss_technology_with_adminpaneland_userinterface"

npm install
npm run db:generate   # generate the Prisma client
npm run db:push       # create prisma/dev.db from the schema
npm run db:seed       # load 33 products, 6 suppliers/POs, a demo admin, orders, customers and the ledger
npm run dev
```

Then open:

- Storefront — <http://localhost:3000>
- Admin — <http://localhost:3000/admin>

### First admin login

`npm run db:seed` creates the owner account `admin@swisstechnology.ae` (or `ADMIN_EMAIL`).
Its password comes from `ADMIN_PASSWORD`; if that isn't set, the seed generates one and
prints it once in the terminal — note it down. Seeding a production database requires
`ADMIN_PASSWORD`.

> Databases seeded before this change may still have the old demo password `admin123` —
> change it under **Admin → Staff**. Also set a long random `SESSION_SECRET` in `.env`.

### Node.js on this machine

Node is installed **portably** at `C:\Users\swiss\AppData\Local\nodejs` (v24) and added to the user
`PATH`. If a new terminal still cannot find `node`, run this once in the session:

```powershell
$env:Path = "C:\Users\swiss\AppData\Local\nodejs;" + $env:Path
```

---

## Environment

Copy `.env.example` to `.env` if you are setting the project up from scratch:

```ini
# SQLite database. Relative paths resolve next to prisma/schema.prisma.
DATABASE_URL="file:./dev.db"

# Where admin-uploaded product photos are written. Optional — defaults to
# public/uploads inside the project. Keep it outside the project folder when
# the project lives in a synced directory.
UPLOAD_DIR="C:/Users/swiss/AppData/Local/SwissTechnology/uploads"

# Secret used to sign admin session cookies. Required in production and must be
# at least 32 characters there.
SESSION_SECRET="replace-with-a-long-random-string"

# Public base URL used for metadata / social previews.
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

`DATABASE_URL` is resolved relative to `prisma/schema.prisma`, so the default
database lives at `prisma/dev.db`.

> This project sits in a **OneDrive-synced folder**, and syncing a live SQLite
> file can corrupt it. The local `.env` therefore points the database and the
> uploads at `C:\Users\swiss\AppData\Local\SwissTechnology\`. See
> [docs/deployment.md](docs/deployment.md) for the full operations guide
> (PostgreSQL, Docker, TLS, backups and restore drills).

---

## Deployment

Production hardening — session-secret enforcement, secure cookies, login and
form rate limits, security headers, a `/api/health` probe, external upload
storage, backups and a Docker/nginx/Postgres deployment kit — is documented in
[docs/deployment.md](docs/deployment.md).

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) at `http://localhost:3000` |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:push` | Sync the SQLite schema (no migration files) |
| `npm run db:seed` | Seed an empty database from `prisma/catalog.json` (refuses if it already has products or orders) |
| `npm run db:reset` | Wipe catalogue/orders/messages and reseed |
| `npm run db:sync-ar` | Apply the Arabic catalogue copy (`prisma/ar-catalog.json`) to the products |
| `npm run db:backup` | Checkpoint and copy the SQLite database to the backups folder (keeps 14) |
| `npm run db:studio` | Open Prisma Studio |

> `db:reset` intentionally **wipes products, orders, customers, messages, suppliers, purchase orders
> and the stock ledger**; `db:seed` refuses to run on a database that already has products or orders.
> The admin account is kept if it already exists. Sample suppliers, orders, customers, messages and
> purchase orders are added in development only — in production (`NODE_ENV=production`) the seed
> loads just the catalogue, store settings and owner account. `SEED_DEMO=1` / `SEED_DEMO=0` overrides.

---

## Where the content came from

The original site is a compiled Next.js app, so its source cannot be downloaded. Instead:

1. `_reference/site-mirror/` holds a static snapshot of the live site taken on **19 Oct 2026**
   (83 pages, 537 assets, ~19 MB) — kept only as a visual/content reference.
2. `tools/extract-catalog.mjs` parses the JSON-LD product data out of those pages and produces
   `prisma/catalog.json` (33 real products with names, prices, descriptions, specs and images) plus
   the downloaded images in `public/products/<slug>/`.
3. `prisma/seed.mjs` imports that catalogue into the database and, in development, adds demo orders/messages.

To re-extract from the mirror and reseed:

```powershell
node tools/extract-catalog.mjs
npm run db:reset
```

Copy, contact details, opening hours and the logo were reused from the live site so the rebuild feels
like the original. Reviews/ratings and the in-stock counter are driven by real data in the database
rather than hard-coded marketing numbers.

---

## Project structure

```
prisma/
  schema.prisma          Product, Order, OrderItem, Customer, StockMovement, Supplier,
                         PurchaseOrder, PurchaseOrderItem, Message, AdminUser, StoreSetting,
                         Discount, ProductUnit, RateLimitBucket, ActivityEvent
  catalog.json           extracted product catalogue (seed source)
  ar-catalog.json        Arabic catalogue copy — descriptions, features, colours
  seed.mjs               idempotent seed script
  dev.db                 local SQLite database
public/
  products/<slug>/       local product photography
  logo-wordmark.png, icon.png, apple-icon.png
src/
  app/
    (site)/              public storefront routes, English (shared header/footer)
    (ar)/ar/…            the same storefront in Arabic, right-to-left
    admin/
      login/             public login screen
      (dashboard)/       protected admin shell + pages
      orders/[id]/…      print-ready invoice + packing slip (no admin chrome)
    api/products/        JSON endpoint used by the wishlist and cart
    api/health/          uptime + database probe (200 when the app is healthy)
    api/media/[...path]/  serves uploaded photos when UPLOAD_DIR is outside public/
    api/admin/upload/    authenticated image upload → public/uploads/products
    api/admin/product-search/  typeahead used by the order and purchase-order editors
    api/admin/products/export/ authenticated catalogue CSV download
    api/admin/products/template/ authenticated import template
    api/admin/reports/export/  authenticated CSV report downloads
  i18n/
    copy.ts              the storefront dictionary — English and Arabic wording
    provider.tsx         client-side copy context (English is the default)
  components/
    admin/               admin shell, notifications bell, product form, image manager,
                         bulk toolbar, CSV importer, order item editor, device (serial) panel,
                         supplier form, purchase-order form, staff forms, purchasing tabs,
                         feature list, controls
  lib/
    actions/             server actions (storefront, checkout, auth, products, orders,
                         customers, inventory, suppliers, purchase orders, messages,
                         discounts, settings, staff)
    activity.ts          writes the order/product/customer/supplier/PO audit trail
    list-views.ts         saved views + column control for the products/orders lists
    list-prefs.ts         browser cache for saved views and hidden columns
    preferences.ts        per-user list preferences stored on the staff account
    order-messages.ts    customer message templates (English + Arabic) and WhatsApp links
    auth.ts              scrypt hashing + HMAC session cookie + active-session/role guards
    roles.ts             client-safe role constants, labels and type guard
    discounts.ts         code normalization, evaluation, status and order-snapshot maths
    db.ts                Prisma singleton
    queries.ts           read-side data helpers
    purchasing.ts        PO statuses, labels, styles, progress/remaining helpers
    site.ts              brand constants, categories, statuses, payment/fulfilment options,
                         VAT helper, delivery fee rules
    use-cart.ts          localStorage cart store (useSyncExternalStore)
    use-wishlist.ts      localStorage wishlist store
    format.ts            AED/date formatting, JSON helpers
    inventory.ts         stock ledger helper, ageing buckets and movement labels
    units.ts             per-device (serial) assignment, release and intake helpers
    unit-meta.ts         client-safe unit status labels, styles and placeholder helpers
    stock-ledger.ts      the append-only stock ledger writer
    ageing.ts            stock-age helpers (days on hand, age buckets)
    reporting.ts         range resolution, report queries, aggregations and trend buckets
docs/
  admin-dashboard-research.md  industry reference + roadmap the panel is built from
  deployment.md        production hardening, PostgreSQL/Docker/TLS and backup guide
tools/
  extract-catalog.mjs    mirror → catalog.json + product images
scripts/
  backup.mjs         SQLite checkpoint + timestamped snapshot
deploy/
  nginx.conf         TLS reverse proxy for the production app
Dockerfile, docker-compose.yml   Postgres + app deployment stack
_reference/
  site-mirror/           static snapshot of the live site (reference only)
```

### Data model

- `Product` — slug, brand, category, condition, price/old price/**cost price**, storage, colour, battery,
  description, JSON-encoded `features`/`images`, stock, status, featured flag, views, rating and
  `stockedAt` (when the current batch was acquired, which drives ageing).
- `StockMovement` — the append-only inventory ledger: product link (nullable so history survives a
  delete) plus a name snapshot, type (`intake` / `sale` / `return` / `release` / `adjustment`), signed
  quantity, unit cost at the time, order/**purchase-order** reference, note, actor and timestamp, plus
  the **device** the line moved (`unitId` + a `unitSerial` snapshot) for tracked products.
- `ProductUnit` — one physical device of a product that tracks its units: serial/IMEI (unique per
  product), status (`in_stock` / `sold` / `faulty` / `returned`), its own condition, cost and note, its
  own acquisition date (per-device ageing), plus the order line it was sold on and the sale date. For a
  tracked product the devices are the stock: the catalogue count is the number of devices on hand and
  every ledger line names the device it moved.
- `Supplier` — name, contact person, phone, email, address, payment terms, notes and active flag.
  Deleting a supplier sets the PO's `supplierId` to null but keeps its `supplierName` snapshot.
- `PurchaseOrder` + `PurchaseOrderItem` — reference (`PO-YYYY-NNN`), supplier snapshot, status
  (`draft` / `ordered` / `partially-received` / `received` / `cancelled`), expected/ordered/received/
  cancelled dates, notes and total. Lines snapshot the product name and track ordered vs received
  quantities plus the agreed unit cost; the optional product link keeps history after a product delete.
- `Order` + `OrderItem` — order reference, customer details, city/emirate, address, notes, delivery or
  pickup, payment method, subtotal/delivery fee/discount snapshot/total, status, a `holdsStock` flag, an
  optional `customerId` link and line items that snapshot the product's cost at sale time (the product
  link is optional so history survives product deletion). Discount snapshots keep the code, type, value,
  amount and whether the redemption was released on cancellation, so historical invoices do not change
  when a code is edited or deleted.
- `Customer` — name, email, phone plus a normalized `phoneKey`, city, address, private notes, marketing
  consent and timestamps. Created automatically at checkout/reservation and matched on phone then email;
  deleting a profile keeps its orders (the link is set to null).
- `Message` — contact/trade-in enquiries, optional product link, read flag.
- `AdminUser` — email, display name, scrypt password hash, role (`owner` / `manager` / `staff`), the
  extra modules granted to that person on top of their role, their list preferences (saved views and
  hidden columns) and the active flag.
- `StoreSetting` — singleton row at `store` holding store contact/address, delivery fee, free-delivery
  threshold, VAT basis points, TRN, bank details and enabled payment methods.
- `Discount` — unique case-insensitive code, type (`percentage` / `fixed` / `free-delivery`), value
  (basis points for percentage, AED for fixed), minimum subtotal, usage limit/count, schedule and
  active flag.
- `RateLimitBucket` — throttling counters for login attempts, public forms and coupon previews, so
  the limits survive restarts and are shared by every app instance.
- `Order` operations fields — `paymentStatus` (unpaid / cod-pending / paid / partially-refunded /
  refunded), `paymentReference`, `paidAt`, `fulfilmentStatus` (unfulfilled / packed / shipped /
  delivered / collected), `carrier`, `trackingNumber`, `deliveredAt` and `refundedAmount`.
- `OrderReturn` + `OrderReturnItem` — a return per order with reason, notes, refund amount, status
  (requested / received / refunded / rejected), the lines involved and a `restocked` flag.
- `ActivityEvent` — the audit trail: actor, action (`order.status`, `order.payment`, `order.edited`,
  `product.updated`, `customer.updated`, `return.received`, `stock.intake`, `staff.updated`, …), entity,
  summary, optional JSON metadata and an optional `Order` relation. **Admin → Activity** turns it into a
  searchable cross-record log (owner + manager).

---

## Design notes

- Brand palette sampled from the original CSS: red `#f10e0e` / `#c60b0b`, deep maroon `#2b0a0a`,
  ink `#111214`, WhatsApp greens, `#e4e4e7` lines and `#f6f6f7` surfaces (see `src/app/globals.css`).
- Geist Sans/Mono via `next/font`, with reusable `.btn`, `.field`, `.card` and `.badge` component
  classes.
- All product imagery is local, so the site does not hotlink the live store. Photos uploaded through
  the admin are stored under `public/uploads/products/` and served by Next; pasted https image URLs
  are also supported: they load straight from their own site (`src/components/image.tsx`), so the
  image optimizer only ever resizes this shop's files and `next.config.ts` allows no remote hosts.
- Data pages are `force-dynamic`, so changes made in the admin panel appear immediately without a
  rebuild.

---

## Current limitations / possible next steps

- **English only — the admin panel.** The storefront is fully bilingual (English at `/`, Arabic at
  `/ar`), but the admin stays English: it is a back office, and the shop's staff are the same people
  who write the Arabic copy. The two storefronts share one component tree and one dictionary, so a
  change to the shop appears in both languages.
- **No online payment.** Checkout records the order only; the customer picks cash on delivery, pay in
  store or bank transfer and staff confirm by phone/WhatsApp. Add a gateway (Stripe/Telr/Tap) in
  `src/lib/actions/checkout.ts` if you want card payments.
- **Reservations do not hold stock.** The 24-hour reserve form creates a `reserved` order without
  touching inventory; full checkouts hold stock and release it if the order is cancelled or deleted.
- **Ageing is per product batch, not per unit.** `Product.stockedAt` tracks when the current batch was
  received, so a listing holding units from several purchases is aged as one lot. For a shop where most
  pre-owned devices are single units this is accurate; add serial/IMEI-level units if you need
  per-device age and warranty tracking.
- **Serial tracking is opt-in.** A product flagged *Track each device* keeps a device record per
  physical unit (serial, condition, cost, age) and its stock count and ledger are device-level, but a
  product that is not flagged still counts stock as a single number. IMEIs that were never captured
  show as *Serial to be recorded* — the device is tracked, the number is still missing, and the panel
  flags it until it is typed in.
- **Purchase order receipts are final.** Received units cannot be un-received; cancel the outstanding
  balance or use a reasoned stock adjustment to correct a mistake, so the ledger stays truthful. PO
  numbers are sequential per calendar year, and POs are printed/sent outside the app — there is no PDF
  or supplier-email integration yet.
- **Reporting exports are synchronous and read-only.** Sales/product/category/customer/returns CSVs are
  generated on request and capped naturally by the local SQLite dataset. Catalogue CSV import/export is
  available from Products, but scheduled report delivery and background imports are not built yet.
  Revenue uses confirmed + completed orders, product categories are the current assignments, and
  inventory is a live balance rather than a historical snapshot.
- **SQLite + local files.** Great for a single shop/server; migrate `datasource` to Postgres and move
  uploads to object storage before multi-instance deployment. Uploaded photos are written to
  `UPLOAD_DIR` (falling back to `public/uploads/products/`, git-ignored) by
  `src/app/api/admin/upload/route.ts` — that path works on a normal Node server but not on
  serverless/ephemeral filesystems. The PostgreSQL/Docker switch is step by step in
  [docs/deployment.md](docs/deployment.md).
- **Rate limits live in the database.** The login, form and coupon throttles keep their counters in a
  `RateLimitBucket` table, so they survive restarts and are shared by every instance.
- **No email/SMS notifications** on new orders or messages — the admin panel (dashboard worklist and
  the notification bell) is the inbox, and the order desk has ready-made **customer message templates**
  (English + Arabic) that open in WhatsApp or email. Sending them *for* you needs a provider, which is
  part of the deployment round.
- **Roles are role-wide, not per-user grants.** Owners, managers and staff get a fixed set of modules;
  per-user permissions and a cross-record audit viewer are still open. Account changes are logged in the
  dashboard activity feed, and deactivation/demotion applies on the next request.
- **VAT invoice.** Prices are treated as VAT-inclusive at the rate in **Admin → Settings** (5% by
  default) and split into net + VAT on the printed invoice. Enter the store TRN in Settings; until then
  the invoice prints a blank TRN line.
- **OneDrive caveat.** This folder is synced by OneDrive. The live database and uploads already point at
  `C:\Users\swiss\AppData\Local\SwissTechnology\` (see `.env`), but keep the folder itself out of the
  sync if you can — pause syncing while running `npm install` or `next build` if you see file-lock or
  `EPERM` errors, and exclude `node_modules` / `.next` from sync for best performance.

---

## Verification

```powershell
npm run build
npm run dev
```

Sign in at `/admin` (demo credentials above), add or edit a product, then confirm it appears on
`/shop` and its product page. Add a device to the cart, check out with name/email/phone/address, and
the order appears under **Admin → Orders** with its stock held; open its detail page to confirm the
purchase details and print it.

Order-desk flow to try end to end: open a pending order, **Edit order** to add a device (watch its
stock drop on the product page), set the payment to *Paid* with a reference, save a carrier and
tracking number, add an internal note, then record a return — mark it *received* to put the unit back
into stock and *Issue refund* to update the order totals. Print the **VAT invoice** and **packing slip**
from the order header or the Documents card, and switch the dashboard between 7 / 30 / 90 days and all
time to see the metrics and chart follow the range. Use **Message the customer** to send the order
confirmation in the customer's language, edit it if you like, and open it straight in WhatsApp.

Customer and margin flow: place two orders with the same phone number in different formats (`+971 50…`
then `050…`) and confirm they land on one **Customers** profile with two orders; edit its notes and
marketing consent, then use the WhatsApp button. In a product editor set a **cost price** and watch the
margin readout, the margin column on the products list, the **Gross margin** dashboard card and the
cost/profit lines in an order's total update. Products and customer changes now also appear in the
dashboard's recent-activity feed.

Inventory flow: open **Admin → Inventory** and check that units on hand × cost equals *capital tied
up*, then receive 2 units of a device with a supplier and watch the cost become the weighted average,
the batch age reset, the ledger gain an *Intake* line and the product editor's stock history update.
Adjust one unit out with a reason and see it recorded; place and cancel an order to watch a *Sale* and
*Release* pair appear with the order reference. Products show their days-on-hand under the stock badge,
and 90+ day units surface in the dashboard worklist.

Purchasing flow: open **Admin → Purchasing**, add a supplier, create a draft PO from the catalogue
(search includes sold-out products), then **Mark as ordered**. Set one line to a partial quantity and
**Receive delivery** — the PO becomes *Part received*, stock and weighted cost update, and a receipt
appears in both the PO and inventory ledger. Receive the balance to reach *Received*. Try deleting an
order with receipts (blocked), cancelling an ordered PO, and deleting its supplier (the PO keeps the
supplier name and receipt history). The dashboard worklist and notification bell flag deliveries due
today or overdue.

Settings and discounts flow: as the owner open **Admin → Settings**, change the delivery fee or free-
delivery threshold and confirm checkout totals update; toggle a payment method and confirm it disappears
from checkout; add a TRN and confirm it appears on the VAT invoice. Open **Admin → Discounts**, create a
percentage, fixed and free-delivery code, then try each at checkout with the minimum spend, an expired
code, a future code and store pickup. Place an order with a code, edit its quantity to confirm the
discount recalculates, then cancel it and confirm stock, usage count and `discountReleased` are restored.

Staff and roles flow: create a staff account under **Admin → Staff**, sign in as that user and confirm
the sidebar shows only products, inventory, orders, customers and messages; direct visits to reports,
purchasing, discounts, settings and staff should redirect with a permission notice. Promote the account
to manager (reports/purchasing/discounts become available, settings/staff stay blocked), reset its
password and sign in again, then deactivate it and confirm the old password can no longer access the
panel. Owner accounts cannot demote/deactivate themselves or remove the last active owner.

Serial flow: open a product, tick **Track each device individually** in the pricing & stock section,
save, then add the serial / IMEI of each device in the **Devices** panel (edit a device to set its own
condition, cost and note). The catalogue count follows the device records. Put one in the cart and
check out — the order line should show the serial, the VAT invoice and packing slip should print it,
the product's stock history should show a *Sale* line with that serial, and **Admin → Serials** should
list the device as sold with its order and customer. Raise the quantity to 2 in the order editor and
save: a second device should attach automatically. Cancel the order and confirm the device returns to
*In stock* and the count is restored. Receive stock from **Admin → Inventory** with the serials listed
one per line and confirm a device record and an *Intake* line per serial. Write a device off with a
stock adjustment and confirm it is marked *Faulty* and leaves the sellable count. Search the orders
list by serial to find the sale again later.

Catalogue flow: select several products on **Admin → Products** and apply a bulk status, featured,
category or percentage price change. Export the catalogue CSV, re-import it unchanged to confirm a
preview-first update, then import a new row and an updated row; check the preview, commit, matching by
slug and the inventory movements created for stock changes. Both catalogue export routes return 401
without an active session.

Reporting flow: open **Admin → Reports**, switch between 7 / 30 / 90 days, 12 months, all time and a
custom range, and check that the KPI deltas, revenue trend, category/product/customer/returns/inventory
breakdowns and purchasing position follow the selected dates. Download the six CSV datasets and confirm
the totals reconcile with the page — product, category and customer revenue should all equal booked
revenue, while inventory stock and capital should match the Inventory page. The report and catalogue
export endpoints return 401 when signed out.

Arabic flow: open `/ar` and check the layout flips to right-to-left with the Arabic wording, the
language switch in the header returns to the English shop, and every link stays inside `/ar`. Add a
device to the cart from an Arabic product page, open `/ar/cart` and `/ar/checkout` — the whole flow
(quantities, delivery/pickup, payment method, coupon field, order summary and the confirmation screen)
should be Arabic — and confirm the order lands in the admin panel in English. The Arabic content pages
(`/ar/about`, `/ar/faq`, `/ar/sell`, `/ar/contact`, `/ar/privacy`, `/ar/terms`) carry the same wording
the original site used.

Audit flow: open **Admin → Activity** and work through the filters — pick an area (orders, stock,
products, staff, settings…), narrow to one person, search a phrase, and change the range. Every row
should link to the record it touched, and *Show details* should reveal what actually changed. Sign in as
a staff account and confirm the page is refused and the nav hides it; a manager can read the log but
not the staff or settings pages.

Permissions flow: create a staff account and tick **Extra access → Reports** for them. Sign in as that
person: the nav gains *Reports* and the page opens; everything else stays closed. Back in the owner
account, untick the grant and save — the next request from that person is refused again, with no
re-login. *Store settings* and *Staff accounts* can never be granted away from the owner.

Saved views and columns: on **Admin → Products** (or Orders) filter the list — say category *iPhone* —
then open **Views** → *Save the current filters as a view*, name it, and confirm the view appears in the
list and in the badge count. Change the filters, apply the view, and check the list returns to the saved
state. Open **Columns**, hide *Price*, and confirm the column disappears and stays hidden after a
reload; re-open it and the column comes back. Views and column choices live on the staff account, so
they follow the person to another machine.
