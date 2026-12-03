import { FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, askAssistant } from '../api'
import { useI18n } from '../i18n'
import type { AssistantAnswer, AssistantContext, Lang } from '../types'
import Icon from './Icon'

type Message = { lang?: Lang; question: string; answer?: AssistantAnswer; error?: 'assistant.retry' | 'assistant.limit' | 'assistant.invalid' }

export default function Assistant({ context }: { context?: AssistantContext }) {
  const { t, money, lang, text } = useI18n()
  const panel = useRef<HTMLDialogElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [value, setValue] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  useEffect(() => { if (open) log.current?.scrollTo(0, log.current.scrollHeight) }, [open, messages, pending])
  const send = async (question: string) => {
    question = question.trim()
    if (!question || question.length > 500 || busy.current) return
    busy.current = true
    setPending(true); setValue('')
    setMessages(m => [...m, { question }])
    let completed: Message
    try {
      completed = { question, lang, answer: await askAssistant(question, lang, context) }
    } catch (e) {
      completed = { question, error: e instanceof ApiError && e.status === 429 ? 'assistant.limit' : e instanceof ApiError && e.status === 422 ? 'assistant.invalid' : 'assistant.retry' }
    } finally {
      busy.current = false
      setPending(false)
    }
    setMessages(m => [...m.slice(0, -1), completed])
  }
  const submit = (e: FormEvent) => { e.preventDefault(); void send(value) }
  const last = messages[messages.length - 1]?.answer
  return <>
    <button ref={launcher} className="assistant-fab" aria-label={t('assistant.title')} aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { panel.current?.showModal(); setOpen(true); input.current?.focus() }}>
      <span aria-hidden className="chat-icon" />
    </button>
    <dialog className="assistant-panel" ref={panel} aria-labelledby="assistant-title"
      onKeyDown={event => {
        if (event.key !== 'Tab') return
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]'))
        const first = controls[0], last = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }}
      onClose={() => { setOpen(false); launcher.current?.focus({ preventScroll: true }) }}>
      <header><div><h2 id="assistant-title">{t('assistant.title')}</h2><small>{t('ins.synthetic')}</small></div>
        <button className="close-btn" aria-label={t('assistant.close')} onClick={() => panel.current?.close()}>×</button></header>
      <div className="assistant-log" ref={log} role="log" aria-live="polite" aria-relevant="additions text">
        {messages.length === 0 && <div className="assistant-welcome"><span><Icon name="spark" size={29} /></span><h3>{t('assistant.welcome')}</h3><p>{t('assistant.intro')}</p></div>}
        {messages.map((m,i) => <div className="chat-turn" key={i}>
          <p className="chat-question">{m.question}</p>
          {m.error && <p role="alert">{t(m.error)}</p>}
          {m.answer && <>
            {m.answer.text && <p>{m.lang === 'uz' ? text(m.answer.text) : m.answer.text}</p>}
            {m.answer.rows.length > 0 && <div className="table-scroll" tabIndex={0}><table><thead><tr><th scope="col">{t('assistant.item')}</th><th scope="col">{t('assistant.fact')}</th></tr></thead><tbody>
              {m.answer.rows.map((r,n) => <tr key={n}><th scope="row">{m.lang === 'uz' ? text(r.name) : r.name}{r.pack && <small> · {m.lang === 'uz' ? text(r.pack) : r.pack}</small>}</th><td>
                {r.store && <b>{m.lang === 'uz' ? text(r.store) : r.store} </b>}{r.price != null && money(r.price)}{r.detail && <small>{m.lang === 'uz' ? text(r.detail) : r.detail}</small>}</td></tr>)}
            </tbody></table></div>}
            {m.answer.links.map(link => <Link key={link.href} to={link.href} onClick={() => panel.current?.close()}>{m.lang === 'uz' ? text(link.label) : link.label} →</Link>)}
          </>}
        </div>)}
        {pending && <p className="typing" role="status">{t('assistant.typing')} <span aria-hidden>•••</span></p>}
      </div>
      {last?.mode === 'simple' && <small className="mode-note">{t('assistant.simple')}</small>}
      {last?.mode === 'facts' && <small className="mode-note">{t('assistant.facts')}</small>}
      <div className="prompt-chips">{(['milk','discount','drivers','compare'] as const).map(k => <button key={k} disabled={pending}
        onClick={() => void send(t(`ask.${k}`))}>{t(`ask.${k}`)}</button>)}</div>
      <label className="field-label" htmlFor="assistant-query">{t('assistant.input')}</label>
      <form className="search" onSubmit={submit}>
        <input id="assistant-query" ref={input} value={value} maxLength={500} onChange={e => setValue(e.target.value)} />
        <button className="btn pri" disabled={pending || !value.trim()}>{t('assistant.send')}</button>
      </form>
    </dialog>
  </>
}
