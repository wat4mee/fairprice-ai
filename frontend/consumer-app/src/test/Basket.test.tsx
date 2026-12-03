import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Basket from '../pages/Basket'
import { LangProvider } from '../i18n'
import * as api from '../api'
import { addToBasket, clearBasket } from '../basketList'
import type { BasketPlan, BasketPlanResp, BasketStorePlan } from '../types'

const name = (x: string) => ({ uz: x, ru: x, en: x })
const store = (id: string, storeName: string, over: Partial<BasketStorePlan> = {}): BasketStorePlan => ({
  store: { id, name: storeName, type: 'supermarket', city: name('Tashkent'), rating: 4.5 },
  lines: [{ product_id: 'p1', name: name('Milk'), pack: name('1 l'), qty: 2, price: 10000, line_total: 20000, promo_verdict: 'none', flags: 0 }],
  goods_total: 20000, delivery_fee: 15000, free_delivery_from: 200000, free_delivery_gap: 180000,
  min_order: 0, min_order_ok: true, delivery_days: 2, grand_total: 35000, ...over,
})
const plan = (stores: BasketStorePlan[], grand: number, delivery: number): BasketPlan =>
  ({ stores, goods_total: grand - delivery, delivery_total: delivery, grand_total: grand, stores_count: stores.length })
const single = plan([store('s1', 'OneShop')], 35000, 15000)
const splitStore = store('s2', 'CheapShop', {
  delivery_fee: 0, free_delivery_gap: 0, min_order: 50000, min_order_ok: true,
  lines: [{ product_id: 'p1', name: name('Milk'), pack: name('1 l'), qty: 2, price: 8000, line_total: 16000, promo_verdict: 'fake', flags: 1 }],
})
const split = plan([splitStore, store('s3', 'OtherShop')], 30800, 15000)
const resp: BasketPlanResp = {
  source: 'demo', logistics_synthetic: true, items: [{ product_id: 'p1', qty: 1, name: name('Milk'), pack: name('1 l'), offers_count: 3 }],
  single, split, recommended: 'split', saving_vs_single: 4200, alternatives: [], unavailable: [], notes: [],
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('lang', 'en')
  clearBasket()
  vi.spyOn(api, 'getBasketPlan').mockResolvedValue(resp)
  vi.spyOn(api, 'getFamily').mockImplementation(async (id: string) => ({
    note: '', selected: id,
    family: { id, name: name('Milk'), base: name('Milk'), brand: '', category: { code: 'food', name: name('Food') }, subcategory: name('Dairy'), quality_score: 70, image: '/x.jpg' },
    variants: [{ id, pack: name('1 l'), unit: 'L', qty: 1, offers_count: 3, min_price: 8000, unit_price: null }],
  }))
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const view = () => render(<LangProvider><MemoryRouter><Basket /></MemoryRouter></LangProvider>)

describe('basket page', () => {
  it('shows the empty state without calling the API', () => {
    view()
    expect(screen.getByText('Your basket is empty. Add a product.')).toBeVisible()
    expect(api.getBasketPlan).not.toHaveBeenCalled()
  })

  it('shows recommendation, comparison, store blocks, doubtful discount and demo notes', async () => {
    addToBasket('p1')
    view()
    const rec = await screen.findByRole('region', { name: /Recommended: Split the order/ })
    expect(rec).toHaveTextContent('CheapShop + OtherShop')
    expect(rec).toHaveTextContent('30 800')
    expect(rec).toHaveTextContent('You save 4 200')
    expect(screen.getByRole('region', { name: /^One store/ })).toHaveTextContent('35 000')
    const cheap = screen.getByRole('heading', { name: /CheapShop ·/ }).closest('article')!
    expect(cheap).toHaveTextContent('free')
    expect(cheap).toHaveTextContent('Suspicious discount')
    expect(cheap).toHaveTextContent('⚠')
    expect(within(cheap).getByRole('button', { name: 'Go to store' })).toBeDisabled()
    expect(screen.getByRole('heading', { name: /OtherShop ·/ }).closest('article')).toHaveTextContent('180 000 UZS more for free delivery')
    expect(screen.getByText(/Delivery and minimum order are demo data/)).toBeVisible()
    fireEvent.click(within(screen.getByRole('region', { name: /^One store/ })).getByRole('button', { name: 'Show contents' }))
    expect(screen.getByRole('heading', { name: /OneShop ·/ })).toBeVisible()
  })

  it('recalculates when quantity changes and empties on delete', async () => {
    addToBasket('p1')
    view()
    await screen.findByRole('region', { name: /^Recommended:/ })
    fireEvent.click(await screen.findByRole('button', { name: 'Milk, 1 l: one more' }))
    await waitFor(() => expect(api.getBasketPlan).toHaveBeenLastCalledWith([{ product_id: 'p1', qty: 2 }]))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Milk, 1 l from the basket' }))
    expect(screen.getByText('Your basket is empty. Add a product.')).toBeVisible()
  })

  it('warns about unavailable products and handles no possible plan', async () => {
    vi.spyOn(api, 'getBasketPlan').mockResolvedValue({ ...resp, single: null, split: null, recommended: null, saving_vs_single: 0, unavailable: ['p1'] })
    addToBasket('p1')
    view()
    expect(await screen.findByRole('alert')).toHaveTextContent('Not sold by any store')
    expect(screen.getByText(/No suitable option/)).toBeVisible()
  })

  it('shows an error with retry', async () => {
    const call = vi.spyOn(api, 'getBasketPlan').mockRejectedValueOnce(new api.ApiError(0, 'network')).mockResolvedValue(resp)
    addToBasket('p1')
    view()
    fireEvent.click(await screen.findByRole('button', { name: /retry|again/i }))
    expect(await screen.findByRole('region', { name: /^Recommended:/ })).toBeVisible()
    expect(call).toHaveBeenCalledTimes(2)
  })
})
