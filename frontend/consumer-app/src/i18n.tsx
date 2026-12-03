import { baseLang, displayUzbek, htmlLang, isUiLang, LANGUAGE_OPTIONS, normalizeLang, type UiLang } from '../../shared/uzbek'
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Flag, I18n, Lang } from './types'
import { uz } from './locales/uz'
import type { Key } from './locales/uz'
import { ru } from './locales/ru'
import { en } from './locales/en'

const DICT: Record<Lang, Record<Key, string>> = { uz, ru, en }
export const LANGS = LANGUAGE_OPTIONS
const UNIT: Record<string, I18n> = {
  kg: { uz: 'kg', ru: 'кг', en: 'kg' },
  L: { uz: 'l', ru: 'л', en: 'L' },
  dona: { uz: 'dona', ru: 'шт.', en: 'pc' },
}

function initialLang(): UiLang {
  const saved = localStorage.getItem('lang')
  if (isUiLang(saved)) return normalizeLang(saved)
  const nav = (navigator.language || 'uz').slice(0, 2)
  return nav === 'ru' ? 'ru' : nav === 'en' ? 'en' : 'uz-new'
}

interface Ctx {
  lang: Lang
  locale: UiLang
  setLang: (l: UiLang) => void
  text: (value: string) => string
  t: (key: Key, vars?: Record<string, string | number | undefined>) => string
  tr: (o: I18n) => string
  money: (n: number) => string
  unit: (u: string) => string
  flagText: (f: Flag) => string
}
const I18nCtx = createContext<Ctx | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<UiLang>(initialLang)
  const setLang = (l: UiLang) => setLocale(normalizeLang(l))
  const lang = baseLang(locale)
  const text = useCallback((value: string) => displayUzbek(value, locale), [locale])
  const t = useCallback<Ctx['t']>(
    (key, vars) => text(DICT[lang][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars?.[k] ?? ''))),
    [lang, text],
  )
  const value = useMemo<Ctx>(() => {
    const money = (n: number) => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${text(DICT[lang].currency)}`
    const flagText = (f: Flag) => {
      const key = `flag.${f.code}` as Key
      if (!(key in DICT[lang])) return text(f.text)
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
    return { lang, locale, setLang, t, text, tr: (o) => text(o[lang] ?? o.uz), money, unit: (u) => text(UNIT[u]?.[lang] ?? u), flagText }
  }, [lang, locale, t, text])

  useEffect(() => {
    localStorage.setItem('lang', locale)
    document.documentElement.lang = htmlLang(locale)
    document.title = text(DICT[lang]['app.title'])
  }, [lang, locale, text])

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

export function useI18n(): Ctx {
  const c = useContext(I18nCtx)
  if (!c) throw new Error('LangProvider yo‘q')
  return c
}
