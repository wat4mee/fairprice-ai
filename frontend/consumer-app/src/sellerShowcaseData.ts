import { toStandardUzbek } from '../../shared/uzbek'
import type { I18n, Lang } from './types'

export type ShowcaseCategory = 'food' | 'electronics' | 'medicine'
export type ShowcasePeriod = '30d' | '15d' | '10d'
export type ShowcaseStatus = 'active' | 'draft' | 'published_session'

export interface ShowcaseProduct {
  id: string
  name: I18n
  pack: I18n
  category: ShowcaseCategory
  price: number
  stock: number
  /** Продажи по 6 пятидневным интервалам за 30 дней (сумма = 348 шт., оборот = 24 800 000 сум). */
  salesBuckets: readonly [number, number, number, number, number, number]
  status: ShowcaseStatus
  sessionOnly?: boolean
  previewImageUrl?: string
  note?: string
}

export interface ShowcaseNotification {
  id: string
  kind: 'commission' | 'rule' | 'stock'
  date: I18n
  title: I18n
  body: I18n
  read?: boolean
}

export interface ShowcaseRowMetric {
  product: ShowcaseProduct
  sold: number
  revenue: number
}

export interface ShowcaseBucketMetric {
  label: string
  units: number
  revenue: number
}

export interface ShowcaseMetrics {
  turnover: number
  unitsSold: number
  commission: number
  afterCommission: number
  series: ShowcaseBucketMetric[]
  rows: ShowcaseRowMetric[]
}

export interface AiPresetItem {
  id: string
  label: I18n
  description: I18n
}

export interface ParsedAiDraft {
  name: string
  category: ShowcaseCategory
  pack: string
  price: number
  stock: number
}

export interface LocalMatchResult {
  product: ShowcaseProduct
  matchedTitle: string
  score: number
}

export const SHOWCASE_STORE_NAME = 'Anor Market'
export const COMMISSION_CURRENT_RATE = 0.08
export const COMMISSION_NEXT_RATE = 0.09
export const SESSION_STORAGE_KEY = 'fairprice.sellerShowcase.v1'

export const COMMISSION_EFFECTIVE_DATE: I18n = {
  uz: '15-dekabr 2026',
  ru: '15 декабря 2026',
  en: '15 Dec 2026',
}

export const BUCKET_LABELS: readonly I18n[] = [
  { uz: '1–5 noy', ru: '1–5 ноя', en: 'Nov 1–5' },
  { uz: '6–10 noy', ru: '6–10 ноя', en: 'Nov 6–10' },
  { uz: '11–15 noy', ru: '11–15 ноя', en: 'Nov 11–15' },
  { uz: '16–20 noy', ru: '16–20 ноя', en: 'Nov 16–20' },
  { uz: '21–25 noy', ru: '21–25 ноя', en: 'Nov 21–25' },
  { uz: '26–30 noy', ru: '26–30 ноя', en: 'Nov 26–30' },
]

