import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Header from '../components/Header'
import { LangProvider } from '../i18n'
import { setCompare } from '../compareList'
import { addToBasket, clearBasket } from '../basketList'

function RouteProbe() { return <main><output>{useLocation().pathname}</output><button>Outside header</button></main> }
function view(path = '/') {
  return render(<LangProvider><MemoryRouter basename="/app" initialEntries={[`/app${path}`]}><Header /><RouteProbe /></MemoryRouter></LangProvider>)
}

let mediaListener: () => void
let media: { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> }
beforeEach(() => {
  localStorage.setItem('lang', 'en')
  setCompare([])
  clearBasket()
  media = { matches: false, addEventListener: vi.fn((_, listener) => { mediaListener = listener }), removeEventListener: vi.fn() }
  vi.stubGlobal('matchMedia', vi.fn(() => media))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('Consumer header', () => {
  it('highlights the catalog on product pages and keeps the live comparison count', () => {
    setCompare(['a', 'b'])
    view('/product/milk')
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(nav).getAllByRole('link')).toHaveLength(4)
    expect(within(nav).getByRole('link', { name: 'Catalog' })).toHaveAttribute('aria-current', 'location')
    expect(within(nav).getByRole('link', { name: /^Compare/ })).toHaveTextContent('2')
    act(() => setCompare(['a']))
    expect(within(nav).getByRole('link', { name: /^Compare/ })).toHaveTextContent('1')
    expect(screen.queryByRole('button', { name: 'Open menu' })).not.toBeInTheDocument()
  })

  it('exposes every workspace and closes on Escape, outside click and focus leaving', () => {
    view()
    const trigger = screen.getByRole('button', { name: 'Workspaces' })
    fireEvent.click(trigger)
    const nav = screen.getByRole('navigation', { name: 'Workspaces' })
    expect(within(nav).getAllByRole('link').map(a => a.getAttribute('href'))).toEqual(['/app/seller', '/app/store-dashboard', '/regulator/'])
    act(() => within(nav).getAllByRole('link')[0].focus())
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('navigation', { name: 'Workspaces' })).not.toBeInTheDocument()
    fireEvent.click(trigger)
    act(() => screen.getByRole('button', { name: 'Outside header' }).focus())
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes the workspace dropdown after navigating and marks the selected dashboard', () => {
    view()
    fireEvent.click(screen.getByRole('button', { name: 'Workspaces' }))
    fireEvent.click(screen.getByRole('link', { name: /Store dashboard/ }))
    expect(screen.getByRole('status')).toHaveTextContent('/store-dashboard')
    expect(screen.getByRole('button', { name: 'Workspaces' })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Workspaces' }))
    expect(screen.getByRole('link', { name: /Store dashboard/ })).toHaveAttribute('aria-current', 'page')
  })

  it('keeps mobile links out of the tab order until opened, then closes after navigation', () => {
    media.matches = true
    view()
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument()
    const trigger = screen.getByRole('button', { name: 'Open menu' })
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('link', { name: 'Catalog' }))
    expect(screen.getByRole('status')).toHaveTextContent('/search')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument()
  })

  it('dismisses mobile menus one level at a time and returns keyboard focus', () => {
    media.matches = true
    view()
    const trigger = screen.getByRole('button', { name: 'Open menu' })
    fireEvent.click(trigger)
    const workspaces = screen.getByRole('button', { name: 'Workspaces' })
    fireEvent.click(workspaces)
    fireEvent.keyDown(workspaces, { key: 'Escape' })
    expect(workspaces).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(workspaces, { key: 'Escape' })
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('retains ÖZ, RU, EN and O’Z and restores the saved locale', () => {
    localStorage.setItem('lang', 'uz-new')
    view()
    expect(screen.getByRole('link', { name: 'Boş sahifa' })).toBeInTheDocument()
    for (const [language, home] of [['RU · Русский', 'Главная'], ['EN · English', 'Home'], ['ÖZ · Özbekça — yangi alifbo', 'Boş sahifa'], ['O’Z · O‘zbekcha', 'Bosh sahifa']]) {
      fireEvent.click(document.querySelector('.language-picker summary')!)
      fireEvent.click(screen.getByRole('button', { name: language }))
      expect(screen.getByRole('link', { name: home })).toBeInTheDocument()
    }
    expect(localStorage.getItem('lang')).toBe('uz')
  })

  it('keeps the smart basket link and updates its real product count', () => {
    view()
    const link = screen.getByRole('link', { name: 'Open basket' })
    expect(link).toHaveAttribute('href', '/app/basket')
    act(() => { addToBasket('milk'); addToBasket('bread') })
    expect(link).toHaveAccessibleName(/2/)
    fireEvent.click(link)
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('status')).toHaveTextContent('/basket')
  })

  it('does not dismiss links before a Safari pointer click with a null focus target', () => {
    view()
    const trigger = screen.getByRole('button', { name: 'Workspaces' })
    fireEvent.click(trigger)
    fireEvent.blur(trigger, { relatedTarget: null })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('link', { name: /Store dashboard/ }))
    expect(screen.getByRole('status')).toHaveTextContent('/store-dashboard')
  })

  it('resets expanded menus when changing between desktop and mobile', () => {
    view()
    fireEvent.click(screen.getByRole('button', { name: 'Workspaces' }))
    act(() => { media.matches = true; mediaListener() })
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    act(() => { media.matches = false; mediaListener() })
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Workspaces' })).toHaveAttribute('aria-expanded', 'false')
  })
})
