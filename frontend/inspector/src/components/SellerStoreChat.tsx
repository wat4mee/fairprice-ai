import { useEffect, useRef, useState, type FormEvent } from 'react'
import { mergeSellerMessages, pollSeller, SELLER_LIMITS, sellerDate, type SellerMessage, type SellerStore } from '../../../shared/seller'
import { sellerApi } from '../api/seller'
import type { Lang } from '../i18n/translations'
import type { SellerCopy } from '../i18n/seller'

export default function SellerStoreChat({ store, lang, t, onClose }: { store: SellerStore; lang: Lang; t: SellerCopy; onClose: () => void }) {
  const [messages, setMessages] = useState<SellerMessage[]>([])
  const [loading, setLoading] = useState(true), [pollError, setPollError] = useState(false)
  const [draft, setDraft] = useState(''), [busy, setBusy] = useState(false)
  const [sendError, setSendError] = useState(false), [sent, setSent] = useState(false), [retry, setRetry] = useState(0)
  const request = useRef<AbortController | null>(null)
  const heading = useRef<HTMLHeadingElement>(null), input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => { if (sent && !busy) input.current?.focus() }, [sent, busy])
  useEffect(() => pollSeller(signal => sellerApi.chat(store.store_id, signal), data => {
    setMessages(current => mergeSellerMessages(current, data.messages)); setLoading(false); setPollError(false)
  }, () => { setLoading(false); setPollError(true) }), [store.store_id, retry])
  async function send(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (request.current || !text || text.length > SELLER_LIMITS.messageMax) return
    const controller = new AbortController(); request.current = controller; setBusy(true); setSendError(false); setSent(false)
    try {
      const message = await sellerApi.send(store.store_id, 'inspector', text, controller.signal)
      if (!controller.signal.aborted) { setMessages(current => mergeSellerMessages(current, [message])); setDraft(''); setSent(true); input.current?.focus() }
    } catch { if (!controller.signal.aborted) setSendError(true) }
    finally { if (!controller.signal.aborted) { setBusy(false); request.current = null } }
  }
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
        <div><strong>{t[message.from]}</strong><time dateTime={message.at}>{sellerDate(message.at, lang)}</time></div><p>{message.text}</p>
      </article>)}
    </div>
    <form className="fp-seller-form" onSubmit={send}>
      <label htmlFor="fp-seller-message">{t.message}</label>
      <textarea id="fp-seller-message" ref={input} rows={3} value={draft} disabled={busy} maxLength={SELLER_LIMITS.messageMax}
        aria-describedby="fp-seller-message-hint" onChange={e => { setDraft(e.target.value); setSent(false) }} />
      <small id="fp-seller-message-hint">{t.hint.replace('{max}', String(SELLER_LIMITS.messageMax))} <span>{draft.length}/{SELLER_LIMITS.messageMax}</span></small>
      {sendError && <p className="fp-seller-alert" role="alert">{t.sendError}</p>}
      <div className="fp-seller-actions"><button className="fp-seller-button fp-seller-button-primary" type="submit" disabled={busy || !draft.trim()}>{busy ? t.sending : t.send}</button>
        <span role="status">{sent ? t.sent : ''}</span></div>
    </form>
  </section>
}
