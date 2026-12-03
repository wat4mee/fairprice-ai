import { useSyncExternalStore } from 'react'

// Taqqoslash ro'yxati (Taqqoz.uz kabi «taqqoslashga qo'shish»): brauzerda saqlanadi, barcha sahifalarda umumiy.
const KEY = 'fp.compare'
export const COMPARE_MAX = 3
const read = (): string[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string').slice(0, COMPARE_MAX) : []
  } catch { return [] }
}
let cache = read()
const subs = new Set<() => void>()

export function setCompare(ids: string[]) {
  cache = [...new Set(ids)].slice(-COMPARE_MAX)
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* saqlash o'chiq bo'lsa ro'yxat sessiyada qoladi */ }
  subs.forEach(f => f())
}
export const toggleCompare = (id: string) => setCompare(cache.includes(id) ? cache.filter(x => x !== id) : [...cache, id])
export function useCompareList() {
  return useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb) } }, () => cache)
}