export const INITIAL_SHOWCASE_PRODUCTS: readonly ShowcaseProduct[] = [
  {
    id: 'p_oil',
    name: {
      uz: 'Kungaboqar yog‘i «Anor Gold»',
      ru: 'Подсолнечное масло «Anor Gold»',
      en: 'Sunflower oil “Anor Gold”',
    },
    pack: { uz: '1 l', ru: '1 л', en: '1 L' },
    category: 'food',
    price: 22_000,
    stock: 42,
    salesBuckets: [12, 14, 15, 16, 16, 17],
    status: 'active',
  },
  {
    id: 'p_rice',
    name: {
      uz: 'Lazer guruch «Oltin Don»',
      ru: 'Рис лазер «Oltin Don»',
      en: 'Lazer rice “Oltin Don”',
    },
    pack: { uz: '2 kg', ru: '2 кг', en: '2 kg' },
    category: 'food',
    price: 45_000,
    stock: 28,
    salesBuckets: [9, 10, 11, 11, 11, 12],
    status: 'active',
  },
  {
    id: 'p_sugar',
    name: {
      uz: 'Shakar «Navro‘z»',
      ru: 'Сахар-песок «Navro‘z»',
      en: 'Granulated sugar “Navro‘z”',
    },
    pack: { uz: '5 kg', ru: '5 кг', en: '5 kg' },
    category: 'food',
    price: 65_000,
    stock: 19,
    salesBuckets: [8, 9, 9, 10, 10, 10],
    status: 'active',
  },
  {
    id: 'p_milk',
    name: {
      uz: 'Sut 3.2% «Sutli»',
      ru: 'Молоко 3.2% «Sutli»',
      en: 'Milk 3.2% “Sutli”',
    },
    pack: { uz: '1 l', ru: '1 л', en: '1 L' },
    category: 'food',
    price: 14_000,
    stock: 64,
    salesBuckets: [10, 10, 11, 11, 11, 12],
    status: 'active',
  },
  {
    id: 'p_kettle',
    name: {
      uz: 'Elektr choynak «BozorTech»',
      ru: 'Электрочайник «BozorTech»',
      en: 'Electric kettle “BozorTech”',
    },
    pack: { uz: '1.7 l', ru: '1.7 л', en: '1.7 L' },
    category: 'electronics',
    price: 210_000,
    stock: 11,
    salesBuckets: [6, 7, 7, 7, 8, 8],
    status: 'active',
  },
  {
    id: 'p_buds',
    name: {
      uz: 'Simsiz quloqchin «SoundUz»',
      ru: 'Беспроводные наушники «SoundUz»',
      en: 'Wireless earbuds “SoundUz”',
    },
    pack: { uz: '1 dona', ru: '1 шт.', en: '1 pc' },
    category: 'electronics',
    price: 212_000,
    stock: 14,
    salesBuckets: [4, 5, 5, 5, 5, 6],
    status: 'active',
  },
  {
    id: 'p_tea',
    name: {
      uz: 'Ko‘k choy «Chorsu»',
      ru: 'Зелёный чай «Chorsu»',
      en: 'Green tea “Chorsu”',
    },
    pack: { uz: '200 g', ru: '200 г', en: '200 g' },
    category: 'food',
    price: 28_000,
    stock: 35,
    salesBuckets: [0, 0, 0, 0, 0, 0],
    status: 'active',
  },
  {
    id: 'p_vitc',
    name: {
      uz: 'Vitamin C «FarmaVita»',
      ru: 'Витамин C «FarmaVita»',
      en: 'Vitamin C “FarmaVita”',
    },
    pack: { uz: '20 dona', ru: '20 таб.', en: '20 tabs' },
    category: 'medicine',
    price: 32_000,
    stock: 22,
    salesBuckets: [0, 0, 0, 0, 0, 0],
    status: 'active',
  },
]

export const INITIAL_SHOWCASE_NOTIFICATIONS: readonly ShowcaseNotification[] = [
  {
    id: 'n_comm_upgrade',
    kind: 'commission',
    date: { uz: '1-dekabr · 10:00', ru: '1 декабря · 10:00', en: 'Dec 1 · 10:00' },
    title: {
      uz: 'Komissiya stavkasi yangilanishi: 8% → 9%',
      ru: 'Уведомление о ставке комиссии: 8% → 9%',
      en: 'Commission rate notice: 8% → 9%',
    },
    body: {
      uz: 'O‘quv stendi misoli: 15-dekabr 2026 dan oziq-ovqat va elektronika bo‘yicha stavka 8% dan 9% ga o‘zgarishi rejalashtirilgan (48 soatdan oldin ogohlantirilgan).',
      ru: 'Пример учебного стенда: с 15 декабря 2026 ставка комиссии по витрине меняется с 8% на 9% с предварительным уведомлением более чем за 48 часов.',
      en: 'Training showcase notice: from 15 Dec 2026, marketplace commission changes from 8% to 9% with more than 48 hours advance notice.',
    },
  },
  {
    id: 'n_no_sales',
    kind: 'stock',
    date: { uz: '29-noyabr · 14:20', ru: '29 ноября · 14:20', en: 'Nov 29 · 14:20' },
    title: {
      uz: '2 ta pozitsiya bo‘yicha so‘nggi 30 kunda sotuv yo‘q',
      ru: 'По 2 позициям не было продаж за 30 дней',
      en: '2 catalog items had 0 sales in the last 30 days',
    },
    body: {
      uz: 'Ko‘k choy «Chorsu» va Vitamin C «FarmaVita» kartochalarida qadoq va narxni tekshirish tavsiya etiladi.',
      ru: 'Рекомендуется проверить фасовку и цену для «Зелёный чай Chorsu» и «Витамин C FarmaVita».',
      en: 'Check pack size and pricing for Green tea “Chorsu” and Vitamin C “FarmaVita”.',
    },
  },
  {
    id: 'n_48h_reminder',
    kind: 'rule',
    date: { uz: '27-noyabr · 09:15', ru: '27 ноября · 09:15', en: 'Nov 27 · 09:15' },
    title: {
      uz: 'Taklif etilgan 48 soatlik narx xabarnomasi qoidasi',
      ru: 'Напоминание о предлагаемом правиле 48 часов',
      en: 'Reminder on the proposed 48-hour price notice rule',
    },
    body: {
      uz: 'Narxni 5% dan ko‘p oshirishdan avval xabarnoma yuborish namoyish ssenariysining bir qismidir.',
      ru: 'Предварительное уведомление перед повышением цены от 5% — часть демонстрационного сценария.',
      en: 'Submitting advance notice before price increases above 5% is part of the demonstration scenario.',
    },
  },
]

