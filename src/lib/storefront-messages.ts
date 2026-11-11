/**
 * What the public forms (checkout, enquiry, reservation, discount code) say
 * back to the customer, in the language of the page they are on. The server
 * actions pick the language from the form's hidden `locale` field.
 */
export type MessageLocale = "en" | "ar";

export function messageLocale(value: unknown): MessageLocale {
  return value === "ar" ? "ar" : "en";
}

const aed = (amount: number) => `AED ${amount.toLocaleString("en-AE")}`;

const en = {
  // Shared
  nameRequired: "Please tell us your name.",
  fullNameRequired: "Please enter your full name.",
  phoneRequired: "Please enter your mobile number.",
  phoneInvalid: "Please enter a valid mobile number.",
  emailInvalid: "Please enter a valid email address, or leave it blank.",
  tooLong: (field: string, max: number) => `Please keep the ${field} under ${max} characters.`,
  fields: {
    name: "name",
    email: "email",
    phone: "phone number",
    subject: "subject",
    message: "message",
    emirate: "city or emirate",
    address: "address",
    notes: "notes",
  },
  tooManyRequests: (minutes: number) =>
    `Too many requests from this connection. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,

  // Enquiry
  contactRequired: "Please give us your mobile number or email so we can reply.",
  messageTooShort: "Please add a little more detail to your message.",
  inquirySent: "Thanks — your message is in. We usually reply within a few hours.",

  // Reservation
  reservePhoneRequired: "We need a mobile number to hold the device.",
  notListed: "That device is no longer listed.",
  reserveOutOfStock: "Sorry, this device is out of stock.",
  reserved: (reference: string) =>
    `Reserved. Your reference is ${reference} — we'll confirm by phone or WhatsApp shortly.`,

  // Checkout
  tooManyOrders: "Too many orders from this connection. Please call the store so we can take your order.",
  noDeliveryPayment:
    "No payment method is available for delivery right now. Please choose store pickup or contact us.",
  noPayment: "Checkout is temporarily unavailable because no payment method is enabled. Please contact us.",
  emirateRequired: "Please enter your city or emirate.",
  addressRequired: "Please enter your street address for delivery.",
  cartEmpty: "Your cart is empty.",
  itemUnavailable: "One of the devices in your cart is no longer available. Please review your cart.",
  onlyLeft: (stock: number, name: string) =>
    `Only ${stock} left of ${name}. Please adjust the quantity in your cart.`,
  justSoldOutRemove: (name: string) => `${name} just sold out. Please remove it from your cart.`,
  justSoldOut: (name: string) => `Sorry, ${name} just sold out. Please review your cart.`,

  // Discount codes
  codeNotFound: "That discount code wasn't found.",
  codeUsedUp: "That discount code has just reached its usage limit.",
  codeTooMany: "Too many attempts. Please wait a minute and try again.",
  codeEnter: "Enter a discount code.",
  codeLooksWrong: "That code doesn't look right.",
  codeNeedsItem: "Add an item before applying a code.",
  codeInactive: "This code is no longer active.",
  codeNotYet: "This code is not active yet.",
  codeExpired: "This code has expired.",
  codeLimit: "This code has reached its usage limit.",
  codeMinSpend: (amount: number) => `This code needs a minimum spend of ${aed(amount)}.`,
  codeNoPickup: "Free-delivery codes cannot be used with store pickup.",
  codeAlreadyFree: "Delivery is already free on this order.",
  codeNoEffect: "This code does not reduce your current order.",
  freeDelivery: "free delivery",
  percentOff: (percent: string) => `${percent}% off`,
  amountOff: (amount: number) => `${aed(amount)} off`,

  // Order tracking
  trackMissing: "Please enter your order reference and mobile number.",
  trackNotFound: "We couldn't find an order with that reference and mobile number. Please check both and try again.",

  // Bulk orders
  bulkProductsRequired: "Please tell us which products you need.",
  bulkQuantityInvalid: "Please enter a quantity of 2 or more.",
  bulkSent: "Thanks — your bulk request is in. We'll get back to you with a quote shortly, usually the same day.",
  bulkFields: { company: "company name", products: "product description", budget: "budget", details: "details" },
};

export type StorefrontMessages = typeof en;

