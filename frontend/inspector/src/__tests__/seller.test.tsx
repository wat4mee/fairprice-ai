import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoresTab } from '../components/SecondaryTabs'
import { sellerApi } from '../api/seller'
import type { InspectorBundle } from '../api/client'
import { TRANSLATIONS } from '../i18n/translations'
import { storeFixture, messageFixture, draftFixture } from '../../../shared/seller.test-fixtures'
import { SellerApiError, type SellerDraft } from '../../../shared/seller'

const bundle: InspectorBundle = {
  meta: { source: 'demo', now: '2026-12-03T04:00:00Z', history_days: 30, stores: [{ id: 's1', name: 'Original Store', factor: 1.02 }, { id: 's16', name: 'Test Store' }], marketplaces: [] },
  products: [], productDetails: {}, violations: [], notices: [],
  commissions: { source: 'demo', marketplaces: [], history: {}, notices: [] },
  index: { score: 100, offers: 0, clean_offers: 0, formula: 'demo' },
}
beforeEach(() => {
  vi.spyOn(sellerApi, 'stores').mockResolvedValue([storeFixture])
  vi.spyOn(sellerApi, 'chat').mockResolvedValue({ store_id: 's16', messages: [messageFixture] })
  vi.spyOn(sellerApi, 'send').mockResolvedValue({ ...messageFixture, id: 'm2', from: 'inspector', text: 'Reviewed, thank you.' })
  vi.spyOn(sellerApi, 'draft').mockResolvedValue(draftFixture)
})

