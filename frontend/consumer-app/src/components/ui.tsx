import { Component, ReactNode, useCallback, useEffect, useState } from 'react'
import { imgUrl } from '../api'
import { LANGS, useI18n } from '../i18n'
import type { Verdict } from '../types'

// Загрузка данных с состояниями loading/error и ручным повтором (reload)
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let off = false
    setLoading(true); setError(null)
    fn().then((d) => !off && setData(d)).catch((e) => !off && setError(String(e.message || e))).finally(() => !off && setLoading(false))
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, error, loading, reload }
}

export function State({ loading, error, empty, onRetry }: { loading: boolean; error: string | null; empty?: boolean; onRetry?: () => void }) {
  const { t } = useI18n()
  if (loading) return <p className="state" role="status"><span className="spin" /> {t('state.loading')}</p>
  if (error) {
    const nf = error.includes('404')
    const net = error === 'network'
    return (
      <div className="state err" role="alert">
        <p>{nf ? t('state.notfound') : net ? t('state.network') : t('state.error', { e: error })}</p>
        {!nf && <button className="btn" onClick={onRetry ?? (() => location.reload())}>{t('state.retry')}</button>}
      </div>
    )
  }
  if (empty) return <div className="state"><p>{t('state.empty')}</p><p className="muted">{t('search.empty.hint')}</p></div>
  return null
}

const VERDICT_CLS: Record<Exclude<Verdict, 'none'>, string> = { real: 'b-ok', suspicious: 'b-warn', fake: 'b-bad' }
export function VerdictBadge({ v }: { v: Verdict }) {
  const { t } = useI18n()
  if (v === 'none') return null
  return <span className={`badge ${VERDICT_CLS[v]}`}><i className="dot" aria-hidden />{t(`verdict.${v}` as const)}</span>
}

// Фото товара; нет файла — сервер отдаёт заглушку, а если и она не загрузилась — нейтральный блок
export function Thumb({ src, alt = '', className = '' }: { src: string; alt?: string; className?: string }) {
  const [bad, setBad] = useState(false)
  // заглушка сервера (placeholder.svg) заменена спокойным нейтральным блоком: интерфейс остаётся чистым
  if (bad || src.endsWith('placeholder.svg')) return <div className={`thumb ph ${className}`} aria-hidden />
  return <img className={`thumb ${className}`} src={imgUrl(src)} alt={alt} loading="lazy" onError={() => setBad(true)} />
}

export function LangSwitch() {
  const { lang, setLang } = useI18n()
  return (
    <div className="seg" role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button key={l.code} className={lang === l.code ? 'on' : ''} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>
          {l.label}
        </button>
      ))}
    </div>
  )
}

function Fallback() {
  const { t } = useI18n()
  return (
    <div className="state err" role="alert">
      <p>{t('state.error', { e: '—' })}</p>
      <button className="btn" onClick={() => location.reload()}>{t('state.retry')}</button>
    </div>
  )
}

// Ловит ошибки отрисовки: вместо белого экрана — сообщение и кнопка «повторить»
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { console.error('UI error', error) }
  render() { return this.state.failed ? <Fallback /> : this.props.children }
}
