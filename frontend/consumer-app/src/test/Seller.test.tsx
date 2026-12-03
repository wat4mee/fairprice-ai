import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Seller from '../pages/Seller'
import SellerChat from '../components/SellerChat'
import SellerCommission from '../components/SellerCommission'
import { LangProvider } from '../i18n'
import { sellerApi } from '../seller-api'
import { SellerApiError } from '../../../shared/seller'
import { commitFixture, messageFixture, offersFixture, storeFixture, uploadFixture } from '../../../shared/seller.test-fixtures'

beforeEach(() => {
  localStorage.setItem('lang', 'en')
  vi.spyOn(sellerApi, 'stores').mockResolvedValue([])
  vi.spyOn(sellerApi, 'offers').mockResolvedValue(offersFixture)
  vi.spyOn(sellerApi, 'chat').mockResolvedValue({ store_id: 's16', messages: [] })
  vi.spyOn(sellerApi, 'upload').mockResolvedValue(uploadFixture)
  vi.spyOn(sellerApi, 'commit').mockResolvedValue(commitFixture)
  vi.spyOn(sellerApi, 'send').mockResolvedValue(messageFixture)
  vi.spyOn(sellerApi, 'commission').mockResolvedValue({ request_id: 'r_1', status: 'PENDING', effective_at: '2026-12-05T04:00:00Z', notice_id: 'n_1' })
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers() })
function view(node = <Seller />) { return render(<LangProvider><MemoryRouter basename="/app" initialEntries={['/app/seller']}>{node}</MemoryRouter></LangProvider>) }
function chooseFile(file = new File(['nom,narx\nSut,6100'], 'prices.csv', { type: 'text/csv' })) {
  fireEvent.change(screen.getByLabelText('Store name'), { target: { value: 'Test Store' } })
  fireEvent.change(screen.getByLabelText('Price list file'), { target: { files: [file] } })
  fireEvent.click(screen.getByRole('button', { name: 'Analyze file' }))
}

