import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { baseLang, displayUzbek, LANGUAGE_OPTIONS, newAlphabetDictionary, toNewUzbek, toStandardUzbek } from '../../../shared/uzbek'
import { LangProvider, useI18n } from '../i18n'
import { LangSwitch } from '../components/ui'
import { askAssistant, search } from '../api'

beforeEach(() => localStorage.setItem('lang', 'en'))
afterEach(() => { cleanup(); vi.restoreAllMocks() })
function Probe() {
  const { t, tr, lang, locale, money } = useI18n()
  return <><LangSwitch /><h1>{t('nav.compare')}</h1><p>{tr({ uz: "Qo‘y go‘shti", ru: 'Баранина', en: 'Lamb' })}</p>
    <output>{locale} / {lang}</output><p>{money(6100)}</p></>
}
const view = () => render(<LangProvider><Probe /></LangProvider>)

describe('Uzbek alphabet from the reference', () => {
  it.each(["'", '‘', '’', 'ʻ', 'ʼ', '`', '´', 'ʹ', '′'])('converts apostrophe variant %s without changing tutuq signs', apostrophe => {
    expect(toNewUzbek(`O${apostrophe}zbekiston G${apostrophe}isht o${apostrophe}z g${apostrophe}isht ma’lumot`)).toBe('Özbekiston Ğişt öz ğişt ma’lumot')
  })
  it('keeps case, numbers, punctuation, ng and non-Uzbek text intact', () => {
    expect(toNewUzbek('SHISHA Choy choy shakar yangi 30 kun, 25.5% — ma’no, s’h')).toBe('ŞIŞA Çoy çoy şakar yangi 30 kun, 25.5% — ma’no, s’h')
    expect(displayUzbek('Shopping and Chocolate', 'en')).toBe('Shopping and Chocolate')
    expect(displayUzbek('Русский текст', 'ru')).toBe('Русский текст')
    expect(toNewUzbek('https://shop.uz/choy shoh@example.uz `showCase`')).toBe('https://shop.uz/choy shoh@example.uz `showCase`')
  })
  it('normalizes new letters for search and is idempotent', () => {
    expect(toStandardUzbek('ŞAKAR Çoy Qöy göşti Ğişt')).toBe("SHAKAR Choy Qo'y go'shti G'isht")
    expect(toStandardUzbek('O\u0308zbekiston')).toBe("O'zbekiston")
    const once = toNewUzbek('Chegirma O‘zbekcha G‘isht')
    expect(toNewUzbek(once)).toBe(once)
    expect(baseLang('uz-new')).toBe('uz')
  })
  it('converts dictionary values without renaming identifiers or changing numbers', () => {
    const original = { showChart: 'Chegirma', nested: { id: 25, text: 'O‘sish' } }
    expect(newAlphabetDictionary(original)).toEqual({ showChart: 'Çegirma', nested: { id: 25, text: 'Ösiş' } })
    expect(original.showChart).toBe('Chegirma')
  })
  it('switches ÖZ, updates catalog text and currency, persists, and restores the other languages', () => {
    const rendered = view()
    fireEvent.click(document.querySelector('summary')!)
    expect(Array.from(document.querySelectorAll('.language-options button')).map(button => button.getAttribute('aria-label'))).toEqual(['ÖZ · Özbekça — yangi alifbo', 'RU · Русский', 'EN · English', 'O’Z · O‘zbekcha'])
    fireEvent.click(screen.getByRole('button', { name: 'ÖZ · Özbekça — yangi alifbo' }))
    expect(screen.getByRole('heading')).toHaveTextContent('Taqqoslaş')
    expect(screen.getByText('Qöy göşti')).toBeVisible()
    expect(screen.getByText('6 100 söm')).toBeVisible()
    expect(screen.getByText('uz-new / uz')).toBeVisible()
    expect(localStorage.getItem('lang')).toBe('uz-new')
    expect(document.documentElement.lang).toBe('uz-Latn')
    expect(document.querySelector('details')).not.toHaveAttribute('open')
    rendered.unmount(); view()
    expect(screen.getByText('Qöy göşti')).toBeVisible()
    for (const [name, heading] of [['RU · Русский', 'Сравнение'], ['EN · English', 'Compare'], ['O’Z · O‘zbekcha', 'Taqqoslash'], ['ÖZ · Özbekça — yangi alifbo', 'Taqqoslaş']]) {
      fireEvent.click(document.querySelector('summary')!)
      fireEvent.click(screen.getByRole('button', { name }))
      expect(screen.getByRole('heading')).toHaveTextContent(heading)
    }
  })
  it('supports keyboard movement, escape and outside click', () => {
    view()
    const trigger = document.querySelector('summary')!
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(screen.getByRole('button', { name: 'ÖZ · Özbekça — yangi alifbo' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(screen.getByRole('button', { name: 'O’Z · O‘zbekcha' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(trigger).toHaveFocus(); expect(document.querySelector('details')).not.toHaveAttribute('open')
    fireEvent.click(trigger); fireEvent.pointerDown(document.body)
    expect(document.querySelector('details')).not.toHaveAttribute('open')
  })
  it('restores plain Uzbek without converting it to the new alphabet', () => {
    localStorage.setItem('lang', 'uz')
    view()
    expect(screen.getByText('uz / uz')).toBeVisible()
    expect(screen.getByRole('heading')).toHaveTextContent('Taqqoslash')
    expect(screen.getByText('Qo‘y go‘shti')).toBeVisible()
    expect(screen.getByText("6 100 so'm")).toBeVisible()
    expect(localStorage.getItem('lang')).toBe('uz')
  })
  it('persists a selected O’Z and restores it after remount', () => {
    const rendered = view()
    fireEvent.click(document.querySelector('summary')!)
    fireEvent.click(screen.getByRole('button', { name: 'O’Z · O‘zbekcha' }))
    expect(localStorage.getItem('lang')).toBe('uz')
    expect(document.querySelector('summary')).toHaveTextContent('O’Z')
    expect(document.querySelector('details')).not.toHaveAttribute('open')
    rendered.unmount(); view()
    expect(screen.getByRole('heading')).toHaveTextContent('Taqqoslash')
    expect(document.querySelector('summary')).toHaveTextContent('O’Z')
  })
  it('keeps the menu open when blur has no related target (Safari does not focus clicked buttons)', () => {
    view()
    const trigger = document.querySelector('summary')!
    fireEvent.click(trigger)
    const details = document.querySelector('details')!
    expect(details).toHaveAttribute('open')
    fireEvent.blur(trigger, { relatedTarget: null })
    expect(details).toHaveAttribute('open')
  })
  it('normalizes search and assistant text while preserving the API language contract', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }))
    await search('Şakar', 'food')
    const url = new URL(String(fetcher.mock.calls[0][0]), 'http://localhost')
    expect(url.searchParams.get('q')).toBe('Shakar')
    fetcher.mockResolvedValue(new Response(JSON.stringify({ text: '', links: [], rows: [], source: 'demo', mode: 'simple' }), { status: 200 }))
    await askAssistant('Eng arzon çoy qayerda?', baseLang('uz-new'))
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2))
    expect(JSON.parse(String(fetcher.mock.calls[1][1]?.body))).toMatchObject({ message: 'Eng arzon choy qayerda?', lang: 'uz' })
  })
  it('renders shared inline SVG flags without Windows emoji letter duplication (#1)', () => {
    for (const opt of LANGUAGE_OPTIONS) {
      expect(opt.flag).not.toMatch(/[\u{1F1E6}-\u{1F1FF}]/u)
    }
    view()
    const summary = document.querySelector('summary')!
    const flagEl = summary.querySelector('.language-flag')!
    expect(flagEl).toHaveAttribute('aria-hidden', 'true')
    expect(flagEl.querySelector('svg')).not.toBeNull()
    expect(summary.textContent?.trim()).toBe('EN')
    expect(flagEl).toHaveAttribute('data-flag', 'gb')

    fireEvent.click(summary)
    fireEvent.click(screen.getByRole('button', { name: 'RU · Русский' }))
    expect(summary.textContent?.trim()).toBe('RU')
    expect(summary.querySelector('.language-flag')).toHaveAttribute('data-flag', 'ru')
  })
})