describe('inspector AI drafts', () => {
  async function openChat() {
    const rendered = view()
    fireEvent.click(await screen.findByRole('button', { name: 'Open conversation: Test Store' }))
    await screen.findByText('Please check my list.')
    return rendered
  }
  it('fills an editable draft and sends only after the inspector explicitly submits it', async () => {
    await openChat()
    const button = screen.getByRole('button', { name: 'AI reply draft' })
    expect(button).toHaveAttribute('type', 'button')
    fireEvent.click(button)
    await screen.findByText('AI draft — edit before sending')
    const textarea = screen.getByLabelText('Your message')
    expect(textarea).toHaveValue(draftFixture.text); expect(textarea).toHaveFocus()
    expect(screen.getByText('Written by AI')).toBeVisible()
    expect(sellerApi.draft).toHaveBeenCalledWith('s16', 'en', expect.any(AbortSignal))
    expect(sellerApi.send).not.toHaveBeenCalled()
    fireEvent.change(textarea, { target: { value: 'My reviewed reply' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await screen.findByText('Message sent')
    expect(sellerApi.send).toHaveBeenCalledWith('s16', 'inspector', 'My reviewed reply', expect.any(AbortSignal))
    expect(screen.queryByText('AI draft — edit before sending')).not.toBeInTheDocument()
  })
  it('uses a simple draft with empty facts and restores previously typed text', async () => {
    vi.mocked(sellerApi.draft).mockResolvedValue({ ...draftFixture, mode: 'simple', facts: {} })
    await openChat()
    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Unsent original text' } })
    fireEvent.click(screen.getByRole('button', { name: 'AI reply draft' }))
    await screen.findByText('From a template')
    fireEvent.click(screen.getByRole('button', { name: 'Restore previous text' }))
    expect(screen.getByLabelText('Your message')).toHaveValue('Unsent original text')
    expect(sellerApi.send).not.toHaveBeenCalled()
  })
  it.each([
    [new SellerApiError(503), 'not available yet'],
    [new SellerApiError(404, 'store_not_found'), 'Store not found'],
    [new SellerApiError(0, 'network'), 'previous text is saved'],
  ])('explains draft failures and preserves the existing text', async (error, message) => {
    vi.mocked(sellerApi.draft).mockRejectedValue(error)
    await openChat()
    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Keep my reply' } })
    fireEvent.click(screen.getByRole('button', { name: 'AI reply draft' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(String(message))
    expect(screen.getByLabelText('Your message')).toHaveValue('Keep my reply')
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled()
    expect(sellerApi.send).not.toHaveBeenCalled()
  })
  it('does not silently truncate long drafts or send them above the chat limit', async () => {
    vi.mocked(sellerApi.draft).mockResolvedValue({ ...draftFixture, text: 'A'.repeat(501) })
    await openChat(); fireEvent.click(screen.getByRole('button', { name: 'AI reply draft' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('500')
    expect(screen.getByLabelText('Your message')).toHaveValue('A'.repeat(501))
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Short, edited reply' } })
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled()
    expect(sellerApi.send).not.toHaveBeenCalled()
  })
  it('prevents duplicate generations, protects edits while waiting, and aborts when closed', async () => {
    let finish!: (value: SellerDraft) => void
    vi.mocked(sellerApi.draft).mockImplementation(() => new Promise(resolve => { finish = resolve }))
    await openChat()
    const button = screen.getByRole('button', { name: 'AI reply draft' })
    fireEvent.click(button); fireEvent.click(button)
    expect(sellerApi.draft).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('Your message')).toBeDisabled()
    const signal = vi.mocked(sellerApi.draft).mock.calls[0][2]!
    fireEvent.click(screen.getByRole('button', { name: 'Close conversation' }))
    expect(signal.aborted).toBe(true)
    await act(async () => finish(draftFixture))
    expect(screen.queryByLabelText('Your message')).not.toBeInTheDocument()
    expect(sellerApi.send).not.toHaveBeenCalled()
  })
  it.each(['uz', 'ru', 'en'] as const)('requests a draft in the inspector’s %s language', async lang => {
    const t = TRANSLATIONS[lang]
    render(<StoresTab bundle={bundle} lang={lang} t={t} />)
    fireEvent.click(await screen.findByRole('button', { name: `${t.seller.openChat}: Test Store` }))
    fireEvent.click(screen.getByRole('button', { name: t.seller.draftAction }))
    await screen.findByText(t.seller.draftNotice)
    expect(sellerApi.draft).toHaveBeenCalledWith('s16', lang, expect.any(AbortSignal))
    expect(sellerApi.send).not.toHaveBeenCalled()
  })
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers() })
function view() { return render(<StoresTab bundle={bundle} lang="en" t={TRANSLATIONS.en} />) }

describe('inspector portal stores', () => {
  it('merges portal stores without duplicates and sends replies as inspector', async () => {
    view(); const open = await screen.findByRole('button', { name: 'Open conversation: Test Store' })
    const table = screen.getByRole('table')
    expect(within(table).getAllByText('Test Store')).toHaveLength(1)
    expect(within(table).getByText('Original Store')).toBeVisible()
    expect(within(table).getByText('11%')).toBeVisible()
    fireEvent.click(open)
    const log = await screen.findByRole('log')
    expect(await within(log).findByText('Please check my list.')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Test Store' })).toHaveFocus()
    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Reviewed, thank you.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await screen.findByText('Message sent')
    expect(sellerApi.send).toHaveBeenCalledWith('s16', 'inspector', 'Reviewed, thank you.', expect.any(AbortSignal))
    expect(within(log).getByText('Reviewed, thank you.')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Close conversation' }))
    expect(screen.queryByRole('log')).not.toBeInTheDocument(); expect(open).toHaveFocus()
  })
  it('keeps original stores visible if seller endpoints are not ready', async () => {
    vi.mocked(sellerApi.stores).mockRejectedValue(new Error('404'))
    view(); expect(await screen.findByText(/Could not refresh portal stores/)).toBeVisible()
    expect(screen.getByText('Original Store')).toBeVisible()
    expect(screen.queryByRole('button', { name: /Open conversation/ })).not.toBeInTheDocument()
  })
  it('discovers new portal stores and inspector replies every five seconds', async () => {
    vi.useFakeTimers(); const rendered = view(); await act(async () => {})
    fireEvent.click(screen.getByRole('button', { name: 'Open conversation: Test Store' })); await act(async () => {})
    vi.mocked(sellerApi.stores).mockResolvedValue([storeFixture, { ...storeFixture, store_id: 's17', store_name: 'New Store' }])
    vi.mocked(sellerApi.chat).mockResolvedValue({ store_id: 's16', messages: [messageFixture, { ...messageFixture, id: 'm3', text: 'New reply' }] })
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(screen.getByRole('button', { name: 'Open conversation: New Store' })).toBeVisible()
    expect(screen.getByText('New reply')).toBeVisible()
    const signal = vi.mocked(sellerApi.chat).mock.calls[0][1]!
    rendered.unmount(); expect(signal.aborted).toBe(true)
    const count = vi.mocked(sellerApi.chat).mock.calls.length
    await act(() => vi.advanceTimersByTimeAsync(10000)); expect(sellerApi.chat).toHaveBeenCalledTimes(count)
  })
  it('does not leak messages or late responses when changing stores', async () => {
    vi.mocked(sellerApi.stores).mockResolvedValue([storeFixture, { ...storeFixture, store_id: 's17', store_name: 'Second Store' }])
    let resolveFirst!: (value: { store_id: string; messages: typeof messageFixture[] }) => void
    vi.mocked(sellerApi.chat).mockImplementation(id => id === 's16' ? new Promise(resolve => { resolveFirst = resolve }) : Promise.resolve({ store_id: id, messages: [] }))
    view(); fireEvent.click(await screen.findByRole('button', { name: 'Open conversation: Test Store' }))
    fireEvent.click(screen.getByRole('button', { name: 'Open conversation: Second Store' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Second Store' })).toHaveFocus())
    await act(async () => resolveFirst({ store_id: 's16', messages: [messageFixture] }))
    expect(screen.queryByText('Please check my list.')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'For the second store' } })
    vi.mocked(sellerApi.send).mockRejectedValue(new Error('unavailable'))
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await screen.findByRole('alert'); expect(screen.getByLabelText('Your message')).toHaveValue('For the second store')
    expect(sellerApi.send).toHaveBeenCalledWith('s17', 'inspector', 'For the second store', expect.any(AbortSignal))
  })
})
