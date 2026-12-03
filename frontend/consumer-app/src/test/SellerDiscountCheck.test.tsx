import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SellerDiscountCheck from '../components/SellerDiscountCheck'
import { LangProvider } from '../i18n'
import { LangSwitch } from '../components/ui'
import { sellerApi } from '../seller-api'
import { SellerApiError, type DiscountCheckResult } from '../../../shared/seller'
import { discountFixture, offersFixture } from '../../../shared/seller.test-fixtures'

beforeEach(() => {
  localStorage.setItem('lang', 'en')
  vi.spyOn(sellerApi, 'offers').mockResolvedValue(offersFixture)
  vi.spyOn(sellerApi, 'discountCheck').mockResolvedValue(discountFixture)
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })
function view(storeId = 's16') { return render(<LangProvider><LangSwitch /><SellerDiscountCheck storeId={storeId} /></LangProvider>) }
async function check(oldPrice = '8000', newPrice = '6000') {
  await screen.findByLabelText('Product for discount')
  fireEvent.change(screen.getByLabelText('Displayed old price'), { target: { value: oldPrice } })
  fireEvent.change(screen.getByLabelText('New price'), { target: { value: newPrice } })
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Check discount' })) })
}

describe('discount checks', () => {
  it('shows API verdict, minimum and percentages, then applies the recommendation without silently rechecking', async () => {
    view(); await check()
    const heading = await screen.findByRole('heading', { name: 'Discount would be misleading' })
    expect(heading).toHaveFocus()
    expect(sellerApi.discountCheck).toHaveBeenCalledWith({ store_id: 's16', product_id: 'p0003', old_price: 8000, new_price: 6000, lang: 'en' }, expect.any(AbortSignal))
    expect(screen.getByText('30-day minimum').parentElement).toHaveTextContent('6 100')
    expect(screen.getByText('Advertised discount').parentElement).toHaveTextContent('25%')
    expect(screen.getByText('Permitted discount').parentElement).toHaveTextContent('1.6%')
    expect(screen.getByText('Calculated')).toBeVisible(); expect(screen.getByText(discountFixture.text)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Apply the permitted old price' }))
    expect(screen.getByLabelText('Displayed old price')).toHaveValue(6100)
    expect(screen.getByLabelText('Displayed old price')).toHaveFocus()
    expect(screen.queryByRole('heading', { name: 'Discount would be misleading' })).not.toBeInTheDocument()
    expect(screen.getByText('Old price updated. Check the discount again.')).toBeVisible()
    expect(sellerApi.discountCheck).toHaveBeenCalledTimes(1)
  })
  it.each([
    ['ok', 'Discount meets the rule', 6100, 6000],
    ['no_discount', 'No discount', 6100, 6200],
  ] as const)('labels %s independently of color and preserves the API AI mode', async (verdict, label, old_price, new_price) => {
    vi.mocked(sellerApi.discountCheck).mockResolvedValue({ ...discountFixture, verdict, old_price, new_price, ai_mode: 'gemini' })
    view(); await check(String(old_price), String(new_price))
    const card = await screen.findByRole('article', { name: label })
    expect(within(card).getByRole('heading', { name: label })).toBeVisible()
    expect(card.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(within(card).getByText('Written by AI')).toBeVisible()
  })
  it.each([['0', '6000'], ['6100', '-1'], ['1.5', '1'], ['6100', ''], ['9007199254740992', '1']])('rejects invalid prices %s / %s', async (oldPrice, newPrice) => {
    view(); await check(oldPrice, newPrice)
    expect(screen.getByRole('alert')).toHaveTextContent('positive whole numbers')
    expect(sellerApi.discountCheck).not.toHaveBeenCalled()
  })
  it('clears obsolete results when the price or selected product changes', async () => {
    view(); await check(); await screen.findByRole('article')
    fireEvent.change(screen.getByLabelText('New price'), { target: { value: '5900' } })
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Check discount' })); await screen.findByRole('article')
    fireEvent.change(screen.getByLabelText('Product for discount'), { target: { value: 'p0004' } })
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Displayed old price')).toHaveValue(4500)
    expect(screen.getByLabelText('New price')).toHaveValue(null)
  })
  it('shows an empty state without inventing products or enabling a check', async () => {
    vi.mocked(sellerApi.offers).mockResolvedValue([]); view()
    expect(await screen.findByText(/This store has no offers/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Check discount' })).not.toBeInTheDocument()
  })
  it('recovers from unavailable offers and explains a missing offer without losing prices', async () => {
    vi.mocked(sellerApi.offers).mockRejectedValueOnce(new SellerApiError(503)); view()
    expect(await screen.findByRole('alert')).toHaveTextContent('not available yet')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    vi.mocked(sellerApi.discountCheck).mockRejectedValue(new SellerApiError(404, 'offer_not_found'))
    await check(); expect(await screen.findByRole('alert')).toHaveTextContent('Offer not found')
    expect(screen.getByLabelText('Displayed old price')).toHaveValue(8000)
    expect(screen.getByRole('button', { name: 'Refresh product list' })).toBeEnabled()
  })
  it('prevents duplicate requests and ignores stale results after a language change', async () => {
    let resolve!: (value: DiscountCheckResult) => void
    vi.mocked(sellerApi.discountCheck).mockImplementation(() => new Promise(done => { resolve = done }))
    view(); await check()
    expect(screen.getByLabelText('New price')).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Checking discount…' }))
    expect(sellerApi.discountCheck).toHaveBeenCalledTimes(1)
    const signal = vi.mocked(sellerApi.discountCheck).mock.calls[0][1]!
    fireEvent.click(document.querySelector('.language-picker summary')!)
    fireEvent.click(screen.getByRole('button', { name: 'RU · Русский' }))
    expect(signal.aborted).toBe(true)
    await act(async () => resolve(discountFixture))
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Проверить' })).toBeEnabled()
  })
  it.each([['uz', 'Chegirma tekshiruvi'], ['uz-new', 'Çegirma tekşiruvi'], ['ru', 'Проверка скидки'], ['en', 'Discount check']])('renders the panel in %s', async (lang, title) => {
    localStorage.setItem('lang', lang); view(); await screen.findByRole('combobox')
    expect(screen.getByRole('heading', { name: title })).toBeVisible()
  })
  it('aborts pending work when the store panel is removed', async () => {
    vi.mocked(sellerApi.discountCheck).mockImplementation(() => new Promise(() => {}))
    const rendered = view(); await check()
    const signal = vi.mocked(sellerApi.discountCheck).mock.calls[0][1]!
    rendered.unmount(); expect(signal.aborted).toBe(true)
  })
})
