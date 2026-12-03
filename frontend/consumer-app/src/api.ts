import { toStandardUzbek } from '../../shared/uzbek'
import type { Category, DealsResp, FamilyResp, HistoryResp, OffersResp, SearchResp } from './types'
import { dailySelection } from './recommendations'

// VITE_API_URL: полный адрес API; пустая строка — тот же сайт (production); не задан — localhost:8000 только в dev
const ENV_API = import.meta.env.VITE_API_URL as string | undefined
export const API = ENV_API !== undefined ? ENV_API : import.meta.env.DEV ? 'http://localhost:8000' : ''
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === '1'

// Путь к фото из API ("/consumer/img/sut.jpg") -> полный адрес
export const imgUrl = (path: string) => (path.startsWith('/') ? API + path : path)

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

const TIMEOUT_MS = 12000

// GET с таймаутом и одной повторной попыткой при сетевой ошибке (ответы 4xx/5xx не повторяем)
async function get<T>(path: string, retries = 1): Promise<T> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const r = await fetch(API + path, { signal: ctl.signal })
    if (!r.ok) throw new ApiError(r.status, `API ${r.status}`)
    return (await r.json()) as T
  } catch (e) {
    if (e instanceof ApiError) throw e
    if (retries > 0) return get(path, retries - 1)
    throw new ApiError(0, 'network')
  } finally {
    clearTimeout(timer)
  }
}

// Моки: файлы из backend/mocks/synthetic (формат тот же, что у API)
const mocks = import.meta.glob('../../../backend/mocks/synthetic/consumer_*.json', { import: 'default' })

async function mock<T>(name: string): Promise<T> {
  return await mocks[`../../../backend/mocks/synthetic/${name}.json`]() as T
}

export async function getStoreCount(): Promise<number> {
  if (USE_MOCKS) return (await import('./mock-store-ids.json')).default.length
  const meta = await get<{ stores: { id: string }[] }>('/demo/meta')
  return meta.stores.length
}

export async function getCategories(): Promise<Category[]> {
  return USE_MOCKS ? mock('consumer_categories') : get('/consumer/categories')
}

export async function search(q: string, category: string, limit = 30): Promise<SearchResp> {
  if (USE_MOCKS) {
    const d = await mock<SearchResp>('consumer_search')
    const s = toStandardUzbek(q).trim().toLowerCase()
    const items = d.items.filter(
      (i) => (!s || toStandardUzbek([...Object.values(i.name), i.brand].join(' ')).toLowerCase().includes(s)) && (!category || i.category.code === category),
    )
    return { ...d, query: q, total: items.length, items: items.slice(0, limit) }
  }
  const p = new URLSearchParams({ q: toStandardUzbek(q), limit: String(limit) })
  if (category) p.set('category', category)
  return get(`/consumer/search?${p}`)
}

export async function getHomeRecommendations(category: string): Promise<SearchResp> {
  if (category !== 'food') return search('', category, 6)
  const data = await search('', category, 100)
  // Среди брендов выбираем больше доступных предложений, не выдавая их за объём продаж.
  const items = dailySelection([...data.items].sort((a, b) => b.offers_count - a.offers_count || a.id.localeCompare(b.id)), item => item)
  return { ...data, total: items.length, items }
}

export async function getHomeDeals(category: string): Promise<DealsResp> {
  if (category !== 'food') return getDeals(category, 6)
  // Только подтверждённые API скидки; разнообразие основных продуктов вместо повторов сладостей.
  const data = await getDeals(category, 100)
  const items = dailySelection(data.items, item => item.family)
  return { ...data, total: items.length, items }
}

export async function getCompare(ids: string[]): Promise<import('./types').CompareResp> {
  return get(`/consumer/compare?ids=${encodeURIComponent(ids.join(','))}`)
}

export async function getFamily(id: string): Promise<FamilyResp> {
  if (USE_MOCKS) {
    const d = await mock<FamilyResp>('consumer_family')
    if (id !== d.family.id && !d.variants.some((v) => v.id === id)) throw new ApiError(404, 'API 404')
    return { ...d, selected: d.variants.some((v) => v.id === id) ? id : d.selected }
  }
  return get(`/consumer/families/${encodeURIComponent(id)}`)
}

export async function getOffers(id: string): Promise<OffersResp> {
  if (USE_MOCKS) {
    const d = await mock<OffersResp>('consumer_product_offers')
    if (d.product.id !== id) throw new ApiError(404, 'API 404')
    return d
  }
  return get(`/consumer/products/${encodeURIComponent(id)}/offers`)
}

export async function getHistory(id: string): Promise<HistoryResp> {
  if (USE_MOCKS) {
    const d = await mock<HistoryResp>('consumer_product_history')
    if (d.product.id !== id) throw new ApiError(404, 'API 404')
    return d
  }
  return get(`/consumer/products/${encodeURIComponent(id)}/history`)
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

export async function getUnitStats(): Promise<import('./types').UnitStats> {
  return get('/consumer/unit-stats')
}

export async function getInsights(): Promise<import('./types').InsightsData> {
  return USE_MOCKS ? mock('consumer_insights') : get('/consumer/insights')
}

export async function getDrivers(product: string, store: string): Promise<import('./types').Drivers> {
  if (USE_MOCKS) {
    const rows = await mock<Record<string, import('./types').Drivers>>('consumer_drivers')
    const row = rows[`${product}|${store}`]
    if (!row) throw new ApiError(404, 'API 404')
    return row
  }
  return get(`/consumer/products/${encodeURIComponent(product)}/drivers?${new URLSearchParams({ store })}`)
}

export async function askAssistant(message: string, lang: import('./types').Lang, context?: import('./types').AssistantContext) {
  const signal = AbortSignal.timeout(90000)
  const response = await fetch(API + '/consumer/assistant', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
    body: JSON.stringify({ message: lang === 'uz' ? toStandardUzbek(message) : message, lang, ...context })
  })
  if (!response.ok) throw new ApiError(response.status, String(response.status))
  return await response.json() as import('./types').AssistantAnswer
}

export async function getBasketPlan(items: { product_id: string; qty: number }[], maxStores = 3): Promise<import('./types').BasketPlanResp> {
  let response: Response
  try {
    response = await fetch(API + '/consumer/basket/plan', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({ items, max_stores: maxStores }),
    })
  } catch { throw new ApiError(0, 'network') }
  if (!response.ok) throw new ApiError(response.status, `API ${response.status}`)
  return await response.json() as import('./types').BasketPlanResp
}