export const AI_PRESETS: readonly AiPresetItem[] = [
  {
    id: 'preset_oil_dup',
    label: {
      uz: 'Namuna 1 · O‘xshash karta topiladi',
      ru: 'Пример 1 · Найдётся похожая карточка',
      en: 'Preset 1 · Triggers similar card match',
    },
    description: {
      uz: 'Kungaboqar yog‘i «Anor Gold», 1 l, narxi 23 500 so‘m, qoldiq 30 dona',
      ru: 'Подсолнечное масло «Anor Gold», 1 л, 23 500 сум, остаток 30 шт.',
      en: 'Sunflower oil “Anor Gold”, 1 L, 23 500 UZS, stock 30 pcs',
    },
  },
  {
    id: 'preset_honey',
    label: {
      uz: 'Namuna 2 · Tog‘ asali (oziq-ovqat)',
      ru: 'Пример 2 · Горный мёд (продукты)',
      en: 'Preset 2 · Mountain honey (groceries)',
    },
    description: {
      uz: 'Tog‘ asali «Bodomzor», 500 g, 78 000 so‘m, qoldiq 18 dona',
      ru: 'Горный мёд «Bodomzor», 500 г, 78 000 сум, остаток 18 шт.',
      en: 'Mountain honey “Bodomzor”, 500 g, 78 000 UZS, stock 18 pcs',
    },
  },
  {
    id: 'preset_tonometer',
    label: {
      uz: 'Namuna 3 · Tonometr (dorixona)',
      ru: 'Пример 3 · Тонометр (аптека)',
      en: 'Preset 3 · Blood pressure monitor',
    },
    description: {
      uz: 'Avtomatik tonometr «MedCare», 1 dona, 340 000 so‘m, qoldiq 7 dona',
      ru: 'Автоматический тонометр «MedCare», 1 шт., 340 000 сум, остаток 7 шт.',
      en: 'Automatic blood pressure monitor “MedCare”, 1 pc, 340 000 UZS, stock 7 pcs',
    },
  },
]

function bucketStartForPeriod(period: ShowcasePeriod): number {
  if (period === '15d') return 3
  if (period === '10d') return 4
  return 0
}

export function computeShowcaseMetrics(
  products: readonly ShowcaseProduct[],
  period: ShowcasePeriod,
  lang: Lang,
): ShowcaseMetrics {
  const start = bucketStartForPeriod(period)
  const bucketTotals = BUCKET_LABELS.slice(start).map((lbl) => ({
    label: lbl[lang],
    units: 0,
    revenue: 0,
  }))

  let turnover = 0
  let unitsSold = 0
  const rows: ShowcaseRowMetric[] = []

  for (const product of products) {
    const slice = product.salesBuckets.slice(start)
    let sold = 0
    slice.forEach((qty, idx) => {
      sold += qty
      bucketTotals[idx].units += qty
      bucketTotals[idx].revenue += qty * product.price
    })
    const revenue = sold * product.price
    turnover += revenue
    unitsSold += sold
    rows.push({ product, sold, revenue })
  }

  const commission = Math.round(turnover * COMMISSION_CURRENT_RATE)
  const afterCommission = turnover - commission
  return {
    turnover,
    unitsSold,
    commission,
    afterCommission,
    series: bucketTotals,
    rows,
  }
}

