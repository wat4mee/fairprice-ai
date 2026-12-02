import type { Category, DealsResp, FamilyResp, HistoryResp, OffersResp, SearchResp } from './types'

export const API = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8000'
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === '1'

// Путь к фото из API ("/consumer/img/sut.jpg") -> полный адрес
export const imgUrl = (path: string) => (path.startsWith('/') ? API + path : path)

async function get<T>(path: string): Promise<T> {
  const r = await fetch(API + path)
  if (!r.ok) throw new Error(`API ${r.status}`)
  return r.json()
}

// Моки: файлы из backend/mocks/synthetic (формат тот же, что у API)
async function mock<T>(name: string): Promise<T> {
  const m = await import(`@mocks/${name}.json`)
  return m.default as T
}

export async function getCategories(): Promise<Category[]> {
  return USE_MOCKS ? mock('consumer_categories') : get('/consumer/categories')
}

export async function search(q: string, category: string, limit = 30): Promise<SearchResp> {
  if (USE_MOCKS) {
    const d = await mock<SearchResp>('consumer_search')
    const s = q.trim().toLowerCase()
    const items = d.items.filter(
      (i) => (!s || [...Object.values(i.name), i.brand].join(' ').toLowerCase().includes(s)) && (!category || i.category.code === category),
    )
    return { ...d, query: q, total: items.length, items: items.slice(0, limit) }
  }
  const p = new URLSearchParams({ q, limit: String(limit) })
  if (category) p.set('category', category)
  return get(`/consumer/search?${p}`)
}

export async function getFamily(id: string): Promise<FamilyResp> {
  if (USE_MOCKS) {
    const d = await mock<FamilyResp>('consumer_family')
    if (id !== d.family.id && !d.variants.some((v) => v.id === id)) throw new Error('API 404')
    return { ...d, selected: d.variants.some((v) => v.id === id) ? id : d.selected }
  }
  return get(`/consumer/families/${encodeURIComponent(id)}`)
}

export async function getOffers(id: string): Promise<OffersResp> {
  if (USE_MOCKS) {
    const d = await mock<OffersResp>('consumer_product_offers')
    if (d.product.id !== id) throw new Error('API 404')
    return d
  }
  return get(`/consumer/products/${id}/offers`)
}

export async function getHistory(id: string): Promise<HistoryResp> {
  if (USE_MOCKS) {
    const d = await mock<HistoryResp>('consumer_product_history')
    if (d.product.id !== id) throw new Error('API 404')
    return d
  }
  return get(`/consumer/products/${id}/history`)
}

export async function getDeals(category = '', limit = 8): Promise<DealsResp> {
  if (USE_MOCKS) {
    const d = await mock<DealsResp>('consumer_deals')
    const items = d.items.filter((i) => !category || i.family.category.code === category)
    return { ...d, items: items.slice(0, limit) }
  }
  const p = new URLSearchParams({ limit: String(limit) })
  if (category) p.set('category', category)
  return get(`/consumer/deals?${p}`)
}
