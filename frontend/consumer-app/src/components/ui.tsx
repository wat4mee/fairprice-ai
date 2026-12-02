import { useEffect, useState } from 'react'
import { imgUrl } from '../api'
import { LANGS, useI18n } from '../i18n'
import type { Verdict } from '../types'

// Загрузка данных с состояниями loading/error
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let off = false
    setLoading(true); setError(null)
    fn().then((d) => !off && setData(d)).catch((e) => !off && setError(String(e.message || e))).finally(() => !off && setLoading(false))
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return { data, error, loading }
}

export function State({ loading, error, empty }: { loading: boolean; error: string | null; empty?: boolean }) {
  const { t } = useI18n()
  if (loading) return <p className="state" role="status"><span className="spin" /> {t('state.loading')}</p>
  if (error) {
    const nf = error.includes('404')
    return (
      <div className="state err" role="alert">
        <p>{nf ? t('state.notfound') : t('state.error', { e: error })}</p>
        {!nf && <button className="retry" onClick={() => location.reload()}>{t('state.retry')}</button>}
      </div>
    )
  }
  if (empty) return <p className="state">{t('state.empty')}</p>
  return null
}

const VERDICT: Record<Exclude<Verdict, 'none'>, { cls: string; icon: string }> = {
  real: { cls: 'real', icon: '✓' },
  suspicious: { cls: 'susp', icon: '!' },
  fake: { cls: 'fake', icon: '✕' },
}
export function VerdictBadge({ v }: { v: Verdict }) {
  const { t } = useI18n()
  if (v === 'none') return null
  const x = VERDICT[v]
  return <span className={`vb ${x.cls}`}><i aria-hidden>{x.icon}</i>{t(`verdict.${v}` as const)}</span>
}

// Фото товара; нет файла — сервер отдаёт заглушку, а если и она не загрузилась — прячем
export function Thumb({ src, alt = '', className = '' }: { src: string; alt?: string; className?: string }) {
  const [bad, setBad] = useState(false)
  if (bad) return <div className={`thumb ph ${className}`} aria-hidden>🛒</div>
  return <img className={`thumb ${className}`} src={imgUrl(src)} alt={alt} loading="lazy" onError={() => setBad(true)} />
}

export function LangSwitch() {
  const { lang, setLang } = useI18n()
  return (
    <div className="lang" role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button key={l.code} className={lang === l.code ? 'on' : ''} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>
          {l.label}
        </button>
      ))}
    </div>
  )
}
