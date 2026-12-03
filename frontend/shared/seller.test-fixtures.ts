import type { DiscountCheckResult, SellerCommit, SellerDraft, SellerMessage, SellerOffer, SellerStore, SellerUpload } from './seller'

// Синтетические данные контракта, только для тестов.
export const storeFixture: SellerStore = { store_id: 's16', store_name: 'Test Store', commission_pct: 11, offers: 2, created_at: '2026-12-03T04:00:00Z' }
export const uploadFixture: SellerUpload = {
  upload_id: 'u_test', store_name: storeFixture.store_name, rows_total: 3, rows_ok: 2, rows_failed: 1, commission_pct: 11,
  rows: [
    { line: 2, name: 'Sut', category: 'food', qty: 40, price: 6100, status: 'matched',
      match: { product_id: 'p0003', name: 'Sut', pack: '0.5 L', confidence: 0.93 },
      market: { median: 5900, min: 5600, max: 9200, stores: 5 }, price_flag: 'ok', error: null },
    { line: 3, name: 'Yangi non', category: 'food', qty: 12, price: 15000, status: 'new', match: null,
      market: { median: 10000, min: 8000, max: 12000, stores: 3 }, price_flag: 'high', error: null },
    { line: 4, name: 'Un', category: 'food', qty: 2, price: -100, status: 'invalid', match: null, market: null, price_flag: null, error: 'Narx musbat bo‘lsin' },
  ],
  ai: { mode: 'simple', text: 'Synthetic price review.', warnings: ['Check the invalid row.'] }, synthetic: true,
}
export const commitFixture: SellerCommit = {
  store_id: storeFixture.store_id, store_name: storeFixture.store_name, commission_pct: 11, offers_added: 2, products_added: 1, visible_in: ['/app/', '/regulator/'],
}
export const messageFixture: SellerMessage = { id: 'm1', from: 'seller', text: 'Please check my list.', at: '2026-12-03T04:20:00Z' }
export const offersFixture: SellerOffer[] = [
  { product_id: 'p0003', name: 'Sut', pack: '0.5 L', price: 6100, market: { median: 5900, min: 5600, max: 9200, stores: 5 } },
  { product_id: 'p0004', name: 'Non', pack: '1 kg', price: 4500, market: null },
]
export const discountFixture: DiscountCheckResult = {
  verdict: 'fake', product: { id: 'p0003', name: 'Sut', pack: '0.5 L' }, current_price: 6100, min_30d: 6100,
  old_price: 8000, new_price: 6000, shown_discount_pct: 25, legit_discount_pct: 1.6, recommended_old_price: 6100,
  market: offersFixture[0].market, text: 'Use the recorded minimum as the old price.', ai_mode: 'simple', source: 'demo',
}
export const draftFixture: SellerDraft = {
  text: 'Please clarify the proposed commission increase.', mode: 'gemini',
  facts: { old_pct: 11, new_pct: 13.5, jump_pp: 2.5, reason: 'Transport costs', peers: [{ name: 'Demo Peer', rate: 11 }] }, source: 'demo',
}
