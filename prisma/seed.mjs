// Seeds the database from the catalog extracted out of the mirrored site.
// Usage: npm run db:seed   (empty database)
//        npm run db:reset  (wipes products, orders and customers first)
import { PrismaClient } from '@prisma/client';
import { randomBytes, scryptSync } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const prisma = new PrismaClient();
const ROOT = path.resolve(import.meta.dirname, '..');

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@swisstechnology.ae';

// The first owner's password. There is deliberately no well-known default:
// ADMIN_PASSWORD is used when set, otherwise a one-off password is generated
// and printed once. Seeding a production database requires ADMIN_PASSWORD.
function initialAdminPassword() {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim();
  if (fromEnv) {
    if (fromEnv.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters.');
    return { password: fromEnv, generated: false };
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Set ADMIN_PASSWORD before seeding a production database.');
  }
  return { password: randomBytes(12).toString('base64url'), generated: true };
}

// Sample suppliers, orders, customers, messages and purchase orders. On by
// default for local development, off in production; SEED_DEMO=1 / SEED_DEMO=0
// overrides either way.
const DEMO = process.env.SEED_DEMO
  ? process.env.SEED_DEMO === '1'
  : process.env.NODE_ENV !== 'production';

// The seed starts by deleting every order, customer and product. It refuses to
// do that to a database that already holds data unless run with --reset.
const RESET = process.argv.includes('--reset');

async function main() {
  const catalog = JSON.parse(await fs.readFile(path.join(ROOT, 'prisma', 'catalog.json'), 'utf8'));
  // Arabic storefront copy, keyed by slug.
  const arCatalog = JSON.parse(await fs.readFile(path.join(ROOT, 'prisma', 'ar-catalog.json'), 'utf8'));
  const [productCount, orderCount] = await Promise.all([prisma.product.count(), prisma.order.count()]);
  if ((productCount > 0 || orderCount > 0) && !RESET) {
    throw new Error(
      `The database already holds ${productCount} products and ${orderCount} orders. ` +
        'Seeding deletes all of them — run `npm run db:reset` only if that is what you want.',
    );
  }

  // Settle the owner's password before anything is written, so a missing
  // ADMIN_PASSWORD stops the seed instead of leaving a half-seeded database.
  const existingAdmin = await prisma.adminUser.findUnique({ where: { email: ADMIN_EMAIL } });
  const adminPassword = existingAdmin ? null : initialAdminPassword();

  console.log(`Seeding ${catalog.length} products${DEMO ? ' with sample data' : ''}...`);

  // Wipe the catalogue so re-running the seed is idempotent.
  await prisma.activityEvent.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.orderReturnItem.deleteMany();
  await prisma.orderReturn.deleteMany();
  await prisma.activityEvent.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.message.deleteMany();
  await prisma.product.deleteMany();

  const featuredSlugs = new Set([
    'macbook-pro-16-m3-pro-512gb',
    'samsung-galaxy-s24-ultra-512gb',
    'iphone-15-pro-max-256gb',
    'airpods-max',
  ]);

  const created = [];
  for (const [index, p] of catalog.entries()) {
    // Realistic buy-in cost: 74–88% of the selling price, i.e. a 12–26% margin.
    // The last catalogue entry keeps no cost so the "no cost set" state shows up.
    // Without sample data the catalogue goes in as-is: no invented costs,
    // "was" prices, view counts or batch ages — the shop fills those in.
    const costPrice = !DEMO || index === catalog.length - 1
      ? 0
      : Math.round((p.price * (0.74 + Math.random() * 0.14)) / 10) * 10;
    const product = await prisma.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        category: p.category,
        condition: p.condition,
        price: p.price,
        costPrice,
        oldPrice: DEMO && Math.random() < 0.25 ? Math.round((p.price * 1.12) / 10) * 10 : null,
        storage: p.storage,
        color: p.color,
        battery: p.battery,
        description: p.description,
        features: JSON.stringify(p.features || []),
        images: JSON.stringify(p.images || []),
        descriptionAr: arCatalog[p.slug]?.description ?? null,
        featuresAr: JSON.stringify(arCatalog[p.slug]?.features || []),
        colorAr: arCatalog[p.slug]?.color ?? null,
        batteryAr: arCatalog[p.slug]?.battery ?? null,
        stock: DEMO ? 3 + Math.floor(Math.random() * 4) : 1,
        status: 'active',
        featured: featuredSlugs.has(p.slug),
        views: DEMO ? p.views || Math.floor(Math.random() * 40) : 0,
        rating: p.rating,
        reviewCount: p.reviewCount ?? 0,
        createdAt: DEMO ? new Date(Date.now() - Math.floor(Math.random() * 45) * 86400000) : new Date(),
        // A spread of batch ages so the ageing report has something to show.
        stockedAt: DEMO ? new Date(Date.now() - (3 + Math.floor(Math.random() * 118)) * 86400000) : new Date(),
      },
    });
    created.push(product);
  }
  console.log(`  created ${created.length} products`);

  // Store-wide settings used by checkout, delivery and tax invoices.
  await prisma.storeSetting.upsert({
    where: { id: 'store' },
    update: {},
    create: {
      id: 'store',
      storeName: 'Swiss Technology',
      email: 'office.swisstechnology@gmail.com',
      phone: '+971 56 789 4691',
      whatsapp: '971567894691',
      street: 'Shop No. A4, Smart Orbit Electronic Market, Industrial Area 2',
      city: 'Sharjah',
      country: 'United Arab Emirates',
      trn: '',
      // A real store starts as in-store pickup paid at the counter; the sample
      // data keeps every option on so all order types have something to show.
      deliveryEnabled: DEMO,
      deliveryFee: 25,
      freeDeliveryOver: 1000,
      vatRate: 500,
      codEnabled: DEMO,
      payInStoreEnabled: true,
      bankTransferEnabled: DEMO,
    },
  });
  console.log('  store settings ready');

  // Default admin account
  if (adminPassword) {
    const { password, generated } = adminPassword;
    await prisma.adminUser.create({
      data: {
        email: ADMIN_EMAIL,
        name: 'Store Admin',
        passwordHash: hashPassword(password),
        role: 'owner',
      },
    });
    console.log(
      generated
        ? `  created admin ${ADMIN_EMAIL} with a generated password: ${password}\n` +
            '  (shown only now — set ADMIN_PASSWORD before seeding to choose your own)'
        : `  created admin ${ADMIN_EMAIL} with the password from ADMIN_PASSWORD`,
    );
  } else {
    console.log(`  admin ${ADMIN_EMAIL} already exists`);
  }

  if (!DEMO) {
    await closeLedger();
    console.log('\nSeed complete (catalogue only — no sample orders, customers or suppliers).');
    return;
  }

  // Suppliers and their contact/commercial details. One is archived so the
  // directory filter and archived labelling have real data to show.
  const supplierSeeds = [
    {
      key: 'gulf',
      name: 'Gulf Devices Trading LLC',
      contactName: 'Rashid Al Mansoori',
      phone: '+971 4 555 0123',
      email: 'rashid@gulfdevices.ae',
      address: 'Murshid Bazaar, Deira, Dubai',
      paymentTerms: 'Net 14',
      notes: 'Main iPhone and MacBook source. Sealed boxes with UAE warranty. Cut-off for next-day delivery is 2pm.',
      active: true,
      since: 420,
    },
    {
      key: 'emirates',
      name: 'Emirates Mobile Wholesale',
      contactName: 'Layla Hassan',
      phone: '+971 4 555 0188',
      email: 'layla@emiratesmobile.ae',
      address: 'Al Quoz Industrial 3, Dubai',
      paymentTerms: 'Net 30',
      notes: 'Strong on Samsung and Google. Minimum order 5 units for free delivery. Returns accepted within 7 days.',
      active: true,
      since: 365,
    },
    {
      key: 'techsource',
      name: 'TechSource FZE',
      contactName: 'Omar Farooq',
      phone: '+971 6 555 0144',
      email: 'omar@techsource.ae',
      address: 'SAIF Zone, Sharjah',
      paymentTerms: '50% deposit',
      notes: 'Laptops and audio. Confirms stock by WhatsApp before dispatch. Lead time 3–5 working days.',
      active: true,
      since: 310,
    },
    {
      key: 'palm',
      name: 'Palm Repairs & Parts',
      contactName: 'Sara Nasser',
      phone: '+971 4 555 0199',
      email: 'sara@palmrepairs.ae',
      address: 'Al Nahda, Sharjah',
      paymentTerms: 'Cash on delivery',
      notes: 'Accessories and spare parts. Small orders welcome; invoices sent with the driver.',
      active: true,
      since: 240,
    },
    {
      key: 'northern',
      name: 'Northern Gulf Traders',
      contactName: 'Yusuf Khan',
      phone: '+971 7 555 0177',
      email: 'yusuf@northerngulf.ae',
      address: 'Al Hamra Industrial Zone, Ras Al Khaimah',
      paymentTerms: 'Net 21',
      notes: 'Tablets and wearables. Occasional clearance lots — ask for the weekly list.',
      active: true,
      since: 190,
    },
    {
      key: 'eco',
      name: 'EcoTrade FZE',
      contactName: 'Nadia Rahman',
      phone: '+971 4 555 0166',
      email: 'nadia@ecotrade.ae',
      address: 'Jebel Ali Free Zone, Dubai',
      paymentTerms: 'Net 30',
      notes: 'Archived — pricing no longer competitive for our current mix.',
      active: false,
      since: 520,
    },
  ];

  const suppliers = {};
  for (const { key, since, ...supplier } of supplierSeeds) {
    const record = await prisma.supplier.create({
      data: { ...supplier, createdAt: new Date(Date.now() - since * 86400000) },
    });
    suppliers[key] = record;
    await prisma.activityEvent.create({
      data: {
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        action: 'supplier.created',
        entityType: 'supplier',
        entityId: record.id,
        summary: `Supplier added — ${record.name}`,
        createdAt: record.createdAt,
      },
    });
  }
  console.log(`  created ${supplierSeeds.length} suppliers`);

  // A few realistic enquiries
  const messages = [
    {
      name: 'Ahmed Al Mansoori',
      email: 'ahmed.m@example.ae',
      phone: '+971 50 123 4567',
      subject: 'Battery health question',
      body: 'Is the battery health on the iPhone 14 Pro still above 90%? Can I see a screenshot before buying?',
      read: false,
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      phone: '+971 55 765 4321',
      subject: 'Delivery to Dubai',
      body: 'Do you deliver to Business Bay? What are the delivery fees and how long does it take?',
      read: false,
    },
    {
      name: 'Marc Dubois',
      email: 'marc.dubois@example.fr',
      phone: '+971 52 998 1122',
      subject: 'Trade-in valuation',
      body: 'I have an iPhone 12 Pro 128GB in good condition. What would you offer for a trade-in against the 15 Pro Max?',
      read: true,
    },
  ];
  for (const m of messages) {
    await prisma.message.create({
      data: { ...m, createdAt: new Date(Date.now() - Math.floor(Math.random() * 10) * 86400000) },
    });
  }
  console.log(`  created ${messages.length} messages`);

  // A realistic spread of cart checkouts, reservations and completed sales.
  const pick = (slug) => created.find((p) => p.slug === slug);
  const PAYMENT_LABELS = {
    'cash-on-delivery': 'Cash on delivery',
    'pay-in-store': 'Pay in store',
    'bank-transfer': 'Bank transfer',
  };
  const FULFILMENT_LABELS = {
    unfulfilled: 'Unfulfilled',
    packed: 'Packed',
    shipped: 'Shipped',
    delivered: 'Delivered',
    collected: 'Collected in store',
  };
  const orders = [
    { customer: 'Fatima R.', email: 'fatima.r@example.ae', phone: '+971 50 222 3344', emirate: 'Ajman', address: 'Al Nuaimia 1, Villa 22', fulfillment: 'delivery', paymentMethod: 'cash-on-delivery', status: 'pending', paymentStatus: 'cod-pending', fulfilmentStatus: 'unfulfilled', daysAgo: 0, items: [['iphone-15-pro-max-256gb', 1]] },
    { customer: 'Omar H.', email: 'omar.h@example.ae', phone: '+971 55 404 9911', emirate: null, address: null, fulfillment: 'pickup', paymentMethod: 'pay-in-store', status: 'pending', paymentStatus: 'unpaid', fulfilmentStatus: 'unfulfilled', daysAgo: 0, items: [['airpods-max', 1]] },
    { customer: 'James T.', email: 'james.t@example.com', phone: '+971 56 111 2233', emirate: null, address: null, fulfillment: 'pickup', paymentMethod: 'pay-in-store', status: 'reserved', paymentStatus: 'unpaid', fulfilmentStatus: 'unfulfilled', daysAgo: 1, items: [['macbook-pro-16-m3-pro-512gb', 1]] },
    { customer: 'Aisha B.', email: 'aisha.b@example.ae', phone: '+971 50 778 1122', emirate: 'Dubai', address: 'Business Bay, Tower 3, Apt 1802', fulfillment: 'delivery', paymentMethod: 'bank-transfer', status: 'confirmed', paymentStatus: 'paid', paymentReference: 'TRF-884210', fulfilmentStatus: 'packed', carrier: 'Own driver', daysAgo: 2, items: [['samsung-galaxy-s24-ultra-512gb', 1]] },
    { customer: 'Sara K.', email: 'sara.k@example.ae', phone: '+971 54 909 8877', emirate: 'Sharjah', address: 'Al Nahda St, Building 4, Apt 21', fulfillment: 'delivery', paymentMethod: 'cash-on-delivery', status: 'completed', paymentStatus: 'paid', fulfilmentStatus: 'delivered', carrier: 'Own driver', daysAgo: 3, items: [['ipad-air-5th-gen-64gb-wi-fi', 1], ['apple-pencil-2nd-generation', 1]] },
    { customer: 'Yousef M.', email: 'yousef.m@example.ae', phone: '+971 52 331 7788', emirate: null, address: null, fulfillment: 'pickup', paymentMethod: 'cash-on-delivery', status: 'completed', paymentStatus: 'paid', fulfilmentStatus: 'collected', carrier: 'Store pickup', daysAgo: 4, items: [['iphone-13-128gb', 1]] },
    { customer: 'Hannah L.', email: 'hannah.l@example.com', phone: '+971 58 220 4455', emirate: 'Abu Dhabi', address: 'Corniche Rd, Tower A, Apt 905', fulfillment: 'delivery', paymentMethod: 'cash-on-delivery', status: 'confirmed', paymentStatus: 'cod-pending', fulfilmentStatus: 'shipped', carrier: 'Aramex', trackingNumber: 'ARX-55812094', daysAgo: 5, items: [['apple-watch-ultra-2-49mm', 1]] },
    { customer: 'Khalid S.', email: 'khalid.s@example.ae', phone: '+971 50 908 7712', emirate: 'Ajman', address: 'Al Rashidiya 2, Street 12', fulfillment: 'delivery', paymentMethod: 'cash-on-delivery', status: 'completed', paymentStatus: 'paid', fulfilmentStatus: 'delivered', carrier: 'Own driver', daysAgo: 7, items: [['iphone-15-128gb', 1]] },
    { customer: 'Rania A.', email: 'rania.a@example.ae', phone: '+971 56 771 2200', emirate: 'Dubai', address: 'Jumeirah 1, Villa 7', fulfillment: 'delivery', paymentMethod: 'cash-on-delivery', status: 'cancelled', paymentStatus: 'unpaid', fulfilmentStatus: 'unfulfilled', daysAgo: 8, items: [['ipad-10th-generation-64gb-wi-fi', 1]] },
    { customer: 'Daniel V.', email: 'daniel.v@example.com', phone: '+971 55 118 6644', emirate: 'Dubai', address: 'Dubai Marina, Tower 9, Apt 3301', fulfillment: 'delivery', paymentMethod: 'bank-transfer', status: 'completed', paymentStatus: 'paid', paymentReference: 'TRF-771203', fulfilmentStatus: 'delivered', carrier: 'Emirates Post', trackingNumber: 'EP-33201977', daysAgo: 9, items: [['macbook-air-13-m2-256gb', 1]] },
    { customer: 'Noura F.', email: 'noura.f@example.ae', phone: '+971 54 660 3311', emirate: null, address: null, fulfillment: 'pickup', paymentMethod: 'pay-in-store', status: 'completed', paymentStatus: 'paid', fulfilmentStatus: 'collected', carrier: 'Store pickup', daysAgo: 11, items: [['garmin-fenix-7', 1]] },
    { customer: 'Ethan P.', email: 'ethan.p@example.com', phone: '+971 52 445 9900', emirate: 'Ajman', address: 'Al Jurf 3, Street 8', fulfillment: 'delivery', paymentMethod: 'cash-on-delivery', status: 'pending', paymentStatus: 'cod-pending', fulfilmentStatus: 'unfulfilled', daysAgo: 1, items: [['google-pixel-8-128gb', 1]] },
    // Older history so the 30 / 90 day / all-time dashboard ranges have data.
    { customer: 'Fatima R.', email: 'fatima.r@example.ae', phone: '+971 50 222 3344', emirate: 'Ajman', address: 'Al Nuaimia 1, Villa 22', fulfillment: 'delivery', paymentMethod: 'cash-on-delivery', status: 'completed', paymentStatus: 'paid', fulfilmentStatus: 'delivered', carrier: 'Own driver', daysAgo: 20, items: [['iphone-14-pro-256gb', 1]] },
    { customer: 'Bilal Q.', email: 'bilal.q@example.ae', phone: '+971 55 990 2211', emirate: null, address: null, fulfillment: 'pickup', paymentMethod: 'bank-transfer', status: 'completed', paymentStatus: 'paid', paymentReference: 'TRF-664410', fulfilmentStatus: 'collected', carrier: 'Store pickup', daysAgo: 27, items: [['oneplus-12-256gb', 1]] },
    { customer: 'Lina M.', email: 'lina.m@example.ae', phone: '+971 56 220 4477', emirate: null, address: null, fulfillment: 'pickup', paymentMethod: 'pay-in-store', status: 'cancelled', paymentStatus: 'unpaid', fulfilmentStatus: 'unfulfilled', daysAgo: 33, items: [['xiaomi-14-ultra-512gb', 1]] },
    { customer: 'Khalid S.', email: 'khalid.s@example.ae', phone: '+971 50 908 7712', emirate: 'Ajman', address: 'Al Rashidiya 2, Street 12', fulfillment: 'delivery', paymentMethod: 'cash-on-delivery', status: 'completed', paymentStatus: 'paid', fulfilmentStatus: 'delivered', carrier: 'Own driver', daysAgo: 45, items: [['dell-xps-13-i7-16gb-512gb', 1]] },
    { customer: 'Arjun N.', email: 'arjun.n@example.com', phone: '+971 52 664 9900', emirate: 'Dubai', address: 'Deira, Al Rigga Rd, Apt 808', fulfillment: 'delivery', paymentMethod: 'bank-transfer', status: 'completed', paymentStatus: 'paid', paymentReference: 'TRF-512098', fulfilmentStatus: 'delivered', carrier: 'DHL', trackingNumber: 'DHL-9912045', daysAgo: 70, items: [['ipad-mini-6th-gen-64gb', 1]] },
  ];

  let n = 1042;
  const seededOrders = [];

  // Customer records, matched on the normalized phone so repeat buyers collapse
  // into one profile (same rule as src/lib/customers.ts). Profiles are backdated
  // to just before each customer's first order.
  const phoneKey = (value) => value.replace(/\D/g, '').replace(/^00/, '').replace(/^971/, '').replace(/^0/, ''); // as src/lib/customers.ts
  const customerGroups = new Map();
  for (const o of orders) {
    const key = phoneKey(o.phone);
    const group = customerGroups.get(key);
    if (!group) {
      customerGroups.set(key, { sample: o, earliestDaysAgo: o.daysAgo });
    } else if (o.daysAgo > group.earliestDaysAgo) {
      group.earliestDaysAgo = o.daysAgo;
    }
  }
  const customersByKey = new Map();
  for (const [key, group] of customerGroups) {
    const o = group.sample;
    const customer = await prisma.customer.create({
      data: {
        name: o.customer,
        email: o.email.toLowerCase(),
        phone: o.phone,
        phoneKey: key,
        emirate: o.emirate,
        address: o.address,
        marketingConsent: ['Fatima R.', 'Khalid S.', 'Noura F.'].includes(o.customer),
        createdAt: new Date(Date.now() - (group.earliestDaysAgo + 2) * 86400000),
      },
    });
    customersByKey.set(key, customer);
  }
  const customerFor = (o) => customersByKey.get(phoneKey(o.phone));

  for (const o of orders) {
    const lines = o.items
      .map(([slug, qty]) => ({ product: pick(slug), qty }))
      .filter((line) => line.product);
    if (!lines.length) continue;

    const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.qty, 0);
    // Mirrors deliveryFeeFor() from src/lib/site.ts.
    const deliveryFee = o.fulfillment === 'pickup' || subtotal >= 1000 ? 0 : 25;
    const holdsStock = o.status !== 'cancelled';
    const createdAt = new Date(Date.now() - o.daysAgo * 86400000 - Math.floor(Math.random() * 8) * 3600000);
    const shipped = o.fulfilmentStatus === 'shipped';
    const done = o.fulfilmentStatus === 'delivered' || o.fulfilmentStatus === 'collected';
    const paid = o.paymentStatus === 'paid';
    const buyer = customerFor(o);

    const order = await prisma.order.create({
      data: {
        reference: `SWT-${n++}`,
        customerId: buyer.id,
        customer: o.customer,
        email: o.email,
        phone: o.phone,
        emirate: o.emirate,
        address: o.address,
        fulfillment: o.fulfillment,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        paymentReference: o.paymentReference ?? null,
        paidAt: paid ? new Date(createdAt.getTime() + 26 * 3600000) : null,
        fulfilmentStatus: o.fulfilmentStatus,
        carrier: o.carrier ?? null,
        trackingNumber: o.trackingNumber ?? null,
        deliveredAt: done ? new Date(createdAt.getTime() + 30 * 3600000) : null,
        subtotal,
        deliveryFee,
        total: subtotal + deliveryFee,
        status: o.status,
        holdsStock,
        createdAt,
        items: {
          create: lines.map((line) => ({
            productId: line.product.id,
            name: line.product.name,
            price: line.product.price,
            costPrice: line.product.costPrice,
            qty: line.qty,
          })),
        },
      },
      include: { items: true },
    });
    seededOrders.push(order);

    // Orders that hold stock reduce the catalogue, like a real checkout would.
    // Cancelled orders still show the stock moving out and back in on the ledger.
    for (const line of lines) {
      if (holdsStock) {
        await prisma.product.update({
          where: { id: line.product.id },
          data: { stock: { decrement: line.qty } },
        });
      }
      await prisma.stockMovement.create({
        data: {
          productId: line.product.id,
          productName: line.product.name,
          type: 'sale',
          qty: -line.qty,
          unitCost: line.product.costPrice,
          reference: order.reference,
          note: o.fulfillment === 'pickup' ? 'Online order · store pickup' : 'Online order · delivery',
          actorName: o.customer,
          actorEmail: o.email,
          createdAt,
        },
      });
      if (!holdsStock) {
        await prisma.stockMovement.create({
          data: {
            productId: line.product.id,
            productName: line.product.name,
            type: 'release',
            qty: line.qty,
            unitCost: line.product.costPrice,
            reference: order.reference,
            note: 'Order cancelled — stock released',
            actorName: 'Store Admin',
            actorEmail: ADMIN_EMAIL,
            createdAt: new Date(createdAt.getTime() + 6 * 3600000),
          },
        });
      }
    }

    // Activity trail, mirroring what the admin actions log in the real app.
    const timeline = [
      {
        at: 0,
        action: 'order.created',
        actorName: o.customer,
        actorEmail: o.email,
        summary: `Order placed online — ${o.fulfillment === 'pickup' ? 'store pickup' : 'delivery'}, ${(PAYMENT_LABELS[o.paymentMethod] ?? o.paymentMethod).toLowerCase()}, AED ${(subtotal + deliveryFee).toLocaleString('en-AE')}`,
      },
    ];
    if (o.status === 'confirmed' || o.status === 'completed') {
      timeline.push({ at: 4, action: 'order.status', actorName: 'Store Admin', actorEmail: ADMIN_EMAIL, summary: 'Status changed from pending to confirmed' });
    }
    if (paid) {
      timeline.push({
        at: 26,
        action: 'order.payment',
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        summary: `Payment ${o.paymentStatus === 'paid' && o.paymentMethod === 'cash-on-delivery' ? 'COD pending → Paid (collected)' : 'Unpaid → Paid'}${o.paymentReference ? ` (${o.paymentReference})` : ''}`,
      });
    }
    if (o.fulfilmentStatus !== 'unfulfilled') {
      timeline.push({
        at: shipped || done ? 28 : 12,
        action: 'order.fulfilment',
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        summary: `Fulfilment Unfulfilled → ${FULFILMENT_LABELS[o.fulfilmentStatus] ?? o.fulfilmentStatus}${o.carrier ? ` (${o.carrier}${o.trackingNumber ? ` · ${o.trackingNumber}` : ''})` : ''}`,
      });
    }
    if (o.status === 'completed') {
      timeline.push({ at: 30, action: 'order.status', actorName: 'Store Admin', actorEmail: ADMIN_EMAIL, summary: 'Status changed from confirmed to completed' });
    }
    if (o.status === 'cancelled') {
      timeline.push({ at: 6, action: 'order.status', actorName: 'Store Admin', actorEmail: ADMIN_EMAIL, summary: 'Status changed from pending to cancelled' });
    }

    for (const event of timeline) {
      await prisma.activityEvent.create({
        data: {
          actorName: event.actorName,
          actorEmail: event.actorEmail,
          action: event.action,
          entityType: 'order',
          entityId: order.id,
          orderId: order.id,
          summary: event.summary,
          createdAt: new Date(createdAt.getTime() + event.at * 3600000),
        },
      });
    }
  }
  console.log(`  created ${orders.length} sample orders with payment, fulfilment and activity history`);
  console.log(`  created ${customersByKey.size} customer profiles (including repeat buyers)`);

  // The busiest repeat buyer gets an online account, so My account can be
  // tried straight away (sign in with their mobile number or email).
  const [topBuyer] = await prisma.order.groupBy({
    by: ['customerId'],
    where: { customerId: { not: null } },
    _count: { customerId: true },
    orderBy: { _count: { customerId: 'desc' } },
    take: 1,
  });
  if (topBuyer?.customerId) {
    const shopperPassword = process.env.DEMO_CUSTOMER_PASSWORD?.trim() || randomBytes(9).toString('base64url');
    const shopper = await prisma.customer.update({
      where: { id: topBuyer.customerId },
      data: {
        passwordHash: hashPassword(shopperPassword),
        accountCreatedAt: new Date(Date.now() - 40 * 86400000),
        lastLoginAt: new Date(Date.now() - 2 * 86400000),
      },
    });
    await prisma.order.updateMany({ where: { customerId: shopper.id }, data: { inAccount: true } });
    const saved = await prisma.product.findMany({ where: { status: 'active' }, orderBy: { price: 'desc' }, take: 3, select: { id: true } });
    for (const product of saved) {
      await prisma.wishlistItem.create({ data: { customerId: shopper.id, productId: product.id } });
    }
    console.log(`  created demo shopper account ${shopper.phone} / ${shopper.email} with password: ${shopperPassword}`);
  }

  // One hand-added profile with no orders yet, to exercise the empty state.
  const maya = await prisma.customer.create({
    data: {
      name: 'Maya K.',
      email: 'maya.k@example.ae',
      phone: '+971 50 441 2299',
      phoneKey: '504412299',
      emirate: 'Dubai',
      address: 'Downtown, Burj Views, Apt 1204',
      notes: 'Wants a call when the iPhone 16 Pro lands. Prefers WhatsApp.',
      marketingConsent: true,
      createdAt: new Date(Date.now() - 12 * 86400000),
    },
  });
  await prisma.activityEvent.create({
    data: {
      actorName: 'Store Admin',
      actorEmail: ADMIN_EMAIL,
      action: 'customer.created',
      entityType: 'customer',
      entityId: maya.id,
      summary: 'Customer added by hand — Maya K.',
      createdAt: new Date(Date.now() - 12 * 86400000),
    },
  });

  // One return already received back, one still awaiting inspection.
  const saraOrder = seededOrders.find((order) => order.customer === 'Sara K.');
  const pencil = saraOrder?.items.find((item) => item.name.toLowerCase().includes('pencil'));
  if (saraOrder && pencil) {
    await prisma.orderReturn.create({
      data: {
        orderId: saraOrder.id,
        status: 'received',
        reason: 'Changed mind',
        notes: 'Customer returned it unused, box sealed.',
        refundAmount: pencil.price * pencil.qty,
        resolvedAt: new Date(),
        createdAt: new Date(saraOrder.createdAt.getTime() + 2 * 86400000),
        items: {
          create: [
            {
              orderItemId: pencil.id,
              productId: pencil.productId,
              name: pencil.name,
              price: pencil.price,
              qty: pencil.qty,
              restocked: true,
            },
          ],
        },
      },
    });
    if (pencil.productId) {
      await prisma.product.update({ where: { id: pencil.productId }, data: { stock: { increment: pencil.qty } } });
      await prisma.stockMovement.create({
        data: {
          productId: pencil.productId,
          productName: pencil.name,
          type: 'return',
          qty: pencil.qty,
          unitCost: pencil.costPrice,
          reference: saraOrder.reference,
          note: 'Return received — Changed mind',
          actorName: 'Store Admin',
          actorEmail: ADMIN_EMAIL,
          createdAt: new Date(saraOrder.createdAt.getTime() + 2 * 86400000),
        },
      });
    }
    await prisma.activityEvent.create({
      data: {
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        action: 'return.received',
        entityType: 'order',
        entityId: saraOrder.id,
        orderId: saraOrder.id,
        summary: `Return received back and restocked — ${pencil.name} ×${pencil.qty}`,
        createdAt: new Date(saraOrder.createdAt.getTime() + 2 * 86400000),
      },
    });
  }

  const aishaOrder = seededOrders.find((order) => order.customer === 'Aisha B.');
  const phone = aishaOrder?.items[0];
  if (aishaOrder && phone) {
    await prisma.orderReturn.create({
      data: {
        orderId: aishaOrder.id,
        status: 'requested',
        reason: 'Not as described',
        notes: 'Customer says the battery drains faster than expected.',
        refundAmount: phone.price * phone.qty,
        createdAt: new Date(aishaOrder.createdAt.getTime() + 36 * 3600000),
        items: {
          create: [
            {
              orderItemId: phone.id,
              productId: phone.productId,
              name: phone.name,
              price: phone.price,
              qty: phone.qty,
            },
          ],
        },
      },
    });
    await prisma.activityEvent.create({
      data: {
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        action: 'return.created',
        entityType: 'order',
        entityId: aishaOrder.id,
        orderId: aishaOrder.id,
        summary: `Return requested — ${phone.name} ×${phone.qty} (Not as described)`,
        createdAt: new Date(aishaOrder.createdAt.getTime() + 36 * 3600000),
      },
    });
  }

  // Safety net: no catalogue entry should ever sit below zero.
  const afterSales = await prisma.product.findMany({ select: { id: true, stock: true } });
  for (const product of afterSales) {
    if (product.stock < 0) {
      await prisma.product.update({ where: { id: product.id }, data: { stock: 0 } });
    }
  }

  // One damaged unit written off, to show a reasoned adjustment.
  const damageTarget = pick('apple-pencil-2nd-generation');
  const damageFresh = damageTarget
    ? await prisma.product.findUnique({ where: { id: damageTarget.id } })
    : null;
  if (damageFresh && damageFresh.stock > 0) {
    const writtenOffAt = new Date(Date.now() - 16 * 86400000);
    await prisma.product.update({
      where: { id: damageFresh.id },
      data: { stock: { decrement: 1 } },
    });
    await prisma.stockMovement.create({
      data: {
        productId: damageFresh.id,
        productName: damageFresh.name,
        type: 'adjustment',
        qty: -1,
        unitCost: damageFresh.costPrice,
        reference: 'Manual adjustment',
        note: 'Damaged in store — nib housing cracked',
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        createdAt: writtenOffAt,
      },
    });
  }

  /* Purchasing history ------------------------------------------------
   * One received PO wraps the old standalone restock, then a part-received,
   * ordered, draft and cancelled order keep every state populated. Stock
   * receipts below mirror exactly what receivePurchaseOrder() writes.
   */
  const DAY = 86400000;
  const dateAgo = (days) => new Date(Date.now() - days * DAY);
  const dateAhead = (days) => new Date(Date.now() + days * DAY);
  const PO_YEAR = new Date().getFullYear();
  let poSequence = 1;
  const nextPoRef = () => `PO-${PO_YEAR}-${String(poSequence++).padStart(3, '0')}`;

  async function requireProduct(slug) {
    const stub = pick(slug);
    const product = stub ? await prisma.product.findUnique({ where: { id: stub.id } }) : null;
    if (!product) throw new Error(`Seed product missing: ${slug}`);
    return product;
  }

  async function receiveForPo({ product, qty, unitCost, at, reference, supplierName, note }) {
    const newStock = product.stock + qty;
    const blendedCost =
      unitCost > 0 ? Math.round((product.stock * product.costPrice + qty * unitCost) / newStock) : product.costPrice;
    await prisma.product.update({
      where: { id: product.id },
      data: { stock: newStock, costPrice: blendedCost, stockedAt: at },
    });
    await prisma.stockMovement.create({
      data: {
        productId: product.id,
        productName: product.name,
        type: 'intake',
        qty,
        unitCost,
        reference,
        note: note ?? `Received against ${reference} · ${supplierName}`,
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        createdAt: at,
      },
    });
    return { newStock, blendedCost };
  }

  async function logPo(po, action, summary, at) {
    await prisma.activityEvent.create({
      data: {
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        action,
        entityType: 'purchase_order',
        entityId: po.id,
        summary,
        createdAt: at,
      },
    });
  }

  // PO-001 · fully received — wraps the iPhone restock, so the ledger links
  // the batch to a real supplier order instead of a loose "Gulf Devices" line.
  const iphone15 = await requireProduct('iphone-15-128gb');
  const po1Ref = nextPoRef();
  const po1Qty = 2;
  const po1UnitCost = Math.round((iphone15.costPrice * 1.05) / 10) * 10;
  const po1At = dateAgo(5);
  const po1 = await prisma.purchaseOrder.create({
    data: {
      reference: po1Ref,
      supplierId: suppliers.gulf.id,
      supplierName: suppliers.gulf.name,
      status: 'received',
      orderedAt: dateAgo(12),
      expectedAt: dateAgo(7),
      receivedAt: po1At,
      notes: 'Weekend replenishment — sealed UAE stock, invoice GD-8842.',
      total: po1UnitCost * po1Qty,
      createdAt: dateAgo(12),
      items: {
        create: [
          {
            productId: iphone15.id,
            productName: iphone15.name,
            qtyOrdered: po1Qty,
            qtyReceived: po1Qty,
            unitCost: po1UnitCost,
          },
        ],
      },
    },
  });
  await receiveForPo({
    product: iphone15,
    qty: po1Qty,
    unitCost: po1UnitCost,
    at: po1At,
    reference: po1Ref,
    supplierName: suppliers.gulf.name,
    note: 'Battery health 92–96%, boxes sealed · received against PO',
  });
  await logPo(
    po1,
    'purchase_order.created',
    `Purchase order ${po1.reference} drafted — ${suppliers.gulf.name} · 1 line · AED ${po1.total.toLocaleString('en-AE')}`,
    dateAgo(12),
  );
  await logPo(
    po1,
    'purchase_order.ordered',
    `Purchase order sent — ${po1.reference} · ${suppliers.gulf.name} · 2 units expected`,
    dateAgo(11),
  );
  await logPo(
    po1,
    'purchase_order.received',
    `Received 2 units — ${po1.reference} · ${suppliers.gulf.name} · stock and weighted cost updated · fully received`,
    po1At,
  );

  // PO-002 · part received — overdue delivery so the dashboard task has data.
  const s24 = await requireProduct('samsung-galaxy-s24-ultra-512gb');
  const po2Ref = nextPoRef();
  const po2Qty = 5;
  const po2Received = 2;
  const po2At = dateAgo(3);
  const po2 = await prisma.purchaseOrder.create({
    data: {
      reference: po2Ref,
      supplierId: suppliers.emirates.id,
      supplierName: suppliers.emirates.name,
      status: 'partially-received',
      orderedAt: dateAgo(10),
      expectedAt: dateAgo(2),
      notes: 'Balance of the Samsung allocation is on the next truck. Invoice EMW-2291.',
      total: s24.costPrice * po2Qty,
      createdAt: dateAgo(10),
      items: {
        create: [
          {
            productId: s24.id,
            productName: s24.name,
            qtyOrdered: po2Qty,
            qtyReceived: po2Received,
            unitCost: s24.costPrice,
          },
        ],
      },
    },
  });
  await receiveForPo({
    product: s24,
    qty: po2Received,
    unitCost: s24.costPrice,
    at: po2At,
    reference: po2Ref,
    supplierName: suppliers.emirates.name,
  });
  await logPo(
    po2,
    'purchase_order.created',
    `Purchase order ${po2.reference} drafted — ${suppliers.emirates.name} · 1 line · AED ${po2.total.toLocaleString('en-AE')}`,
    dateAgo(10),
  );
  await logPo(
    po2,
    'purchase_order.ordered',
    `Purchase order sent — ${po2.reference} · ${suppliers.emirates.name} · 5 units expected`,
    dateAgo(9),
  );
  await logPo(
    po2,
    'purchase_order.received',
    `Received 2 units — ${po2.reference} · ${suppliers.emirates.name} · stock and weighted cost updated`,
    po2At,
  );

  // PO-003 · ordered — expected stock, no receipt yet.
  const macbook = await requireProduct('macbook-pro-16-m3-pro-512gb');
  const airpods = await requireProduct('airpods-max');
  const po3Ref = nextPoRef();
  const po3 = await prisma.purchaseOrder.create({
    data: {
      reference: po3Ref,
      supplierId: suppliers.techsource.id,
      supplierName: suppliers.techsource.name,
      status: 'ordered',
      orderedAt: dateAgo(3),
      expectedAt: dateAhead(4),
      notes: 'Confirmed by WhatsApp — dispatch expected Sunday. 50% deposit paid.',
      total: macbook.costPrice * 2 + airpods.costPrice * 3,
      createdAt: dateAgo(4),
      items: {
        create: [
          {
            productId: macbook.id,
            productName: macbook.name,
            qtyOrdered: 2,
            unitCost: macbook.costPrice,
          },
          {
            productId: airpods.id,
            productName: airpods.name,
            qtyOrdered: 3,
            unitCost: airpods.costPrice,
          },
        ],
      },
    },
  });
  await logPo(
    po3,
    'purchase_order.created',
    `Purchase order ${po3.reference} drafted — ${suppliers.techsource.name} · 2 lines · AED ${po3.total.toLocaleString('en-AE')}`,
    dateAgo(4),
  );
  await logPo(
    po3,
    'purchase_order.ordered',
    `Purchase order sent — ${po3.reference} · ${suppliers.techsource.name} · 5 units expected`,
    dateAgo(3),
  );

  // PO-004 · draft — editable, never sent, no stock impact.
  const pencilStock = await requireProduct('apple-pencil-2nd-generation');
  const po4Ref = nextPoRef();
  const po4 = await prisma.purchaseOrder.create({
    data: {
      reference: po4Ref,
      supplierId: suppliers.palm.id,
      supplierName: suppliers.palm.name,
      status: 'draft',
      expectedAt: dateAhead(12),
      notes: 'Top up accessories before the weekend. Confirm nib stock before sending.',
      total: pencilStock.costPrice * 4,
      createdAt: dateAgo(1),
      items: {
        create: [
          {
            productId: pencilStock.id,
            productName: pencilStock.name,
            qtyOrdered: 4,
            unitCost: pencilStock.costPrice,
          },
        ],
      },
    },
  });
  await logPo(
    po4,
    'purchase_order.created',
    `Purchase order ${po4.reference} drafted — ${suppliers.palm.name} · 1 line · AED ${po4.total.toLocaleString('en-AE')}`,
    dateAgo(1),
  );

  // PO-005 · fully received — older iPad Air batch, at a slightly keener cost.
  const ipadAir = await requireProduct('ipad-air-5th-gen-64gb-wi-fi');
  const po5Ref = nextPoRef();
  const po5Qty = 3;
  const po5UnitCost = Math.max(0, Math.round((ipadAir.costPrice * 0.98) / 10) * 10);
  const po5At = dateAgo(25);
  const po5 = await prisma.purchaseOrder.create({
    data: {
      reference: po5Ref,
      supplierId: suppliers.northern.id,
      supplierName: suppliers.northern.name,
      status: 'received',
      orderedAt: dateAgo(32),
      expectedAt: dateAgo(27),
      receivedAt: po5At,
      notes: 'Clearance lot — sealed units with 12-month warranty.',
      total: po5UnitCost * po5Qty,
      createdAt: dateAgo(32),
      items: {
        create: [
          {
            productId: ipadAir.id,
            productName: ipadAir.name,
            qtyOrdered: po5Qty,
            qtyReceived: po5Qty,
            unitCost: po5UnitCost,
          },
        ],
      },
    },
  });
  await receiveForPo({
    product: ipadAir,
    qty: po5Qty,
    unitCost: po5UnitCost,
    at: po5At,
    reference: po5Ref,
    supplierName: suppliers.northern.name,
  });
  await logPo(
    po5,
    'purchase_order.created',
    `Purchase order ${po5.reference} drafted — ${suppliers.northern.name} · 1 line · AED ${po5.total.toLocaleString('en-AE')}`,
    dateAgo(32),
  );
  await logPo(
    po5,
    'purchase_order.ordered',
    `Purchase order sent — ${po5.reference} · ${suppliers.northern.name} · 3 units expected`,
    dateAgo(31),
  );
  await logPo(
    po5,
    'purchase_order.received',
    `Received 3 units — ${po5.reference} · ${suppliers.northern.name} · stock and weighted cost updated · fully received`,
    po5At,
  );

  // PO-006 · cancelled — kept for the history, nothing received.
  const iphone14 = await requireProduct('iphone-14-pro-256gb');
  const po6Ref = nextPoRef();
  const po6 = await prisma.purchaseOrder.create({
    data: {
      reference: po6Ref,
      supplierId: suppliers.eco.id,
      supplierName: suppliers.eco.name,
      status: 'cancelled',
      orderedAt: dateAgo(41),
      expectedAt: dateAgo(35),
      cancelledAt: dateAgo(34),
      notes: 'Cancelled — supplier could not confirm grade A stock.',
      total: iphone14.costPrice * 2,
      createdAt: dateAgo(42),
      items: {
        create: [
          {
            productId: iphone14.id,
            productName: iphone14.name,
            qtyOrdered: 2,
            unitCost: iphone14.costPrice,
          },
        ],
      },
    },
  });
  await logPo(
    po6,
    'purchase_order.created',
    `Purchase order ${po6.reference} drafted — ${suppliers.eco.name} · 1 line · AED ${po6.total.toLocaleString('en-AE')}`,
    dateAgo(42),
  );
  await logPo(
    po6,
    'purchase_order.ordered',
    `Purchase order sent — ${po6.reference} · ${suppliers.eco.name} · 2 units expected`,
    dateAgo(41),
  );
  await logPo(
    po6,
    'purchase_order.cancelled',
    `Purchase order cancelled — ${po6.reference} · ${suppliers.eco.name}`,
    dateAgo(34),
  );

  console.log(`  created 6 purchase orders across draft, ordered, part received, received and cancelled`);

  await closeLedger();

  console.log('\nSeed complete.');
}

// Opening balances close the ledger: current stock + units sold − returns + write-offs.
async function closeLedger() {
  const nets = await prisma.stockMovement.groupBy({ by: ['productId'], _sum: { qty: true } });
  const netByProduct = new Map(nets.map((row) => [row.productId, row._sum.qty ?? 0]));
  const allProducts = await prisma.product.findMany({
    select: { id: true, name: true, stock: true, costPrice: true },
  });
  let openings = 0;
  for (const product of allProducts) {
    const opening = product.stock - (netByProduct.get(product.id) ?? 0);
    if (opening <= 0) continue;
    await prisma.stockMovement.create({
      data: {
        productId: product.id,
        productName: product.name,
        type: 'intake',
        qty: opening,
        unitCost: product.costPrice,
        reference: 'Opening balance',
        note: 'Stock on hand when the ledger began',
        actorName: 'Store Admin',
        actorEmail: ADMIN_EMAIL,
        createdAt: DEMO ? new Date(Date.now() - 150 * 86400000) : new Date(),
      },
    });
    openings += 1;
  }

  const movementCount = await prisma.stockMovement.count();
  console.log(`  ledger: ${movementCount} stock movements, ${openings} opening balances`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
