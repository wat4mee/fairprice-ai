// Типы строго по docs/api-contract.md (Iste'molchi API)
export type Lang = 'uz' | 'ru' | 'en'
export type I18n = Record<Lang, string>
export type Verdict = 'none' | 'real' | 'suspicious' | 'fake'
export type Badge = 'cheapest' | 'best_quality' | 'best_value'

export interface Category { code: string; name: I18n; families: number; products: number; offers: number }
export interface UnitPrice { value: number; unit: string }
export interface Variant { id: string; pack: I18n; unit: string; qty: number; offers_count: number; min_price: number; unit_price: UnitPrice | null }
export interface Family {
  id: string; name: I18n; base: I18n; brand: string
  category: { code: string; name: I18n }; subcategory: I18n; quality_score: number; image: string
}
export interface SearchItem extends Family {
  variants: Variant[]; offers_count: number; min_price: number; max_price: number; savings_pct: number
  cheapest_store: string; has_real_deal: boolean
}
export interface SearchResp { note: string; query: string; total: number; items: SearchItem[] }
export interface FamilyResp { note: string; family: Family; variants: Variant[]; selected: string }

export interface Store { id: string; name: string; type: string; city: I18n; rating: number }
export interface Flag { explain?: I18n; code: string; layer: string; severity: string; text: string; params: Record<string, number | string> }
export interface Installment { monthly: number; months: number; total: number; overpay_pct: number }
export interface Offer {
  offer_id: string; store: Store; price: number; old_price: number | null; shown_discount_pct: number | null
  promo_verdict: Verdict; rating: number; unit_price: UnitPrice | null; price_vs_median: number
  installment: Installment | null; stock_left: number | null
  flags: Flag[]; badges: Badge[]
}
export interface ProductRef { id: string; pack: I18n; unit: string; qty: number }
export interface OffersResp { note: string; family: Family; product: ProductRef; offers: Offer[] }
export interface HistoryPoint { date: string; price: number; old_price: number | null }
export interface HistorySeries { offer_id: string; store: Store; min_30d: number; points: HistoryPoint[] }
export interface HistoryResp { note: string; family: Family; product: ProductRef; series: HistorySeries[] }
export interface Deal {
  family: Family; product: { id: string; pack: I18n }; offer_id: string; store: Store
  price: number; old_price: number; discount_pct: number
}
export interface DealsResp { note: string; total: number; items: Deal[] }

export type Sources = Record<Lang, 'gemini' | 'template'>
export interface Drivers {
  offer_id: string; status: 'unknown' | 'observed'; change_pct: number | null; unexplained_pct: number
  old_price: number | null; new_price: number | null; observed_at: string | null
  factors: { code: string; share_pct: number; evidence: Record<string, unknown> }[]
  text: I18n; sources: Sources
}
export type Section = 'price_index' | 'store_risk' | 'kinds' | 'trend' | 'commissions'
export interface MatchMetrics { method: string; status: string; precision: number | null; recall: number | null; f1: number | null; coverage: number | null }
export interface InsightsData {
  source: 'demo'; history_days: number
  price_index: { category: string; type: string; index: number; offers: number }[]
  store_risk: { store_id: string; name: string; signals: number; offers: number; share_pct: number; rank: number }[]
  kinds: { code: string; count: number }[]
  trend: { date: string; food: number; electronics: number; medicine: number }[]
  commissions: { name: string; history: { at: string; rate: number }[] }[]
  narratives: Record<Section, { text: I18n; sources: Sources }>
  drivers_summary: { observed: number; without_rise: number; counts: Record<string, number>; examples: { offer_id: string; change_pct: number; product: I18n; pack: I18n; store: string }[] }
  matching?: { examples: number; groups: number; metrics: MatchMetrics[] }
}

export interface AssistantContext { product_id: string; store?: string }
export interface AssistantAnswer {
  source: 'demo'; mode: 'gemini' | 'simple' | 'facts'; text: string
  rows: { name: string; pack?: string; store?: string; price?: number; detail?: string }[]
  links: { label: string; href: string }[]
}

export interface UnitStats {
  bases: number
  units: Record<'kg' | 'L' | 'dona' | 'pack', number>
  by_category: Record<string, Record<'kg' | 'L' | 'dona' | 'pack', number>>
  examples: Record<'kg' | 'L' | 'dona' | 'pack', I18n[]>
  ai: { classified: number; rejected: number; missing: number }
}

export interface CompareItem {
  product_id: string; family: { id: string; name: I18n; image: string; category: { code: string; name: I18n }; quality_score: number }
  pack: I18n; unit: string; offers_count: number; min_price: number; median_price: number; max_price: number; spread_pct: number
  cheapest_store: Store; unit_price: UnitPrice | null; verdicts: { real: number; fake: number; suspicious: number }; flags: number
}
export interface CompareResp {
  note: string; items: CompareItem[]; same_category: boolean; comparable_units: boolean
  winners: { price: string | null; unit_price: string | null; quality: string | null; spread: string | null }
}

// Aqlli savat: docs/basket-api.md
export interface BasketPlanLine {
  product_id: string; name: I18n; pack: I18n; qty: number; price: number; line_total: number; promo_verdict: Verdict; flags: number
}
export interface BasketStorePlan {
  store: Store; lines: BasketPlanLine[]; goods_total: number; delivery_fee: number; free_delivery_from: number
  free_delivery_gap: number; min_order: number; min_order_ok: boolean; delivery_days: number; grand_total: number
}
export interface BasketPlan { stores: BasketStorePlan[]; goods_total: number; delivery_total: number; grand_total: number; stores_count: number }
export interface BasketPlanResp {
  source: 'demo'; logistics_synthetic: boolean
  items: { product_id: string; qty: number; name: I18n; pack: I18n; offers_count: number }[]
  single: BasketPlan | null; split: BasketPlan | null; recommended: 'single' | 'split' | null; saving_vs_single: number
  alternatives: BasketPlan[]; unavailable: string[]; notes: string[]
}