describe('seller portal', () => {
  it('reviews mixed rows before committing, then enables storefront, commission and chat', async () => {
    view(); chooseFile()
    await screen.findByRole('heading', { name: 'Review before publishing' })
    expect(sellerApi.commit).not.toHaveBeenCalled()
    const table = screen.getByRole('table', { name: 'Uploaded offer analysis' })
    for (const label of ['Matched', 'New', 'Invalid', 'High', 'Narx musbat bo‘lsin']) expect(within(table).getByText(label)).toBeVisible()
    expect(screen.getByText('Synthetic price review.')).toBeVisible(); expect(screen.getByText('Check the invalid row.')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Add to database' }))
    await screen.findByRole('heading', { name: 'Your store is on the storefront!' })
    expect(sellerApi.commit).toHaveBeenCalledWith('u_test', expect.any(AbortSignal))
    expect(screen.getByRole('link', { name: 'View storefront' })).toHaveAttribute('href', '/app')
    fireEvent.change(screen.getByLabelText('New commission (%)'), { target: { value: '13.5' } })
    fireEvent.change(screen.getByLabelText('Reason for the increase'), { target: { value: 'Transport costs increased' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }))
    await screen.findByText('Request sent to the inspector')
    expect(sellerApi.commission).toHaveBeenCalledWith('s16', 13.5, 'Transport costs increased', expect.any(AbortSignal))
    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Please check my list.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await screen.findByText('Message sent')
    expect(sellerApi.send).toHaveBeenCalledWith('s16', 'seller', 'Please check my list.', expect.any(AbortSignal))
    expect(within(screen.getByRole('log')).getByText('Please check my list.')).toBeVisible()
  })
  it.each(['wrong.pdf', 'large.csv'])('rejects invalid files before sending: %s', async filename => {
    view(); const file = new File(['bad'], filename)
    if (filename === 'large.csv') Object.defineProperty(file, 'size', { value: 2 * 1024 * 1024 + 1 })
    chooseFile(file); expect(await screen.findByRole('alert')).toBeVisible(); expect(sellerApi.upload).not.toHaveBeenCalled()
  })
  it('validates the store name and keeps the template accessible without uploading', async () => {
    view(); fireEvent.click(screen.getByRole('button', { name: 'Analyze file' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('2–40')
    expect(screen.getByLabelText('Store name')).toHaveFocus()
    expect(screen.getByRole('link', { name: 'Download template' }).getAttribute('href')).toMatch(/\/seller\/template\.csv$/)
    expect(sellerApi.upload).not.toHaveBeenCalled()
  })
  it('displays an unspecified commission without inventing a rate', async () => {
    vi.mocked(sellerApi.upload).mockResolvedValue({ ...uploadFixture, commission_pct: null })
    view(); chooseFile(); await screen.findByRole('heading', { name: 'Review before publishing' })
    expect(screen.getByText('Current commission').parentElement).toHaveTextContent('—')
    expect(screen.queryByText('null%')).not.toBeInTheDocument()
  })
  it('does not commit when every row is invalid', async () => {
    vi.mocked(sellerApi.upload).mockResolvedValue({ ...uploadFixture, rows: [uploadFixture.rows[2]], rows_total: 1, rows_ok: 0, rows_failed: 1 })
    view(); chooseFile(); await screen.findByRole('heading', { name: 'Review before publishing' })
    expect(screen.getByRole('button', { name: 'Add to database' })).toBeDisabled()
    expect(screen.getByText(/No rows are ready/)).toBeVisible(); expect(sellerApi.commit).not.toHaveBeenCalled()
  })
  it('prevents repeated commits and offers recovery after already_committed', async () => {
    let reject!: (e: unknown) => void
    vi.mocked(sellerApi.commit).mockImplementation(() => new Promise((_resolve, fail) => { reject = fail }))
    view(); chooseFile(); await screen.findByRole('heading', { name: 'Review before publishing' })
    const button = screen.getByRole('button', { name: 'Add to database' })
    fireEvent.click(button); fireEvent.click(button); expect(sellerApi.commit).toHaveBeenCalledTimes(1)
    await act(async () => reject(new SellerApiError(409, 'already_committed')))
    expect(await screen.findByRole('alert')).toHaveTextContent('already added')
    expect(screen.getByRole('button', { name: 'Add to database' })).toBeDisabled()
  })
  it('shows an honest retry state when the backend is unavailable', async () => {
    vi.mocked(sellerApi.stores).mockRejectedValue(new SellerApiError(404))
    view(); expect(await screen.findByText(/portal is not available yet/)).toBeVisible()
    vi.mocked(sellerApi.stores).mockResolvedValue([storeFixture]); fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByRole('option', { name: 'Test Store' })
    fireEvent.change(screen.getByLabelText('Choose a store'), { target: { value: 's16' } })
    await screen.findByRole('heading', { name: 'Chat with the inspector' })
  })
  it.each([['uz', 'Narxlar fayli'], ['ru', 'Файл с ценами'], ['en', 'Price list file']])('provides the upload form in %s', async (lang, label) => {
    localStorage.setItem('lang', lang); view(); expect(screen.getByLabelText(label)).toBeVisible()
    await waitFor(() => expect(sellerApi.stores).toHaveBeenCalled())
  })
})

describe('seller management', () => {
  it('rejects non-increases, excessive rates and empty reasons without calling the backend', async () => {
    view(<SellerCommission store={storeFixture} />)
    for (const rate of ['11', '41', '13']) {
      fireEvent.change(screen.getByLabelText('New commission (%)'), { target: { value: rate } })
      fireEvent.click(screen.getByRole('button', { name: 'Send request' }))
      expect(screen.getByRole('alert')).toBeVisible()
    }
    expect(sellerApi.commission).not.toHaveBeenCalled()
  })
  it('keeps a failed message draft and renders untrusted message text literally', async () => {
    vi.mocked(sellerApi.chat).mockResolvedValue({ store_id: 's16', messages: [{ ...messageFixture, text: '<script>alert(1)</script>' }] })
    vi.mocked(sellerApi.send).mockRejectedValue(new SellerApiError(503))
    view(<SellerChat storeId="s16" />)
    await screen.findByText('<script>alert(1)</script>'); expect(document.querySelector('script')).toBeNull()
    const textarea = screen.getByLabelText('Your message')
    fireEvent.change(textarea, { target: { value: 'Keep this draft' } }); fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await screen.findByRole('alert'); expect(textarea).toHaveValue('Keep this draft')
    expect(textarea).toHaveAttribute('maxlength', '500')
  })
  it('refreshes chat every five seconds and cancels polling on unmount', async () => {
    vi.useFakeTimers(); const rendered = view(<SellerChat storeId="s16" />)
    await act(async () => {}); expect(sellerApi.chat).toHaveBeenCalledTimes(1)
    await act(() => vi.advanceTimersByTimeAsync(4999)); expect(sellerApi.chat).toHaveBeenCalledTimes(1)
    vi.mocked(sellerApi.chat).mockResolvedValue({ store_id: 's16', messages: [messageFixture] })
    await act(() => vi.advanceTimersByTimeAsync(1)); expect(screen.getByText('Please check my list.')).toBeVisible()
    const signal = vi.mocked(sellerApi.chat).mock.calls[0][1]!
    rendered.unmount(); expect(signal.aborted).toBe(true)
    await act(() => vi.advanceTimersByTimeAsync(10000)); expect(sellerApi.chat).toHaveBeenCalledTimes(2)
  })
})
