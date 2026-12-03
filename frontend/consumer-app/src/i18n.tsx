import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Flag, I18n, Lang } from './types'
import { uz } from './locales/uz'
import type { Key } from './locales/uz'
import { ru } from './locales/ru'
import { en } from './locales/en'

const DICT: Record<Lang, Record<Key, string>> = { uz, ru, en }
export const LANGS: { code: Lang; label: string; name: string }[] = [
  { code: 'uz', label: 'UZ', name: 'O‘zbekcha' },
  { code: 'ru', label: 'RU', name: 'Русский' },
  { code: 'en', label: 'EN', name: 'English' },
]
const UNIT: Record<string, I18n> = {
  kg: { uz: 'kg', ru: 'кг', en: 'kg' },
  L: { uz: 'l', ru: 'л', en: 'L' },
  dona: { uz: 'dona', ru: 'шт.', en: 'pc' },
}

function initialLang(): Lang {
  const saved = localStorage.getItem('lang')
  if (saved === 'uz' || saved === 'ru' || saved === 'en') return saved
  const nav = (navigator.language || 'uz').slice(0, 2)
  return nav === 'ru' ? 'ru' : nav === 'en' ? 'en' : 'uz'
}

interface Ctx {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: Key, vars?: Record<string, string | number | undefined>) => string
  tr: (o: I18n) => string
  money: (n: number) => string
  unit: (u: string) => string
  flagText: (f: Flag) => string
}
const I18nCtx = createContext<Ctx | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang)
  const t = useCallback<Ctx['t']>(
    (key, vars) => DICT[lang][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars?.[k] ?? '')),
    [lang],
  )
  const value = useMemo<Ctx>(() => {
    const money = (n: number) => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${DICT[lang].currency}`
    const flagText = (f: Flag) => {
      const key = `flag.${f.code}` as Key
      if (!(key in DICT[lang])) return f.text
      const p = f.params
      const m = (k: string) => (typeof p[k] === 'number' ? money(p[k] as number) : '')
      return t(key, {
        pct: p.increase_pct as number, old: m('old_price'), new: m('new_price'), lead: p.lead_hours as number,
        dev: p.deviation_pct as number, median: m('median'), min: m('pre_discount_min'), n: p.n as number,
        pmin: p.pct_min as number, pmax: p.pct_max as number, store: p.store as string,
        months: p.months as number, monthly: m('monthly'), total: m('total'), over: p.overpay_pct as number,
        stock: p.stock as number, hours: p.hours as number,
      })
    }
    return { lang, setLang, t, tr: (o) => o[lang] ?? o.uz, money, unit: (u) => UNIT[u]?.[lang] ?? u, flagText }
  }, [lang, t])

  useEffect(() => {
    localStorage.setItem('lang', lang)
    document.documentElement.lang = lang
    document.title = DICT[lang]['app.title']
  }, [lang])

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

export function useI18n(): Ctx {
  const c = useContext(I18nCtx)
  if (!c) throw new Error('LangProvider yo‘q')
  return c
}
