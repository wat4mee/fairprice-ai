import { useSyncExternalStore } from 'react'

// Aqlli savat: brauzerda saqlanadi, barcha sahifalarda umumiy (compareList.ts uslubida). Shartnoma: docs/basket-api.md
const KEY = 'fp.basket'
export const BASKET_MAX = 12
export const QTY_MAX = 20
export interface BasketLine { product_id: string; qty: number }

const clamp = (qty: number) => Math.min(QTY_MAX, Math.max(1, Math.round(qty) || 1))

// localStorage'dagi buzilgan yoki begona qiymatlar tashlab yuboriladi, takroriy id birinchisida qoladi
const sanitize = (raw: unknown): BasketLine[] => {
  if (!Array.isArray(raw)) return []
  const out: BasketLine[] = []
  for (const x of raw) {
    if (typeof x?.product_id !== 'string' || typeof x.qty !== 'number') continue
    if (!out.some(l => l.product_id === x.product_id)) out.push({ product_id: x.product_id, qty: clamp(x.qty) })
  }
  return out.slice(0, BASKET_MAX)
}
const read = (): BasketLine[] => {
  try { return sanitize(JSON.parse(localStorage.getItem(KEY) ?? '[]')) } catch { return [] }
}
let cache = read()
const subs = new Set<() => void>()

function save(next: BasketLine[]) {
  cache = next
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* saqlash o'chiq bo'lsa savat sessiyada qoladi */ }
  subs.forEach(f => f())
}

// false — savat to'la yoki shu tovar soni chegarada
export function addToBasket(id: string): boolean {
  const line = cache.find(l => l.product_id === id)
  if (line ? line.qty >= QTY_MAX : cache.length >= BASKET_MAX) return false
  save(line ? cache.map(l => l === line ? { ...l, qty: l.qty + 1 } : l) : [...cache, { product_id: id, qty: 1 }])
  return true
}
export const setQty = (id: string, qty: number) => save(cache.map(l => l.product_id === id ? { ...l, qty: clamp(qty) } : l))
export const removeFromBasket = (id: string) => save(cache.filter(l => l.product_id !== id))
export const clearBasket = () => save([])
export const reloadBasket = () => { cache = read(); subs.forEach(f => f()) }

export function useBasket() {
  return useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb) } }, () => cache)
}
