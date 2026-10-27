# Admin dashboard research — industry reference, gap analysis & roadmap

_Compiled for the Swiss Technology storefront + admin rebuild. Sources are the public product
documentation of Shopify (the market leader), Medusa (open-source commerce platform), plus
established back-office UX conventions. Last updated: October 2026._

## Sources

| Source | What it informed |
| --- | --- |
| [Shopify — Navigating the admin](https://help.shopify.com/en/manual/shopify-admin/shopify-admin-overview) | Section map, ⌘K search, alerts feed, staff roles & permissions, apps/channels |
| [Shopify — Home page](https://help.shopify.com/en/manual/shopify-admin/shopify-home) | Dashboard anatomy: live metrics, order tasks, insight cards, per-user metric customisation |
| [Shopify — Productivity tools](https://help.shopify.com/en/manual/shopify-admin/productivity-tools) | Bulk actions, bulk editing, views/filters, column editor, timeline, media editor, CSV, shortcuts |
| [Shopify — Managing orders](https://help.shopify.com/en/manual/fulfillment/managing-orders) | Full order lifecycle: capture → fulfil → ship, returns, refunds, edits, draft orders, invoices |
| [Shopify — Discounts](https://help.shopify.com/en/manual/discounts) | Discount types, codes vs automatic, scheduling, combinations |
| [Medusa — Admin user guide](https://docs.medusajs.com/user-guide) | Sidebar IA, ⌘K palette, notifications centre, light/dark/system theme |
| [Medusa — Orders](https://docs.medusajs.com/user-guide/orders) | Order domains: payments, fulfilments, claims, exchanges, returns, draft orders |
| [Medusa — Products](https://docs.medusajs.com/user-guide/products) | Variants, categories, collections, options, import/export |
| [Medusa — Settings](https://docs.medusajs.com/user-guide/settings) | Store, users, regions, tax regions, return/refund reasons, sales channels, shipping, API keys |

---

## 1. The standard module map

Every mature commerce back office converges on the same top-level domains. Shopify groups them as
**Home · Orders · Products · Customers · Analytics/Reports · Marketing & Promotions · Discounts ·
Content · Sales channels & Apps · Settings**; Medusa groups them as **Orders · Products · Customers ·
Promotions · Price lists · Inventory · Settings** (store, users, regions, taxes, shipping, reasons).

| Domain | Typical contents | Priority for us |
| --- | --- | --- |
| **Home / Dashboard** | Live metric tiles, task queue, alerts, insights, recent activity, shortcuts | High (exists, needs depth) |
| **Orders** | List + detail, payment & fulfilment state, edits, returns, refunds, invoices, exports | High (partially exists) |
| **Products** | List + editor, media, categories, variants, stock, import/export, bulk edit | High (partially exists) |
| **Inventory** | Stock on hand, movements, low-stock, ageing, purchase orders | Medium–High |
| **Customers** | Profiles, order history, spend, segments, marketing consent, notes | Medium–High (missing) |
| **Discounts / Promotions** | Codes, automatic discounts, limits, scheduling, usage stats | Medium |
| **Analytics / Reports** | Sales, products, conversion, cohorts, exports, date ranges | Medium |
| **Messages / Inbox** | Contact + WhatsApp enquiries, trade-ins, replies | Exists (keep, extend) |
| **Content / CMS** | Banners, home sections, pages, FAQ, SEO fields | Medium |
| **Settings** | Store details, delivery fees, payment methods, VAT, staff & roles, notifications, audit log | Medium–High (missing) |

---

## 2. Dashboard (Home) anatomy — what "industry level" actually means

Shopify Home is the clearest reference:

1. **Live metric row (customisable per user)** — sessions, total sales, orders, conversion rate for a
   chosen date range and channel. Clicking a metric swaps the chart; each user picks their own four.
2. **Task queue ("order tasks")** — pending, countable, actionable items such as _capture a payment_,
   _fulfil an order_, _process a return_, _review high-risk orders_. This is the single most useful
   block: the dashboard answers "what must I do now?", not "here are some numbers".
3. **Insight cards** — automated observations ("sales to Dubai up +410% vs last week", streaks,
   top-5 changes), generated daily, each linking into a report.
4. **Alerts feed** — a notification centre for time-sensitive events (failed payments, compliance,
   completed background jobs), with read/unread state.
5. **Recommendations** — growth suggestions, dismissible, distinct from tasks.

Our dashboard and reports page now cover: range-aware revenue/orders/margin/customer cards and deltas,
daily/weekly/monthly/quarterly trend charts, a "needs your action" queue with one-click confirm,
payment mix, product/category/customer/returns/inventory breakdowns, purchasing position, and CSV
exports. What remains versus the reference is **deeper drill-down, conversion/cohort analysis,
scheduled reports, and per-user preferences.**

---

## 3. List & table UX patterns worth copying

Shopify's list pages are the gold standard:

- **Views** — `All / Active / Scheduled / Expired` defaults plus user-created views from any
  combination of search + filters, and columns, saved by name (rename, duplicate, delete).
- **Inline filter tokens** with `is / is not` and `and / or` logic inside one search bar; filters
  render as removable tags.
- **Column editor** — show/hide and reorder columns per view.
- **Bulk actions** — select N rows → edit fields, change status, change price, add tags, export.
- **Bulk editing** — spreadsheet-style editing of a field across many products (great for a price
  adjustment across a category).
- **Sorting** that resets on navigation, pagination ~50 rows.
- **Row-level quick actions** — status toggles, duplicates, archive instead of destructive delete.

We already have: status tabs with counts, text search, category filter, sort, per-row quick
actions, multi-select bulk actions (status, featured, category and percentage price changes) and
preview-first catalogue CSV import/export. Missing: saved views, column control and scheduled exports.

---

## 4. Order operations (the real back-office core)

A pre-owned electronics shop lives or dies on order handling. The reference lifecycle:

1. **New order** → confirmation → **payment captured** (or COD scheduled).
2. **Fulfilment** — pick, pack, ship or hand over; tracking number; partial fulfilments.
3. **Exceptions** — edit items, change shipping, refund full/partial, cancel, restock.
4. **Returns & exchanges** — return reasons, restocking, exchange items, refund method.
5. **Draft orders** — staff-created phone/in-person orders with a payment link (a big one for a
   WhatsApp-first shop), plus printing packing slips and invoices.
6. **Fraud/risk review** — flags for high-value COD orders, repeated cancellations.

Our current state (after the order-desk round): the full status workflow, payment/COD tracking, fulfilment
carrier/tracking, stocked order edits, returns/refunds as first-class objects, printable VAT invoices and
packing slips, and a per-order activity timeline. Still missing: staff-created draft orders with a payment
link, partial fulfilments, exports and fraud/risk review.

---

## 5. Trust, audit & permissions

- **Staff accounts with roles** — granular permissions (view orders, edit products, manage
  inventory, export customers, view reports). Even a two-person shop benefits: a technician should
  not see margins.
- **Timeline / activity log** per record — "who changed the price and when" (Shopify Timeline).
- **Audit trail** for destructive actions (delete product, cancel order, refund).

We now have three role levels (owner / manager / staff), owner-only account management with password
resets and safe deactivation, immediate permission changes on every protected request, and an
`ActivityEvent` trail on orders, products, customers, suppliers, purchase orders and staff changes.
Still missing: per-user permission grants and a searchable cross-record audit viewer.

---

## 6. Power-user & quality-of-life patterns

| Pattern | Why it matters |
| --- | --- |
| ⌘K / Ctrl-K command palette (search orders, products, customers; jump anywhere) | Fastest single UX win; both Shopify and Medusa ship it |
| Keyboard shortcuts (`G` then `P` for products) | Bulk operators live on the keyboard |
| Notifications bell with unread count | Replaces "check every page" anxiety |
| Light / dark / system theme | Long shifts at the counter |
| Saved views per user | Personal workflow |
| CSV import/export | Bulk catalogue work, supplier lists, accounting hand-off |
| Timeline on every record | Accountability |
| Media library + drag-drop uploads | Already partly done for products |
| Bulk actions from a selection | Price/status changes across many SKUs |
| Empty states & skeletons | Perceived speed |

---

## 7. The metrics that actually run a pre-owned store

Beyond vanity numbers, resale electronics businesses track:

- **Revenue** (gross / net of refunds) and **booked vs collected** (COD is only money once delivered).
- **Average order value** and **units per order**.
- **Conversion rate** (sessions → orders) and **cart abandonment**.
- **Sell-through rate** and **inventory ageing** (days since listed, days on hand) — the #1 profit
  lever in refurbished goods.
- **Gross margin per SKU** (cost price is now captured on products and order lines).
- **Time-to-confirm** and **time-to-deliver** (customer experience proxies).
- **Cancellation and return rate**, **COD failure rate**.
- **Repeat customer rate** and **top customers by spend**.
- **Reservation → sale conversion** (we already capture reservations).
- **Trade-in pipeline** volume and value (we already have the form).
- **Low-stock / days-of-cover** alerts.

---

## 8. Gap analysis — where we stand today

| Capability | Status | Notes |
| --- | --- | --- |
| Dashboard with KPIs + activity chart + task queue | ✅ Done | Date ranges, deltas, margin, worklist, notification bell |
| Products list + rich editor + image upload | ✅ Done | Cost price + margin, multi-select bulk actions, catalogue CSV import/export, saved views and column control |
| Orders list + detail + print + stock holding | ✅ Done | Payment, fulfilment, edits, returns, timeline, documents, discount snapshots |
| Messages inbox | ✅ Done | Could gain WhatsApp deep links + reply templates |
| Customers | ✅ Done | Auto-created profiles, history, spend, notes, consent, WhatsApp; segments still open |
| Discounts / coupons | ✅ Done | Percentage, fixed and free-delivery codes; min spend, schedule, usage limits, checkout revalidation and order snapshots |
| Inventory movements / ageing | ✅ Done | Ledger, ageing, capital tied up, receive/adjust, supplier POs with receipts; stocktake/transfers still open |
| Per-device (serial) tracking | ✅ Done | Opt-in device records with serial/IMEI, own condition/cost/age; device-level stock and ledger, receipts capture serials, warranty lookup page |
| Suppliers & purchase orders | ✅ Done | Directory, draft → ordered → received/cancelled, partial receiving, weighted landed cost, overdue worklist, safe deletes |
| Analytics / reports + date ranges | ✅ Done | 7 / 30 / 90 / 365 day, all-time and custom ranges; KPIs, trend, product/category/customer/returns/inventory breakdowns, CSV exports |
| Settings (store, delivery fees, VAT, payments) | ✅ Done | Owner-only singleton settings drive checkout, invoices and delivery rules |
| Staff & roles, audit log | ✅ Done | Owner / manager / staff roles, per-user extra-access grants, safe deactivation, password resets, immediate re-checks, and a searchable cross-record audit log at `/admin/activity` |
| ⌘K palette, dark mode | ⚠️ Partly done | Notification bell and Ctrl/⌘K command palette shipped (`command-palette.tsx`); dark mode still open |
| CSV import/export | ✅ Done | Reporting exports plus authenticated catalogue export, template, preview and commit import; scheduled exports still open |
| Content/CMS for banners & home sections | ❌ Missing | Home content is code |
| Arabic / RTL storefront | ✅ Done | Full storefront at `/ar` with the original site's Arabic chrome, a translated catalogue (descriptions, features, colours), one shared dictionary, RTL layout and a language switch |
| Reviews / ratings management | ⚠️ Data exists | Seeded rating fields, no admin UI |

---

## 9. Roadmap proposal

### Phase 1 — "Order desk" (make daily operations excellent)
1. **Order payment & COD tracking**: `paymentStatus` (unpaid / COD pending / paid / refunded),
   `paymentReference`, `fulfilmentStatus` (unfulfilled / packed / shipped / delivered / collected),
   tracking number + carrier, delivery date.
2. **Order timeline/audit**: every status change, stock change, staff action, note — with author.
3. **Order editing**: add/remove items, adjust delivery fee, re-price with permission, recompute
   totals, restock on removal.
4. **Returns & refunds**: return request → received → refund issued, with reason codes and restock.
5. **Draft orders / invoices**: create an order on behalf of a customer (WhatsApp/phone), printable
   VAT invoice (UAE 5%) and packing slip.

### Phase 2 — "Catalogue & customers"
6. **Customers**: CRM records (name, phone, email, addresses, notes), spend, order history,
   marketing consent; auto-link orders by phone/email.
7. **Bulk actions + CSV**: select rows → edit price/status/category/featured; import/export products.
8. **Cost price & margin**, plus **price history** on products.
9. **Inventory movements**: stock ledger (received / sold / returned / adjusted) and ageing report.
   **Shipped**, together with purchase orders: suppliers, expected stock, partial receipts, weighted
   landed cost and an overdue-delivery worklist.
10. **Discounts / coupon codes**: percentage, fixed, free delivery; limits, expiry, min spend,
    usage counter.

### Phase 3 — "Growth & polish"
11. **Analytics page**: date-range sales/product/customer reports, conversion, AOV, sell-through,
    ageing; CSV export. **✅ Shipped as `/admin/reports`** — see §12 for the delivered scope.
12. **Command palette (⌘K) + notifications bell + dark mode**.
13. **Saved views & column control** on orders/products/customers.
14. **Settings module**: store details, delivery fees/zones, payment methods, VAT rate, staff users
    & roles, audit log viewer.
15. **Content/CMS**: home hero, featured sections, banners, SEO fields.
16. **WhatsApp/email notifications** on new orders and trade-ins; reply templates.

### Quick wins we could ship immediately (hours, not days)
- Dashboard **date range selector** (7 / 30 / 90 days / all time) applied to every KPI.
- **Task queue expansion**: unpaid COD orders, orders pending > 48h, reservations expiring today,
  unread messages, zero-stock active products.
- **Notifications bell** in the admin shell (new orders + messages + low stock).
- **Order timeline** (even as a single `ActivityEvent` table) — instantly makes the panel feel real.
- **Customer records** created automatically from checkout (name/phone/email) + a Customers page.
- **⌘K palette** over products/orders/messages.

---

## 10. Implementation notes for our stack

- **Prisma additions**: `Customer`, `Supplier`, `PurchaseOrder`, `PurchaseOrderItem`, `Discount`,
  `StockMovement`, `ActivityEvent`, `StoreSetting`, `AdminUser.role/active`,
  `Order.paymentStatus/fulfilmentStatus/tracking/discount*`, `Product.costPrice`.
- **Saved views & UI preferences**: start with `localStorage` (no schema churn), move to
  `AdminUser.preferences` JSON when staff accounts land.
- **Command palette**: client component with a `/api/admin/search?q=` route returning grouped hits.
- **CSV**: generate in a route handler (`/api/admin/export/products.csv`), import via server action
  with a preview step.
- **Audit log**: write from the existing server actions — one helper `logActivity({ actor, action,
  entity, entityId, meta })`.
- **VAT**: UAE 5%; store `vatRate` in settings, print on invoices, keep prices tax-inclusive as
  customers see them today.
- **Charts**: keep the dependency-free CSS bar approach for dashboards; add a tiny chart lib only if
  we need real time series.

---

## 11. Recommendation

Start with **Phase 1 items 1, 2 and 4** plus the four quick wins: they turn the panel from "a
webshop admin" into "a shop operations tool" — payment/COD state and order timelines are what staff
touch every single day, and the task queue plus notifications convert the dashboard into a worklist.

---

## 12. Status — what shipped in this round

Implemented (October 2026):

- **Dashboard**: 7 / 30 / 90 / all-time range selector driving every KPI, period-over-period deltas,
  range-aware activity chart (daily / weekly / monthly buckets), expanded task worklist (confirmation,
  stale reservations, unpacked confirmations, COD collection, unread messages, out-of-stock, aged
  stock, open returns, purchase orders due or overdue), recent activity feed, best sellers scoped to the range.
- **Notifications bell**: sidebar + mobile top bar, live counts with deep links.
- **Order desk**: `paymentStatus` / `paymentReference` / `paidAt`, `fulfilmentStatus` / `carrier` /
  `trackingNumber` / `deliveredAt`, in-place order editing (add / remove / re-quantify lines with stock
  movement in a transaction, editable delivery fee), returns & refunds (`OrderReturn` +
  `OrderReturnItem`, restock on receipt, partial or full refunds updating the order's payment state),
  internal notes, a per-order **activity timeline** (`ActivityEvent`), payment + fulfilment filters on
  the orders list, and print-ready **VAT invoice** and **packing slip** documents.
- **Seed**: 17 demo orders spread over ~100 days with realistic payment/fulfilment/return/activity
  history, 15 order-linked customer profiles (two repeat buyers, backdated to first purchase) plus one
  hand-added profile, so every dashboard range, filter and CRM view has data. Six suppliers and six
  purchase orders cover draft, ordered, part received, received and cancelled states, with one overdue
  delivery for the worklist.
- **Customers CRM**: `Customer` records created automatically from checkout and reservations, matched
  on a normalized `phoneKey` then email so repeat buyers collapse into one profile. Searchable/sortable
  customer list with lifetime value, repeat-buyer count and marketing opt-ins; per-customer profile with
  order history, editable contact/address, private notes, consent flag, WhatsApp shortcut, activity log
  and safe delete (orders keep their snapshot). Hand-added profiles for phone/WhatsApp sales.
- **Cost price & margin**: `Product.costPrice` with a live margin readout in the editor and a margin
  column in the list; `OrderItem.costPrice` snapshots the cost at sale time so historical profit never
  shifts; **gross margin** KPI + period delta on the dashboard, and cost-of-goods/gross-profit lines on
  the order console. Product create/edit/status/duplicate/delete now write to the activity trail.
- **Inventory ledger & ageing**: new `StockMovement` model (intake / sale / return / release /
  adjustment) with signed quantity, unit cost, order or supplier reference, note and actor.
  `Product.stockedAt` powers 0–30 / 31–60 / 61–90 / 90+ ageing. The `/admin/inventory` page shows units
  on hand, capital tied up, retail value, potential margin, ageing bars, a value/age table, receive-stock
  (weighted-average cost + batch date), reasoned adjustments, and the last 40 ledger lines with type
  filters. Sales, cancellations, order edits, returns, deletions and product stock edits all write
  movements; product editors show per-product stock history; deleting a listing writes off its
  remaining units; 90+ day units appear in the dashboard worklist. The seed reconciles 58 movements
  (including 36 intakes) to current stock with zero mismatches.
- **Purchasing & suppliers**: `Supplier` directory with contact details, address, payment terms, notes
  and active/archived state. `PurchaseOrder` + `PurchaseOrderItem` use yearly sequential references
  (`PO-YYYY-NNN`) and the workflow `draft → ordered → partially-received → received` (plus `cancelled`).
  Drafts are the only editable state; ordered/part-received POs can be received line by line or in full,
  and receiving updates stock, the weighted-average landed cost, `stockedAt`, received quantities and an
  immutable intake ledger line linked to the PO reference in one transaction. Overdue deliveries feed
  both the dashboard worklist and notification bell. Orders with receipts cannot be deleted, cancellation
  keeps receipts/history, and supplier deletion preserves the PO's `supplierName` snapshot. The seed's
  old standalone iPhone restock is now a fully received PO, with additional partial/ordered/draft/
  received/cancelled examples.
- **Reports & analytics**: `/admin/reports` adds 7 / 30 / 90 day / 12 month / all-time presets plus a
  custom inclusive date range. The page shows booked revenue, gross profit, booked orders and average
  order with previous-period deltas; a revenue trend bucketed by day, week, month or quarter; payment
  mix with outstanding collections; category revenue and margin; top products; customer buyers/repeat
  buyers/new profiles and top spend; returns, refunds, reasons and restock counts; current stock value
  and ageing; signed stock flow from the ledger; and open purchasing value/units/overdue orders. A
  shared `src/lib/reporting.ts` service resolves the window and performs the same calculations for the
  page and the authenticated `/api/admin/reports/export` route, which downloads sales-line, product,
  category, customer, inventory and returns CSVs. The export route returns 401 without a session and
  neutralizes spreadsheet formula prefixes.

- **Store settings, staff & roles**: owner-only `/admin/settings` stores contact/address, delivery fee,
  free-delivery threshold, VAT basis points, TRN, bank details and payment-method toggles in the
  singleton `StoreSetting` row; checkout, invoices and delivery rules read it live. Owner-only staff
  management adds `AdminUser.role` (`owner` / `manager` / `staff`) and `active`, with safe last-owner
  rules, password resets and deactivation. Every protected page/action/export re-reads the account so
  changes apply immediately; the login page now ignores deactivated cookies instead of redirect-looping.
- **Discount codes**: `/admin/discounts` supports percentage (basis points), fixed-amount and
  free-delivery codes with minimum spend, start/end dates, usage limits and active state. Checkout
  previews a code and revalidates it inside the order transaction; orders snapshot code/type/value/amount,
  cancellation releases the redemption, and editing an order recalculates the snapshot.
- **Products bulk actions & catalogue CSV**: multi-select bulk status, featured, category and percentage
  price updates; authenticated catalogue CSV export and template; preview-first import with slug matching,
  row-level errors, 500-row / 1 MB caps, commit revalidation and inventory movements for stock changes.
  The importer handles camelCase columns and pipe-separated feature/image lists.

- **Per-device tracking (serials)**: products can be flagged to track every physical device. The
  `ProductUnit` model holds one record per device — serial/IMEI (unique per product), status
  (`in_stock` / `sold` / `faulty` / `returned`), its own condition, cost and note, its own acquisition
  date (per-device ageing), plus the order line it was sold on. For a tracked product the **devices are
  the stock**: the catalogue count is the number of devices on hand, and every ledger line names the
  device it moved (`StockMovement.unitId` + a `unitSerial` snapshot). Adding a device in the product
  editor, receiving stock (with serials listed one per line), receiving a purchase order, selling,
  cancelling, editing a line and receiving a return all move the count and the ledger together; a
  write-off marks the device `faulty` and keeps its history. Serials print on the VAT invoice and
  packing slip, show on the order console, and **Admin → Serials** is the warranty-claim lookup
  (status, condition, cost, age, the order and customer it was sold on, searchable by serial, device
  or brand). The order list can be searched by serial. Devices sold without a recorded IMEI are
  flagged *Serial to be recorded* rather than printing a placeholder.

- **Arabic / RTL storefront**: the shop is now fully bilingual — English at `/`, Arabic at `/ar`,
  right-to-left, with a language switch in the header and footer. The Arabic wording is the original
  site's own copy, extracted from the live-site mirror rather than machine-translated, and the
  **catalogue copy** (description, feature list, colour, battery label) is translated in
  `prisma/ar-catalog.json` and applied with `npm run db:sync-ar`; the product editor carries Arabic
  fields so staff can maintain it, and any missing translation falls back to English. The two
  storefronts share one component tree and one dictionary (`src/i18n/copy.ts` + a client copy context),
  so a change to the shop appears in both languages; the admin panel stays English because it is a back
  office. The Arabic route group mirrors the English one: home, shop, product, cart, checkout,
  wishlist, plus about / faq / sell / contact / privacy / terms.

- **Cross-record audit log**: `/admin/activity` turns the `ActivityEvent` trail into a searchable log
  for owners and managers — filter by area (orders, stock, products, customers, suppliers, purchase
  orders, discounts, staff, settings), by person, by free text and by date range; every row links to
  the record it touched and expands to the structured details of what changed. The dashboard's activity
  feed links straight into it.

- **Customer message templates**: the order desk can now send the everyday messages without leaving
  the panel. Four templates — *order received*, *ready for collection*, *payment reminder* and *status
  update* — exist in **English and Arabic**, pre-filled with the reference, items, total and the
  delivery/pickup details. Staff can edit the wording, then send it on WhatsApp (a `wa.me` link to the
  customer, number normalised to a country code), by email, or copy it to the clipboard. The orders
  list has a one-click *Message on WhatsApp* per order. This is the manual half of the notifications
  story; sending automatically still needs a provider and a public URL.

- **Per-user permission grants**: roles stay the baseline (owner / manager / staff), and the owner can
  grant extra modules per staff account from the staff editor — "Extra access" adds Reports,
  Purchasing, Discounts, the Activity log or the device serials on top of whatever the role already
  allows, while *Store settings* and *Staff accounts* stay owner-only and can never be granted away.
  Every page and server action now asks for a module (`requirePermission`) rather than a role, the
  sidebar is filtered by the same list, and the permission set is re-read from the database on each
  request, so a grant or a revoke applies immediately.
- **Saved views & column control**: any filter combination on the products or orders list can be
  saved as a named view and re-applied in one click ("iPhones only", "COD to collect"); the products
  table also has a column editor that hides the columns you never look at. Both live on the staff
  account (`AdminUser.preferences`), so they follow the person between devices, with a browser copy for
  instant paint.

Still open from the roadmap: CMS, dark mode, scheduled report delivery, and automatic
email/WhatsApp notifications. (The Ctrl/⌘K command palette has since shipped.)
