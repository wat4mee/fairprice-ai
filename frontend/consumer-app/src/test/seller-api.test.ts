import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSellerApi, pollSeller, SellerApiError } from '../../../shared/seller'
import { uploadFixture } from '../../../shared/seller.test-fixtures'

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })
describe('seller API contract', () => {
  it('uses the exact offers, discount and draft contracts without sending a chat message', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }); vi.stubGlobal('fetch', fetcher)
    const api = createSellerApi('/api')
    await api.offers('s/16')
    await api.discountCheck({ store_id: 's16', product_id: 'p0003', old_price: 8000, new_price: 6000, lang: 'ru' })
    await api.draft('s/16', 'en')
    expect(fetcher.mock.calls[0][0]).toBe('/api/seller/stores/s%2F16/offers')
    expect(fetcher.mock.calls[0][1].method).toBeUndefined()
    expect(fetcher.mock.calls.slice(1).map(([url, init]) => [url, init.method, JSON.parse(init.body)])).toEqual([
      ['/api/seller/discount-check', 'POST', { store_id: 's16', product_id: 'p0003', old_price: 8000, new_price: 6000, lang: 'ru' }],
      ['/api/seller/chat/s%2F16/draft', 'POST', { lang: 'en' }],
    ])
  })
  it('uploads multipart fields without breaking the browser boundary', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => uploadFixture })
    vi.stubGlobal('fetch', fetcher)
    const file = new File(['nom,narx\nSut,6100'], 'prices.csv')
    expect(await createSellerApi('/api').upload(file, 'Store', 'ru')).toEqual(uploadFixture)
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/seller/upload'); expect(init.method).toBe('POST'); expect(init.headers).toBeUndefined()
    expect(init.body.get('file')).toBe(file); expect(init.body.get('store_name')).toBe('Store'); expect(init.body.get('lang')).toBe('ru')
  })
  it('sends only the documented JSON fields and encodes store IDs', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }); vi.stubGlobal('fetch', fetcher)
    const api = createSellerApi()
    await api.commit('u_1'); await api.commission('s16', 13.5, 'Transport costs'); await api.send('s/16', 'inspector', 'Checked')
    expect(fetcher.mock.calls.map(([url, init]) => [url, JSON.parse(init.body)])).toEqual([
      ['/seller/commit', { upload_id: 'u_1' }], ['/seller/commission-request', { store_id: 's16', new_pct: 13.5, reason: 'Transport costs' }],
      ['/seller/chat/s%2F16', { from: 'inspector', text: 'Checked' }],
    ])
  })
  it.each([
    [400, { detail: { code: 'missing_columns', columns: ['narx'] } }, 'missing_columns'],
    [409, { detail: 'already_committed' }, 'already_committed'],
    [422, { detail: [{ loc: ['body', 'store_name'] }] }, 'store_name'],
  ])('preserves actionable errors (%s)', async (status, body, code) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status, json: async () => body }))
    await expect(createSellerApi().commit('u_1')).rejects.toMatchObject({ status, code })
  })
  it('does not retry a mutation when the network fails', async () => {
    const fetcher = vi.fn().mockRejectedValue(new TypeError('Failed to fetch')); vi.stubGlobal('fetch', fetcher)
    await expect(createSellerApi().commit('u_1')).rejects.toBeInstanceOf(SellerApiError)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('polls at 5 seconds without overlap and aborts on cleanup', async () => {
    vi.useFakeTimers()
    let finish!: (data: string) => void
    const load = vi.fn((_signal: AbortSignal) => new Promise<string>(resolve => { finish = resolve }))
    const data = vi.fn(), error = vi.fn(), stop = pollSeller(load, data, error)
    expect(load).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10000); expect(load).toHaveBeenCalledTimes(1)
    finish('first'); await Promise.resolve(); expect(data).toHaveBeenCalledWith('first')
    await vi.advanceTimersByTimeAsync(5000); expect(load).toHaveBeenCalledTimes(2)
    stop(); expect(load.mock.calls[0][0].aborted).toBe(true)
    finish('stale'); await Promise.resolve(); await vi.advanceTimersByTimeAsync(10000)
    expect(data).toHaveBeenCalledTimes(1); expect(load).toHaveBeenCalledTimes(2); expect(error).not.toHaveBeenCalled()
  })
})
