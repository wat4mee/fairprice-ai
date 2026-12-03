import { baseLang, displayUzbek } from '../../../shared/uzbek'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { mergeSellerMessages, pollSeller, SELLER_LIMITS, SellerApiError, sellerDate, type SellerAiMode, type SellerMessage, type SellerStore } from '../../../shared/seller'
import { sellerApi } from '../api/seller'
import type { Lang } from '../i18n/translations'
import type { SellerCopy } from '../i18n/seller'

export default function SellerStoreChat({ store, lang, t, onClose }: { store: SellerStore; lang: Lang; t: SellerCopy; onClose: () => void }) {
  const [messages, setMessages] = useState<SellerMessage[]>([])
  const [loading, setLoading] = useState(true), [pollError, setPollError] = useState(false)
  const [draft, setDraft] = useState(''), [busy, setBusy] = useState(false)
  const [sendError, setSendError] = useState(false), [sent, setSent] = useState(false), [retry, setRetry] = useState(0)
  const [aiBusy, setAiBusy] = useState(false), [aiMode, setAiMode] = useState<SellerAiMode | null>(null)
  const [aiError, setAiError] = useState<'draftError' | 'draftUnavailable' | 'draftStoreMissing' | null>(null)
  const [previousDraft, setPreviousDraft] = useState<{ text: string; mode: SellerAiMode | null } | null>(null)
  const aiRequest = useRef<AbortController | null>(null)
  const request = useRef<AbortController | null>(null)
  const heading = useRef<HTMLHeadingElement>(null), input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => { if (sent && !busy) input.current?.focus() }, [sent, busy])
  useEffect(() => { if (aiMode && !aiBusy) input.current?.focus() }, [aiMode, aiBusy])
  useEffect(() => {
    setAiBusy(false); setAiError(null)
    return () => { aiRequest.current?.abort(); aiRequest.current = null }
  }, [store.store_id, lang])
  useEffect(() => pollSeller(signal => sellerApi.chat(store.store_id, signal), data => {
    setMessages(current => mergeSellerMessages(current, data.messages)); setLoading(false); setPollError(false)
  }, () => { setLoading(false); setPollError(true) }), [store.store_id, retry])
  async function send(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (request.current || aiRequest.current || !text || text.length > SELLER_LIMITS.messageMax) return
    const controller = new AbortController(); request.current = controller; setBusy(true); setSendError(false); setSent(false)
    try {
      const message = await sellerApi.send(store.store_id, 'inspector', text, controller.signal)
      if (!controller.signal.aborted) {
        setMessages(current => mergeSellerMessages(current, [message])); setDraft(''); setSent(true)
        setAiMode(null); setAiError(null); setPreviousDraft(null)
      }
    } catch { if (!controller.signal.aborted) setSendError(true) }
    finally { if (!controller.signal.aborted) { setBusy(false); request.current = null } }
  }
  async function generateDraft() {
    if (aiRequest.current || request.current) return
    const controller = new AbortController(); aiRequest.current = controller
    setAiBusy(true); setAiError(null); setSent(false)
    try {
      const data = await sellerApi.draft(store.store_id, baseLang(lang), controller.signal)
      if (controller.signal.aborted) return
      if (!data.text.trim()) throw new Error('empty_draft')
      // Только заполняем редактор: отправка всегда остаётся отдельным действием инспектора.
      setPreviousDraft(draft ? { text: draft, mode: aiMode } : null)
      setDraft(displayUzbek(data.text, lang)); setAiMode(data.mode); setSendError(false)
    } catch (error) {
      if (!controller.signal.aborted) setAiError(error instanceof SellerApiError && error.code === 'store_not_found' ? 'draftStoreMissing' :
        error instanceof SellerApiError && [404, 405, 501, 502, 503].includes(error.status) ? 'draftUnavailable' : 'draftError')
    } finally { if (aiRequest.current === controller) { aiRequest.current = null; setAiBusy(false) } }
  }
  function restoreDraft() {
    if (!previousDraft) return
    setDraft(previousDraft.text); setAiMode(previousDraft.mode); setPreviousDraft(null); setAiError(null); input.current?.focus()
  }
  const tooLong = draft.trim().length > SELLER_LIMITS.messageMax
  return <section className="fp-seller-chat" aria-labelledby="fp-seller-chat-title">
    <div className="fp-seller-chat-heading"><div><p className="fp-section-tag">{t.chatTitle}</p>
      <h2 ref={heading} tabIndex={-1} id="fp-seller-chat-title">{store.store_name}</h2></div>
      <button className="fp-seller-button" onClick={onClose}>{t.close}</button></div>
    <p className="fp-seller-note">{t.demo}</p>
    <p className="fp-seller-note">{t.refresh.replace('{seconds}', String(SELLER_LIMITS.pollMs / 1000))}</p>
    {pollError && <div className="fp-seller-alert" role="status"><p>{t.refreshError}</p><button className="fp-seller-button" onClick={() => setRetry(n => n + 1)}>{t.retry}</button></div>}
    {loading && <div className="fp-seller-loading" role="status">{t.loading}<div /></div>}
    <div className="fp-seller-chat-log" role="log" aria-label={t.chatTitle} aria-live="polite" aria-relevant="additions" tabIndex={0}>
      {!loading && !messages.length && <p className="fp-seller-empty">{t.empty}</p>}
      {messages.map(message => <article key={message.id} className={`fp-seller-message ${message.from === 'inspector' ? 'fp-seller-message-own' : ''}`}>
        <div><strong>{t[message.from]}</strong><time dateTime={message.at}>{sellerDate(message.at, baseLang(lang))}</time></div><p>{message.text}</p>
      </article>)}
    </div>
    <form className="fp-seller-form" onSubmit={send}>
      <div className="fp-seller-editor-heading"><label htmlFor="fp-seller-message">{t.message}</label>
        <button className="fp-seller-button fp-seller-draft-button" type="button" onClick={() => void generateDraft()} disabled={busy || aiBusy}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" /></svg>
          {aiBusy ? t.draftLoading : t.draftAction}</button></div>
      <div className="fp-seller-draft-status" id="fp-seller-draft-status" role="status" aria-live="polite">
        {aiBusy ? <span>{t.draftLoading}</span> : aiMode && <><strong>{t.draftNotice}</strong><span>{aiMode === 'gemini' ? t.draftModeAi : t.draftModeSimple}</span></>}
      </div>
      <textarea id="fp-seller-message" ref={input} rows={3} value={draft} disabled={busy || aiBusy} maxLength={SELLER_LIMITS.messageMax}
        aria-invalid={tooLong} aria-describedby={`fp-seller-message-hint fp-seller-draft-status${tooLong ? ' fp-seller-draft-length' : ''}`}
        onChange={e => { setDraft(e.target.value); setSent(false) }} />
      <small id="fp-seller-message-hint">{t.hint.replace('{max}', String(SELLER_LIMITS.messageMax))} <span>{draft.length}/{SELLER_LIMITS.messageMax}</span></small>
      {tooLong && <p className="fp-seller-alert" id="fp-seller-draft-length" role="alert">{t.draftTooLong.replace('{max}', String(SELLER_LIMITS.messageMax))}</p>}
      {aiError && <p className="fp-seller-alert" role="alert">{t[aiError]}</p>}
      {previousDraft && <button className="fp-seller-button fp-seller-undo" type="button" onClick={restoreDraft} disabled={busy || aiBusy}>{t.draftUndo}</button>}
      {sendError && <p className="fp-seller-alert" role="alert">{t.sendError}</p>}
      <div className="fp-seller-actions"><button className="fp-seller-button fp-seller-button-primary" type="submit" disabled={busy || aiBusy || tooLong || !draft.trim()}>{busy ? t.sending : t.send}</button>
        <span role="status">{sent ? t.sent : ''}</span></div>
    </form>
  </section>
}
