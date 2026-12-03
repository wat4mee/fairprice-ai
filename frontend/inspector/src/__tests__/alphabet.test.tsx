import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HeaderBar } from '../components/HeaderBar'
import { useI18n, formatCurrency, formatTashkentDateTime } from '../i18n/useI18n'
import { pickLocalized } from '../api/types'
import { normalizeSearch } from '../search'
import { baseLang, LANGUAGE_OPTIONS } from '../../../shared/uzbek'
function Header() { const { lang, t, setLang } = useI18n(); return <HeaderBar lang={lang} t={t} onLangChange={setLang} /> }
beforeEach(() => { localStorage.clear(); window.history.replaceState({}, '', '/') })
afterEach(cleanup)
describe('inspector new Uzbek alphabet', () => {
  it('converts API text, currency, dates and search without changing API language', () => {
    expect(pickLocalized({ uz: "O‘rik sharbati", ru: 'Сок' }, '', 'uz-new')).toBe('Örik şarbati')
    expect(formatCurrency(25000, 'uz-new')).toBe('25 000 söm')
    expect(formatTashkentDateTime('2026-12-03T06:00:00Z', 'uz-new')).toContain('Toşkent')
    expect(normalizeSearch('QÖY GÖŞTI')).toBe(normalizeSearch("Qo‘y go‘shti"))
    expect(baseLang('uz-new')).toBe('uz')
  })
  it('selects and restores O’Z independently from ÖZ', () => {
    const rendered = render(<Header />)
    fireEvent.click(document.querySelector('summary')!)
    expect(document.querySelectorAll('.language-options button')).toHaveLength(4)
    fireEvent.click(screen.getByRole('button', { name: 'O‘zbekcha' }))
    expect(document.querySelector('summary')).toHaveTextContent('O’Z')
    expect(localStorage.getItem('lang')).toBe('uz')
    expect(localStorage.getItem('fairprice.inspector.lang')).toBe('uz')
    expect(pickLocalized({ uz: 'Shakar' }, '', 'uz')).toBe('Shakar')
    expect(formatCurrency(25000, 'uz')).toBe('25 000 so‘m')
    rendered.unmount(); render(<Header />)
    expect(document.querySelector('summary')).toHaveTextContent('O’Z')
  })
  it('selects and persists ÖZ from the dropdown and follows a shared storefront preference', () => {
    const rendered = render(<Header />)
    fireEvent.click(document.querySelector('summary')!)
    fireEvent.click(screen.getByRole('button', { name: 'Özbekça — yangi alifbo' }))
    expect(document.querySelector('summary')).toHaveTextContent('ÖZ')
    expect(document.documentElement.lang).toBe('uz-Latn')
    expect(localStorage.getItem('fairprice.inspector.lang')).toBe('uz-new')
    expect(localStorage.getItem('lang')).toBe('uz-new')
    expect(document.querySelector('details')).not.toHaveAttribute('open')
    rendered.unmount(); render(<Header />)
    expect(document.querySelector('summary')).toHaveTextContent('ÖZ')
    fireEvent.keyDown(document.querySelector('summary')!, { key: 'ArrowDown' })
    expect(screen.getByRole('button', { name: 'Özbekça — yangi alifbo' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(document.querySelector('summary')).toHaveFocus()
  })
  it('renders decorative inline SVG flags without duplicating UZ/RU/GB letters (#1)', () => {
    for (const opt of LANGUAGE_OPTIONS) {
      expect(opt.flag).not.toMatch(/[\u{1F1E6}-\u{1F1FF}]/u)
    }
    render(<Header />)
    const summary = document.querySelector('summary')!
    const flagEl = summary.querySelector('.language-flag')!
    expect(flagEl).toHaveAttribute('aria-hidden', 'true')
    expect(flagEl.querySelector('svg')).not.toBeNull()
    expect(flagEl).toHaveAttribute('data-flag', 'uz')
    expect(summary.textContent?.trim()).toBe('ÖZ')

    fireEvent.click(summary)
    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    expect(summary.querySelector('.language-flag')).toHaveAttribute('data-flag', 'gb')
    expect(summary.textContent?.trim()).toBe('EN')
  })
})
