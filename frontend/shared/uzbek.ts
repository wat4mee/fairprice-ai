// Вариант алфавита из пользовательского образца; язык API остаётся uz.
export type BaseLang = 'uz' | 'ru' | 'en'
export type UiLang = BaseLang | 'uz-new'
export type FlagCode = 'uz' | 'ru' | 'gb'
export interface FlagShapeSpec {
  tag: 'path' | 'circle'
  fill?: string
  stroke?: string
  strokeWidth?: number
  d?: string
  cx?: number
  cy?: number
  r?: number
}
export const LANGUAGE_FLAG_SHAPES: Record<FlagCode, readonly FlagShapeSpec[]> = {
  uz: [
    { tag: 'path', d: 'M0 0 H24 V8 H0 Z', fill: '#0099b5' },
    { tag: 'path', d: 'M0 8 H24 V9 H0 Z', fill: '#ce1126' },
    { tag: 'path', d: 'M0 9 H24 V15 H0 Z', fill: '#ffffff' },
    { tag: 'path', d: 'M0 15 H24 V16 H0 Z', fill: '#ce1126' },
    { tag: 'path', d: 'M0 16 H24 V24 H0 Z', fill: '#1eb53a' },
    { tag: 'path', d: 'M7.4 2.1 A2.1 2.1 0 1 0 7.4 6.1 A1.65 1.65 0 1 1 7.4 2.1 Z', fill: '#ffffff' },
    { tag: 'circle', cx: 9.6, cy: 3.1, r: 0.55, fill: '#ffffff' },
    { tag: 'circle', cx: 11.4, cy: 3.1, r: 0.55, fill: '#ffffff' },
    { tag: 'circle', cx: 11.4, cy: 4.9, r: 0.55, fill: '#ffffff' },
  ],
  ru: [
    { tag: 'path', d: 'M0 0 H24 V8 H0 Z', fill: '#ffffff' },
    { tag: 'path', d: 'M0 8 H24 V16 H0 Z', fill: '#0039a6' },
    { tag: 'path', d: 'M0 16 H24 V24 H0 Z', fill: '#d52b1e' },
  ],
  gb: [
    { tag: 'path', d: 'M0 0 H24 V24 H0 Z', fill: '#012169' },
    { tag: 'path', d: 'M0 0 L24 24 M24 0 L0 24', stroke: '#ffffff', strokeWidth: 4.2 },
    { tag: 'path', d: 'M0 0 L24 24 M24 0 L0 24', stroke: '#c8102e', strokeWidth: 2 },
    { tag: 'path', d: 'M12 0 V24 M0 12 H24', stroke: '#ffffff', strokeWidth: 6.8 },
    { tag: 'path', d: 'M12 0 V24 M0 12 H24', stroke: '#c8102e', strokeWidth: 3.8 },
  ],
}
export const LANGUAGE_OPTIONS: { code: UiLang; label: string; name: string; flag: FlagCode }[] = [
  { code: 'uz-new', label: 'ÖZ', name: 'Özbekça — yangi alifbo', flag: 'uz' },
  { code: 'ru', label: 'RU', name: 'Русский', flag: 'ru' },
  { code: 'en', label: 'EN', name: 'English', flag: 'gb' },
  { code: 'uz', label: 'O’Z', name: 'O‘zbekcha', flag: 'uz' },
]
export const baseLang = (lang: UiLang): BaseLang => lang === 'uz-new' ? 'uz' : lang
export const htmlLang = (lang: UiLang) => lang === 'uz-new' ? 'uz-Latn' : lang
export const isUiLang = (lang: string | null | undefined): lang is UiLang =>
  lang === 'uz' || lang === 'uz-new' || lang === 'ru' || lang === 'en'
// Сохраняем выбор алфавита: uz — обычная латиница, uz-new — новый вариант.
export const normalizeLang = (lang: UiLang): UiLang => lang

// URL, адреса почты и фрагменты кода не являются узбекским текстом.
const protectedText = /(https?:\/\/[^\s]+|www\.[^\s]+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?<![oOgG])`[^`]*`)/gi
function convert(text: string, transform: (part: string) => string): string {
  return text.split(protectedText).map((part, index) => index % 2 ? part : transform(part.normalize('NFC'))).join('')
}
export function toNewUzbek(text: string): string {
  return convert(text, part => part
    .replace(/([oOgG])['’‘ʻʼ`´ʹ′]/g, (_, letter: string) => ({ o: 'ö', O: 'Ö', g: 'ğ', G: 'Ğ' }[letter]!))
    .replace(/sh|ch/gi, pair => pair[0] === pair[0].toUpperCase()
      ? (pair[0] === 'S' ? 'Ş' : 'Ç') : (pair[0] === 's' ? 'ş' : 'ç')))
}
export function toStandardUzbek(text: string): string {
  return convert(text, part => part.replace(/[ÖöĞğŞşÇç]/g, (letter, index: number) => {
    if (letter === 'Ö') return "O'"
    if (letter === 'ö') return "o'"
    if (letter === 'Ğ') return "G'"
    if (letter === 'ğ') return "g'"
    if (letter === 'ş') return 'sh'
    if (letter === 'ç') return 'ch'
    const upper = /[A-ZÖĞŞÇ]/.test(part[index + 1] ?? '')
    return letter === 'Ş' ? (upper ? 'SH' : 'Sh') : (upper ? 'CH' : 'Ch')
  }))
}
export const displayUzbek = (text: string, lang: UiLang) => lang === 'uz-new' ? toNewUzbek(text) : text
// Меняем только значения словаря, не ключи и не структуру API.
export function newAlphabetDictionary<T>(value: T): T {
  if (typeof value === 'string') return toNewUzbek(value) as T
  if (Array.isArray(value)) return value.map(newAlphabetDictionary) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, newAlphabetDictionary(item)])) as T
  return value
}

export function closeLanguageMenu(menu: HTMLDetailsElement | null, focus = true) {
  if (!menu) return
  menu.open = false
  if (focus) menu.querySelector('summary')?.focus()
}
export function languageMenuKey(event: { key: string; preventDefault: () => void; currentTarget: HTMLDetailsElement; target: EventTarget }) {
  const menu = event.currentTarget
  if (event.key === 'Escape') { event.preventDefault(); closeLanguageMenu(menu); return }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault(); menu.open = true
  const buttons = Array.from(menu.querySelectorAll('button'))
  const current = buttons.indexOf(event.target as HTMLButtonElement)
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
    event.key === 'ArrowDown' ? (current + 1) % buttons.length : (current < 0 ? buttons.length - 1 : (current + buttons.length - 1) % buttons.length)
  buttons[index]?.focus()
}
