/**
 * Word lists behind the shop search. The catalogue is named in English, so
 * these map the Arabic spellings shoppers type for brands and device types to
 * the English words in the product names, add a few English synonyms, and list
 * the extra words each default category answers to.
 *
 * Everything on the left is written the way `normalizeText` writes it: no
 * diacritics, أ إ آ as ا, ة as ه, ى as ي.
 */

/** Phrases that mean one word: ["ماك", "بوك"] is "macbook". Matched on whole tokens. */
export const PHRASE_ALIASES: [string[], string][] = [
  [["ماك", "بوك"], "macbook"],
  [["اير", "بودز"], "airpods"],
  [["اير", "بود"], "airpods"],
  [["لاب", "توب"], "laptop"],
  [["ابل", "ووتش"], "apple watch"],
  [["اي", "فون"], "iphone"],
  [["اي", "باد"], "ipad"],
  [["ون", "بلس"], "oneplus"],
  [["وان", "بلس"], "oneplus"],
  [["اتش", "بي"], "hp"],
  [["لوحه", "مفاتيح"], "keyboard"],
  [["ساعه", "ذكيه"], "smartwatch"],
  [["ساعات", "ذكيه"], "smartwatch"],
  [["i", "phone"], "iphone"],
  [["i", "pad"], "ipad"],
  [["mac", "book"], "macbook"],
  [["air", "pods"], "airpods"],
  [["smart", "watch"], "smartwatch"],
];

/** One word that stands for others: the word itself is always tried as well. */
export const WORD_ALIASES: Record<string, string[]> = {
  // Brands and product lines
  ايفون: ["iphone"],
  ايباد: ["ipad"],
  ماك: ["mac", "macbook"],
  ماكبوك: ["macbook"],
  ابل: ["apple"],
  سامسونج: ["samsung"],
  سامسونغ: ["samsung"],
  سامسنج: ["samsung"],
  جالكسي: ["galaxy"],
  غالكسي: ["galaxy"],
  جلاكسي: ["galaxy"],
  جالاكسي: ["galaxy"],
  غالاكسي: ["galaxy"],
  جوجل: ["google", "pixel"],
  جوغل: ["google", "pixel"],
  قوقل: ["google", "pixel"],
  غوغل: ["google", "pixel"],
  بيكسل: ["pixel"],
  شاومي: ["xiaomi", "redmi"],
  ريدمي: ["redmi", "xiaomi"],
  وانبلس: ["oneplus"],
  ونبلس: ["oneplus"],
  ديل: ["dell"],
  لينوفو: ["lenovo"],
  هواوي: ["huawei"],
  سوني: ["sony"],
  جارمن: ["garmin"],
  انكر: ["anker"],
  اتشبي: ["hp"],
  ايربودز: ["airpods"],
  ايربود: ["airpods"],
  ايربودس: ["airpods"],
  // Model words
  برو: ["pro"],
  ماكس: ["max"],
  الترا: ["ultra"],
  ميني: ["mini"],
  اير: ["air"],
  بلس: ["plus"],
  سيريز: ["series"],
  كلاسيك: ["classic"],
  ووتش: ["watch"],
  ساعه: ["watch", "smartwatch"],
  ساعات: ["watch", "smartwatch"],
  سمارت: ["smart"],
  // Device types
  لابتوب: ["laptop", "notebook"],
  لاب: ["laptop"],
  كمبيوتر: ["laptop", "computer"],
  حاسوب: ["laptop", "computer"],
  نوتبوك: ["laptop", "notebook"],
  هاتف: ["phone", "iphone", "android"],
  هواتف: ["phone", "iphone", "android"],
  موبايل: ["phone", "iphone", "android"],
  موبايلات: ["phone", "iphone", "android"],
  جوال: ["phone", "iphone", "android"],
  جوالات: ["phone", "iphone", "android"],
  تلفون: ["phone", "iphone", "android"],
  تليفون: ["phone", "iphone", "android"],
  اندرويد: ["android"],
  تابلت: ["tablet", "ipad"],
  لوحي: ["tablet", "ipad"],
  تاب: ["tablet", "ipad"],
  سماعه: ["headphones", "airpods", "earbuds"],
  سماعات: ["headphones", "airpods", "earbuds"],
  كيبورد: ["keyboard"],
  كيبرد: ["keyboard"],
  قلم: ["pencil"],
  شاحن: ["charger", "power"],
  باور: ["power"],
  بانك: ["bank"],
  بنك: ["bank"],
  // English synonyms
  mobile: ["phone", "iphone", "android"],
  mobiles: ["phone", "iphone", "android"],
  cellphone: ["phone", "iphone", "android"],
  smartphone: ["phone", "iphone", "android"],
  smartphones: ["phone", "iphone", "android"],
  tablet: ["ipad", "tablet"],
  tablets: ["ipad", "tablet"],
  notebook: ["laptop"],
  notebooks: ["laptop"],
  computer: ["laptop"],
  computers: ["laptop"],
  earbuds: ["airpods", "headphones"],
  earbud: ["airpods", "headphones"],
  earphones: ["airpods", "headphones"],
  earphone: ["airpods", "headphones"],
  headset: ["headphones", "airpods"],
  headphone: ["headphones", "airpods"],
  headphones: ["headphones", "airpods"],
  wearable: ["watch", "smartwatch"],
  wearables: ["watch", "smartwatch"],
  powerbank: ["power", "bank"],
};

/** Words a default category answers to besides its own name, so "laptop" finds the MacBooks. */
export const CATEGORY_EXTRAS: Record<string, string[]> = {
  iphone: ["phone", "phones", "mobile", "smartphone"],
  "android-phones": ["phone", "phones", "mobile", "smartphone", "android"],
  ipad: ["tablet", "tablets"],
  laptops: ["laptop", "notebook", "computer"],
  smartwatches: ["watch", "watches", "smartwatch", "wearable"],
  accessories: ["accessory", "accessories"],
};

/** Words that carry no meaning in a search. */
export const STOP_WORDS = new Set(["for", "the", "with", "and", "of", "a", "an", "in", "on", "to"]);
