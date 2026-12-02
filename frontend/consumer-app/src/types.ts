// Типы строго по docs/api-contract.md (Iste'molchi API)
export type Verdict = 'none' | 'real' | 'suspicious' | 'fake'
export type Badge = 'cheapest' | 'best_quality' | 'best_value'

export interface Category { code: string; name_uz: string; products: number; offers: number }
export interface Product {
  id: string; title: string; category: string; category_uz: string; subcategory: string
  brand: string; unit: string; quality_score: number
}
export interface SearchItem extends Product {
  offers_count: number; min_price: number; max_price: number; savings_pct: number
  cheapest_store: string; has_real_deal: boolean
}
export interface SearchResp { note: string; query: string; total: number; items: SearchItem[] }
export interface Store { id: string; name: string; type: string; city: string; rating: number }
export interface Flag { code: string; layer: string; severity: string; text: string }
export interface Installment { monthly: number; months: number; total: number; overpay_pct: number }
export interface Offer {
  offer_id: string; store: Store; price: number; old_price: number | null
  shown_discount_pct: number | null; promo_label: string | null; promo_verdict: Verdict
  rating: number; stock_left: number | null; installment: Installment | null
  price_vs_median: number; flags: Flag[]; badges: Badge[]
}
export interface OffersResp { note: string; product: Product; offers: Offer[] }
export interface HistoryPoint { date: string; price: number; old_price: number | null }
export interface HistorySeries { offer_id: string; store: Store; min_30d: number; points: HistoryPoint[] }
export interface HistoryResp { note: string; product: Product; series: HistorySeries[] }
export interface Deal {
  product: Product; offer_id: string; store: Store; price: number; old_price: number; discount_pct: number
}
export interface DealsResp { note: string; total: number; items: Deal[] }
