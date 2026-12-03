import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Compare from '../pages/Compare'
import { LangProvider } from '../i18n'
import * as api from '../api'
import type { CompareItem, CompareResp } from '../types'

const name = (uz: string) => ({ uz, ru: uz, en: uz })
const item = (id: string, nameEn: string, price: number, unitValue: number, quality: number): CompareItem => ({
  product_id: id, family: { id: nameEn, name: name(nameEn), image: '/consumer/img/sut.jpg', category: { code: 'food', name: name('Food') }, quality_score: quality },
  pack: name('1 l'), unit: 'L', offers_count: 5, min_price: price, median_price: price + 300, max_price: price + 900, spread_pct: 15,
  cheapest_store: { id: 's01', name: 'MahallaMarket', type: 'supermarket', city: name('Tashkent'), rating: 4.5 },
  unit_price: { value: unitValue, unit: 'L' }, verdicts: { real: 1, fake: 2, suspicious: 0 }, flags: 1,
})
const resp: CompareResp = {
  note: 'demo', same_category: true, comparable_units: true,
  items: [item('p1', 'Milk A', 6100, 6100, 70), item('p2', 'Milk B', 9200, 4600, 75)],
  winners: { price: 'p1', unit_price: 'p2', quality: 'p2', spread: null },
}
const variants = (id: string, pack: string) => ({ id, pack: name(pack), unit: 'L', qty: 1, offers_count: 5, min_price: 6000, unit_price: null })

beforeEach(() => {
  localStorage.setItem('lang', 'en')
  vi.spyOn(api, 'search').mockResolvedValue({ note: '', query: '', total: 0, items: [] })
  vi.spyOn(api, 'getCompare').mockResolvedValue(resp)
  vi.spyOn(api, 'getFamily').mockImplementation(async (id: string) => ({
    note: '', selected: id, family: resp.items[0].family, variants: [variants('p1', '1 l'), variants('p2', '2 l')],
  }) as never)
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const view = (url: string) => render(<LangProvider><MemoryRouter initialEntries={[url]}><Compare /></MemoryRouter></LangProvider>)

describe('compare page', () => {
  it('shows a side-by-side table with winners from the API', async () => {
    view('/compare?ids=p1,p2')
    const table = await screen.findByRole('table')
    expect(api.getCompare).toHaveBeenCalledWith(['p1', 'p2'])
    const unitRow = within(table).getByRole('row', { name: /Unit price/ })
    expect(unitRow).toHaveTextContent('4 600')
    const wins = within(unitRow).getAllByText(/Best/)
    expect(wins).toHaveLength(1)
    expect(wins[0].closest('td')).toHaveTextContent('4 600')
    expect(within(table).getByRole('row', { name: /Spread/ })).not.toHaveTextContent('Best')
    expect(within(table).getByRole('row', { name: /Discount check/ })).toHaveTextContent('1 real · 2 fake')
  })

  it('asks for one more product and warns when categories differ', async () => {
    vi.spyOn(api, 'getCompare').mockResolvedValue({ ...resp, items: [resp.items[0]] })
    view('/compare?ids=p1')
    expect(await screen.findByText('Pick one more product to compare.')).toBeVisible()
    cleanup()
    vi.spyOn(api, 'getCompare').mockResolvedValue({ ...resp, same_category: false, comparable_units: false })
    view('/compare?ids=p1,p2')
    expect(await screen.findByText(/different categories/)).toBeVisible()
  })

  it('removes a product and marks selected search results', async () => {
    vi.spyOn(api, 'search').mockResolvedValue({ note: '', query: '', total: 1, items: [{
      ...resp.items[0].family, base: name('Milk A'), brand: '', subcategory: name('Dairy'), variants: [variants('p1', '1 l')],
      offers_count: 5, min_price: 6100, max_price: 7000, savings_pct: 5, cheapest_store: 'MahallaMarket', has_real_deal: false,
    }] as never })
    view('/compare?ids=p1,p2')
    await screen.findByRole('table')
    expect(await screen.findByRole('button', { name: /Milk A, 1 l/ })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getAllByRole('button', { name: /Remove/ })[0])
    expect(api.getCompare).toHaveBeenLastCalledWith(['p2'])
  })
})
