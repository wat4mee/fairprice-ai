import { closeLanguageMenu, htmlLang, LANGUAGE_FLAG_SHAPES, languageMenuKey, type FlagCode } from '../../../shared/uzbek'
import '../../../shared/language-menu.css'
import { Component, KeyboardEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react'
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
    setLoading(true)
    setError(null)
    setData(null)
    fn().then((d) => !off && setData(d)).catch((e) => !off && setError(String(e.message || e))).finally(() => !off && setLoading(false))
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, error, loading, reload }
}

export function State({ loading, error, empty, emptyText, onRetry }: { loading: boolean; error: string | null; empty?: boolean; emptyText?: string; onRetry?: () => void }) {
  const { t } = useI18n()
  if (loading) return <div className="skeleton" role="status">
    <span className="sr-only">{t('state.loading')}</span>
    <i className="shimmer" aria-hidden /><i className="shimmer" aria-hidden /><i className="shimmer" aria-hidden />
  </div>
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
  if (empty) return <div className="state" role="status"><p>{emptyText ?? t('state.empty')}</p></div>
  return null
}

const VERDICT_CLS: Record<Exclude<Verdict, 'none'>, string> = { real: 'b-ok', suspicious: 'b-warn', fake: 'b-bad' }
export function VerdictBadge({ v }: { v: Verdict }) {
  const { t } = useI18n()
  if (v === 'none') return null
  return <span className={`badge ${VERDICT_CLS[v]}`}><i className="dot" aria-hidden />{t(`verdict.${v}` as const)}</span>
}

// Фото товара; нет файла — сервер отдаёт заглушку, а если и она не загрузилась — нейтральный блок
export function Thumb({ src, alt = '', className = '', priority = false }: { src: string; alt?: string; className?: string; priority?: boolean }) {
  const [failedSrc, setFailedSrc] = useState('')
  // заглушка сервера (placeholder.svg) заменена спокойным нейтральным блоком: интерфейс остаётся чистым
  if (failedSrc === src || src.endsWith('placeholder.svg')) return <div className={`thumb ph ${className}`} aria-hidden />
  return <img className={`thumb ${className}`} src={imgUrl(src)} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedSrc(src)} />
}

// Стандартная клавиатурная навигация по вкладкам с автоматической активацией.
export function moveTab(event: KeyboardEvent<HTMLButtonElement>) {
  const tabs = Array.from(event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
  const index = tabs.indexOf(event.currentTarget)
  const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length,
    Home: 0, End: tabs.length - 1 }[event.key]
  if (next == null) return
  event.preventDefault()
  tabs[next].focus()
  tabs[next].click()
}

function LanguageFlagIcon({ flag }: { flag: FlagCode }) {
  return (
    <span className="language-flag" data-flag={flag} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" focusable="false" aria-hidden="true">
        {LANGUAGE_FLAG_SHAPES[flag].map((shape, idx) =>
          shape.tag === 'circle' ? (
            <circle key={idx} cx={shape.cx} cy={shape.cy} r={shape.r} fill={shape.fill} />
          ) : (
            <path
              key={idx}
              d={shape.d}
              fill={shape.fill ?? 'none'}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
            />
          ),
        )}
      </svg>
    </span>
  )
}

export function LangSwitch() {
  const { locale, setLang, t } = useI18n()
  const menu = useRef<HTMLDetailsElement>(null)
  const active = LANGS.find(option => option.code === locale)!
  useEffect(() => {
    const close = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) closeLanguageMenu(menu.current, false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  return <details className="language-picker" ref={menu} onKeyDown={languageMenuKey}
    onBlur={event => { const to = event.relatedTarget as Node | null; if (to && !event.currentTarget.contains(to)) closeLanguageMenu(menu.current, false) }}>
    <summary aria-label={`${t('nav.language')}: ${active.label}`}><LanguageFlagIcon flag={active.flag} /><span>{active.label}</span>
      <svg className="language-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg></summary>
    <div className="language-options" role="group" aria-label={t('nav.language')}>{LANGS.map(option =>
      <button type="button" key={option.code} lang={htmlLang(option.code)} aria-label={`${option.label} · ${option.name}`}
        aria-pressed={locale === option.code} onClick={() => { setLang(option.code); closeLanguageMenu(menu.current) }}>
        {option.label}<span aria-hidden="true">{locale === option.code ? '✓' : ''}</span>
      </button>)}</div>
  </details>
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
