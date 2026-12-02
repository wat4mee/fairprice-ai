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
