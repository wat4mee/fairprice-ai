// Единственный контракт: docs/seller-api.md. Этот модуль не зависит от версии React.
export type SellerLang = 'uz' | 'ru' | 'en'
export type ChatAuthor = 'seller' | 'inspector'
export interface SellerRow {
  line: number; name: string; category: string | null; qty: number | null; price: number | null
  status: 'matched' | 'new' | 'invalid'
  match: { product_id: string; name: string; pack: string; confidence: number } | null
  market: { median: number; min: number; max: number; stores: number } | null
  price_flag: 'ok' | 'high' | 'low' | null
  error: string | null
}
export interface SellerUpload {
  upload_id: string; store_name: string; rows_total: number; rows_ok: number; rows_failed: number
  commission_pct: number | null; rows: SellerRow[]
  ai: { mode: 'gemini' | 'simple'; text: string; warnings: string[] }
  synthetic: boolean; source?: 'demo'
}
export interface SellerCommit {
  store_id: string; store_name: string; offers_added: number; products_added: number
  commission_pct: number; visible_in: string[]; source?: 'demo'
}
export interface SellerStore {
  store_id: string; store_name: string; commission_pct: number; offers: number; created_at: string
}
export type ActiveSeller = Pick<SellerStore, 'store_id' | 'store_name' | 'commission_pct' | 'offers'>
export interface CommissionRequest {
  request_id: string; status: 'PENDING'; effective_at: string; notice_id: string
}
export interface SellerMessage { id: string; from: ChatAuthor; text: string; at: string }
export interface SellerChatData { store_id: string; messages: SellerMessage[] }
export type SellerAiMode = 'gemini' | 'simple'
export interface SellerMarket { median: number; min: number; max: number; stores: number }
export interface SellerOffer {
  product_id: string; name: string; pack: string; price: number; market: SellerMarket | null
}
export interface DiscountCheckInput {
  store_id: string; product_id: string; old_price: number; new_price: number; lang: SellerLang
}
export interface DiscountCheckResult {
  verdict: 'ok' | 'fake' | 'no_discount'
  product: { id: string; name: string; pack: string }
  current_price: number; min_30d: number; old_price: number; new_price: number
  shown_discount_pct: number; legit_discount_pct: number; recommended_old_price: number
  market: SellerMarket | null; text: string; ai_mode: SellerAiMode; source: 'demo'
}
export interface SellerDraft {
  text: string; mode: SellerAiMode; source: 'demo'
  facts: { old_pct?: number; new_pct?: number; jump_pp?: number; reason?: string; peers?: { name: string; rate: number }[] }
}

export const SELLER_LIMITS = { fileBytes: 2 * 1024 * 1024, rows: 500, nameMin: 2, nameMax: 40,
  commissionMax: 40, reasonMin: 5, reasonMax: 300, messageMax: 500, pollMs: 5000 } as const

export class SellerApiError extends Error {
  constructor(public status: number, public code = '', public columns: string[] = []) {
    super(code || `HTTP ${status}`)
    this.name = 'SellerApiError'
  }
}

export function createSellerApi(base = '') {
  async function request<T>(path: string, init: RequestInit = {}, timeout = 15000): Promise<T> {
    const controller = new AbortController()
    const abort = () => controller.abort()
    const parent = init.signal
    parent?.addEventListener('abort', abort, { once: true })
    if (parent?.aborted) controller.abort()
    const timer = setTimeout(abort, timeout)
    try {
      const response = await fetch(base + path, { credentials: 'same-origin', ...init, signal: controller.signal })
      if (!response.ok) {
        let code = '', columns: string[] = []
        try {
          const body = await response.json()
          const detail = body.detail ?? body
          code = typeof detail === 'string' ? detail : detail.code ?? detail.error ?? ''
          columns = Array.isArray(detail.columns ?? body.columns) ? (detail.columns ?? body.columns).filter((v: unknown) => typeof v === 'string') : []
          if (Array.isArray(detail) && detail.some((d: { loc?: unknown[] }) => d.loc?.includes('store_name'))) code = 'store_name'
        } catch { /* Ошибка без JSON обрабатывается по HTTP-статусу. */ }
        throw new SellerApiError(response.status, code, columns)
      }
      return await response.json() as T
    } catch (error) {
      if (error instanceof SellerApiError || parent?.aborted) throw error
      throw new SellerApiError(0, controller.signal.aborted ? 'timeout' : 'network')
    } finally {
      clearTimeout(timer)
      parent?.removeEventListener('abort', abort)
    }
  }
  const post = <T>(path: string, body: unknown, signal?: AbortSignal, timeout?: number) => request<T>(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
  }, timeout)
  return {
    template: base + '/seller/template.csv',
    upload(file: File, storeName: string, lang: SellerLang, signal?: AbortSignal) {
      const body = new FormData()
      body.append('file', file); body.append('store_name', storeName); body.append('lang', lang)
      return request<SellerUpload>('/seller/upload', { method: 'POST', body, signal }, 90000)
    },
    commit: (uploadId: string, signal?: AbortSignal) => post<SellerCommit>('/seller/commit', { upload_id: uploadId }, signal),
    stores: (signal?: AbortSignal) => request<SellerStore[]>('/seller/stores', { signal }),
    commission: (storeId: string, newPct: number, reason: string, signal?: AbortSignal) =>
      post<CommissionRequest>('/seller/commission-request', { store_id: storeId, new_pct: newPct, reason }, signal),
    chat: (storeId: string, signal?: AbortSignal) => request<SellerChatData>(`/seller/chat/${encodeURIComponent(storeId)}`, { signal }),
    send: (storeId: string, from: ChatAuthor, text: string, signal?: AbortSignal) =>
      post<SellerMessage>(`/seller/chat/${encodeURIComponent(storeId)}`, { from, text }, signal),
    offers: (storeId: string, signal?: AbortSignal) =>
      request<SellerOffer[]>(`/seller/stores/${encodeURIComponent(storeId)}/offers`, { signal }),
    discountCheck: (body: DiscountCheckInput, signal?: AbortSignal) =>
      post<DiscountCheckResult>('/seller/discount-check', body, signal, 45000),
    draft: (storeId: string, lang: SellerLang, signal?: AbortSignal) =>
      post<SellerDraft>(`/seller/chat/${encodeURIComponent(storeId)}/draft`, { lang }, signal, 45000),
  }
}
export type SellerApi = ReturnType<typeof createSellerApi>

// Один запрос за раз; при размонтировании отменяем запрос и все будущие обновления.
export function pollSeller<T>(load: (signal: AbortSignal) => Promise<T>, onData: (value: T) => void,
  onError: (error: unknown) => void) {
  const controller = new AbortController()
  let busy = false
  const refresh = async () => {
    if (busy || controller.signal.aborted) return
    busy = true
    try { const result = await load(controller.signal); if (!controller.signal.aborted) onData(result) }
    catch (error) { if (!controller.signal.aborted) onError(error) }
    finally { busy = false }
  }
  void refresh()
  const interval = setInterval(refresh, SELLER_LIMITS.pollMs)
  return () => { controller.abort(); clearInterval(interval) }
}

export function mergeSellerMessages(current: SellerMessage[], incoming: SellerMessage[]) {
  const byId = new Map(current.map(message => [message.id, message]))
  incoming.forEach(message => byId.set(message.id, message))
  return [...byId.values()].sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0))
}

export function sellerDate(iso: string, lang: SellerLang) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat({ uz: 'uz-UZ', ru: 'ru-RU', en: 'en-GB' }[lang], {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent',
  }).format(date)
}