const ar: StorefrontMessages = {
  nameRequired: "يرجى إدخال اسمك.",
  fullNameRequired: "يرجى إدخال اسمك الكامل.",
  phoneRequired: "يرجى إدخال رقم هاتفك المتحرك.",
  phoneInvalid: "يرجى إدخال رقم هاتف متحرك صحيح.",
  emailInvalid: "يرجى إدخال بريد إلكتروني صحيح أو ترك الحقل فارغًا.",
  tooLong: (field, max) => `يرجى ألا يتجاوز حقل ${field} ${max} حرفًا.`,
  fields: {
    name: "الاسم",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف",
    subject: "الموضوع",
    message: "الرسالة",
    emirate: "المدينة أو الإمارة",
    address: "العنوان",
    notes: "الملاحظات",
  },
  tooManyRequests: (minutes) =>
    minutes === 1
      ? "طلبات كثيرة من هذا الاتصال. يرجى المحاولة بعد دقيقة."
      : `طلبات كثيرة من هذا الاتصال. يرجى المحاولة بعد ${minutes} دقائق.`,

  contactRequired: "يرجى إدخال رقم هاتفك أو بريدك الإلكتروني لنتمكن من الرد عليك.",
  messageTooShort: "يرجى إضافة تفاصيل أكثر في رسالتك.",
  inquirySent: "شكرًا لك، وصلتنا رسالتك. نرد عادةً خلال ساعات قليلة.",

  reservePhoneRequired: "نحتاج إلى رقم هاتف متحرك لحجز الجهاز.",
  notListed: "هذا الجهاز لم يعد معروضًا.",
  reserveOutOfStock: "عذرًا، هذا الجهاز غير متوفر حاليًا.",
  reserved: (reference) => `تم الحجز. رقم المرجع ${reference}، وسنؤكد معك عبر الهاتف أو واتساب قريبًا.`,

  tooManyOrders: "طلبات كثيرة من هذا الاتصال. يرجى الاتصال بالمتجر لنسجل طلبك.",
  noDeliveryPayment: "لا توجد طريقة دفع متاحة للتوصيل حاليًا. يرجى اختيار الاستلام من المتجر أو التواصل معنا.",
  noPayment: "إتمام الطلب غير متاح مؤقتًا لعدم تفعيل أي طريقة دفع. يرجى التواصل معنا.",
  emirateRequired: "يرجى إدخال المدينة أو الإمارة.",
  addressRequired: "يرجى إدخال عنوان الشارع للتوصيل.",
  cartEmpty: "سلة التسوق فارغة.",
  itemUnavailable: "أحد الأجهزة في سلتك لم يعد متوفرًا. يرجى مراجعة السلة.",
  onlyLeft: (stock, name) => `المتبقي من ${name} هو ${stock} فقط. يرجى تعديل الكمية في السلة.`,
  justSoldOutRemove: (name) => `نفدت كمية ${name} للتو. يرجى إزالته من السلة.`,
  justSoldOut: (name) => `عذرًا، نفدت كمية ${name} للتو. يرجى مراجعة السلة.`,

  codeNotFound: "لم يتم العثور على رمز الخصم.",
  codeUsedUp: "وصل رمز الخصم إلى الحد الأقصى للاستخدام للتو.",
  codeTooMany: "محاولات كثيرة. يرجى الانتظار دقيقة ثم المحاولة مجددًا.",
  codeEnter: "أدخل رمز الخصم.",
  codeLooksWrong: "يبدو أن الرمز غير صحيح.",
  codeNeedsItem: "أضف منتجًا قبل استخدام الرمز.",
  codeInactive: "هذا الرمز لم يعد فعالًا.",
  codeNotYet: "هذا الرمز غير فعال بعد.",
  codeExpired: "انتهت صلاحية هذا الرمز.",
  codeLimit: "وصل هذا الرمز إلى الحد الأقصى للاستخدام.",
  codeMinSpend: (amount) => `يتطلب هذا الرمز حدًا أدنى للشراء قدره ${aed(amount)}.`,
  codeNoPickup: "رموز التوصيل المجاني لا تُستخدم مع الاستلام من المتجر.",
  codeAlreadyFree: "التوصيل مجاني بالفعل لهذا الطلب.",
  codeNoEffect: "هذا الرمز لا يخفّض قيمة طلبك الحالي.",
  freeDelivery: "توصيل مجاني",
  percentOff: (percent) => `خصم ${percent}%`,
  amountOff: (amount) => `خصم ${aed(amount)}`,

  trackMissing: "يرجى إدخال رقم مرجع الطلب ورقم الجوال.",
  trackNotFound: "لم نجد طلبًا بهذا المرجع ورقم الجوال. يرجى التحقق منهما والمحاولة مرة أخرى.",

  bulkProductsRequired: "يرجى إخبارنا بالمنتجات التي تحتاجها.",
  bulkQuantityInvalid: "يرجى إدخال كمية من 2 فأكثر.",
  bulkSent: "شكرًا — وصلنا طلبك. سنرسل لك عرض السعر قريبًا، غالبًا في اليوم نفسه.",
  bulkFields: { company: "اسم الشركة", products: "وصف المنتجات", budget: "الميزانية", details: "التفاصيل" },
};

const MESSAGES: Record<MessageLocale, StorefrontMessages> = { en, ar };

export function storefrontMessages(locale: MessageLocale): StorefrontMessages {
  return MESSAGES[locale];
}