export function parseLocalProductDraft(rawText: string, lang: Lang): ParsedAiDraft {
  const text = toStandardUzbek(rawText).trim()
  const lower = text.toLowerCase()

  let category: ShowcaseCategory = 'food'
  if (
    /(тонометр|витамин|таблет|лекар|аптек|градусник|tonometr|vitamin|dori|tablet|medical|pharmacy|monitor)/i.test(
      lower,
    )
  ) {
    category = 'medicine'
  } else if (
    /(чайник|наушник|телефон|смартфон|роутер|laptop|ноутбук|choynak|quloqchin|telefon|elektron|kettle|earbuds|phone|tech)/i.test(
      lower,
    )
  ) {
    category = 'electronics'
  }

  const priceMatch = text.match(/(\d[\d\s]{2,})\s*(?:сум|so['‘’]?m|uzs)(?=$|[\s,;.)])/i)
  const parsedPrice = priceMatch ? Number(priceMatch[1].replace(/\s+/g, '')) : 48_000
  const price = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 48_000

  const stockMatch =
    text.match(/(?:остаток|qoldiq|stock)[:\s-]*(\d+)/i) ||
    text.match(/(\d+)\s*(?:шт\.?|dona|pcs?)(?=$|[\s,;.)])/i)
  const parsedStock = stockMatch ? Number(stockMatch[1]) : 15
  const stock = Number.isFinite(parsedStock) && parsedStock >= 0 ? parsedStock : 15

  const packMatch = text.match(
    /(?:^|[\s,;])(\d+(?:[.,]\d+)?\s*(?:кг|г|л|мл|шт\.?|таб\.?|kg|g|ml|l|dona|tabs?|pcs?))(?=$|[\s,;.)])/i,
  )
  const defaultPack = lang === 'uz' ? '1 dona' : lang === 'ru' ? '1 шт.' : '1 pc'
  const pack = packMatch ? packMatch[1].trim() : defaultPack

  const firstChunk = text
    .split(/[,;\n]/)[0]
    .replace(/\b\d[\d\s]{2,}\s*(?:сум|so['‘’]?m|uzs)\b/gi, '')
    .trim()
  const fallbackName =
    lang === 'uz' ? 'Yangi namoyish tovari' : lang === 'ru' ? 'Новый учебный товар' : 'New showcase product'

  return {
    name: firstChunk || fallbackName,
    category,
    pack,
    price,
    stock,
  }
}

const STOP_WORDS = new Set([
  'для',
  'или',
  'шт',
  'dona',
  'pcs',
  'tab',
  'tabs',
  'таб',
  'сум',
  'uzs',
  'som',
])

function tokenize(text: string): string[] {
  return toStandardUzbek(text)
    .toLowerCase()
    .replace(/[«»"'‘’`.,:;!?()/%-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
}

export function findSimilarProduct(
  draftName: string,
  products: readonly ShowcaseProduct[],
  lang: Lang,
  excludeId?: string,
): LocalMatchResult | null {
  const draftTokens = tokenize(draftName)
  if (draftTokens.length === 0) return null
  const draftSet = new Set(draftTokens)

  let best: LocalMatchResult | null = null
  for (const product of products) {
    if (excludeId && product.id === excludeId) continue
    const titles = [product.name.uz, product.name.ru, product.name.en]
    let productScore = 0
    for (const title of titles) {
      const tokens = tokenize(title)
      if (tokens.length === 0) continue
      const overlap = tokens.filter((tok) => draftSet.has(tok)).length
      const ratio = overlap / Math.min(draftSet.size, tokens.length)
      if (overlap >= 2 || (overlap === 1 && ratio >= 0.5 && draftSet.size <= 2)) {
        productScore = Math.max(productScore, ratio)
      }
    }
    if (productScore > 0 && (!best || productScore > best.score)) {
      best = {
        product,
        matchedTitle: product.name[lang] || product.name.uz,
        score: productScore,
      }
    }
  }
  return best
}
