import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HeaderBar } from '../components/HeaderBar'
import { useI18n, formatCurrency, formatTashkentDateTime } from '../i18n/useI18n'
import { pickLocalized } from '../api/types'
import { normalizeSearch } from '../search'
import { baseLang } from '../../../shared/uzbek'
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
})
