import { FormEvent, useEffect, useRef, useState } from 'react'
import { mergeSellerMessages, pollSeller, SELLER_LIMITS, sellerDate, type SellerMessage } from '../../../shared/seller'
import { useI18n } from '../i18n'
import { sellerApi } from '../seller-api'
import Icon from './Icon'

export default function SellerChat({ storeId }: { storeId: string }) {
  const { t, lang } = useI18n()
  const [messages, setMessages] = useState<SellerMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [pollError, setPollError] = useState(false)
  const [sendError, setSendError] = useState(false)
  const [sent, setSent] = useState(false)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [retry, setRetry] = useState(0)
  const request = useRef<AbortController | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => pollSeller(signal => sellerApi.chat(storeId, signal), data => {
    setMessages(current => mergeSellerMessages(current, data.messages)); setLoading(false); setPollError(false)
  }, () => { setLoading(false); setPollError(true) }), [storeId, retry])
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => { if (sent && !sending) input.current?.focus() }, [sent, sending])

  async function send(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || text.length > SELLER_LIMITS.messageMax || request.current) return
    const controller = new AbortController(); request.current = controller
    setSending(true); setSendError(false); setSent(false)
    try {
      const message = await sellerApi.send(storeId, 'seller', text, controller.signal)
      if (controller.signal.aborted) return
      setMessages(current => mergeSellerMessages(current, [message])); setDraft(''); setSent(true)
      input.current?.focus()
    } catch { if (!controller.signal.aborted) setSendError(true) }
    finally { if (!controller.signal.aborted) { setSending(false); request.current = null } }
  }
  return <section className="seller-panel seller-chat" aria-labelledby="seller-chat-title">
    <div className="seller-panel-heading"><span className="seller-icon"><Icon name="chat" /></span><div>
      <h3 id="seller-chat-title">{t('seller.chat.title')}</h3>
      <p>{t('seller.chat.note', { seconds: SELLER_LIMITS.pollMs / 1000 })}</p>
    </div></div>
    {pollError && <div className="seller-alert" role="status"><p>{t('seller.chat.refresh.error')}</p>
      <button className="btn" type="button" onClick={() => setRetry(n => n + 1)}>{t('seller.retry')}</button></div>}
    {loading && <div className="seller-chat-loading" role="status"><span>{t('seller.chat.loading')}</span><div className="skeleton shimmer" /></div>}
    <div className="seller-chat-log" role="log" aria-label={t('seller.chat.title')} aria-live="polite" aria-relevant="additions" tabIndex={0}>
      {!loading && !messages.length && <p className="seller-chat-empty">{t('seller.chat.empty')}</p>}
      {messages.map(message => <article key={message.id} className={`seller-message ${message.from === 'seller' ? 'seller-message-own' : ''}`}>
        <div className="seller-message-meta"><strong>{t(`seller.chat.${message.from}`)}</strong><time dateTime={message.at}>{sellerDate(message.at, lang)}</time></div>
        <p>{message.text}</p>
      </article>)}
    </div>
    <form onSubmit={send} className="seller-form">
      <label htmlFor="seller-message">{t('seller.chat.message')}</label>
      <textarea id="seller-message" ref={input} value={draft} rows={3} maxLength={SELLER_LIMITS.messageMax}
        aria-describedby="seller-message-hint" disabled={sending} onChange={e => { setDraft(e.target.value); setSent(false) }} />
      <small id="seller-message-hint">{t('seller.chat.hint', { max: SELLER_LIMITS.messageMax })} <span>{draft.length}/{SELLER_LIMITS.messageMax}</span></small>
      {sendError && <p className="seller-alert" role="alert">{t('seller.chat.error')}</p>}
      <div className="seller-actions"><button className="btn pri" type="submit" disabled={sending || !draft.trim()}>{t(sending ? 'seller.sending' : 'seller.chat.send')}<Icon name="arrow" /></button>
        <span role="status">{sent ? t('seller.chat.sent') : ''}</span></div>
    </form>
  </section>
}
