import { FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { pollSeller, SELLER_LIMITS, SellerApiError, type SellerCommit, type SellerStore, type SellerUpload } from '../../../shared/seller'
import { useI18n } from '../i18n'
import { sellerApi, sellerErrorKey, sellerLimits } from '../seller-api'
import type { Key } from '../locales/uz'
import SellerChat from '../components/SellerChat'
import SellerCommission from '../components/SellerCommission'
import SellerDiscountCheck from '../components/SellerDiscountCheck'
import Icon from '../components/Icon'

const PAGE_SIZE = 25
const steps = ['seller.step.upload', 'seller.step.review', 'seller.step.commit', 'seller.step.manage'] as const

export default function Seller() {
  const { t, lang, money, text } = useI18n()
  const [name, setName] = useState(''), [file, setFile] = useState<File | null>(null)
  const [upload, setUpload] = useState<SellerUpload | null>(null)
  const [committed, setCommitted] = useState<SellerCommit | null>(null)
  const [busy, setBusy] = useState<'upload' | 'commit' | null>(null)
  const [error, setError] = useState<Key | null>(null), [alreadyCommitted, setAlreadyCommitted] = useState(false)
  const [stores, setStores] = useState<SellerStore[]>([]), [storesError, setStoresError] = useState<Key | null>(null)
  const [storesLoading, setStoresLoading] = useState(true), [refresh, setRefresh] = useState(0)
  const [selectedId, setSelectedId] = useState(''), [page, setPage] = useState(0), [formKey, setFormKey] = useState(0)
  const request = useRef<AbortController | null>(null)
  const reviewHeading = useRef<HTMLHeadingElement>(null), successHeading = useRef<HTMLHeadingElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const active = stores.find(store => store.store_id === selectedId) ?? (committed?.store_id === selectedId ? {
    ...committed, offers: committed.offers_added,
  } : null)
  const step = committed || active ? 3 : busy === 'commit' ? 2 : upload ? 1 : 0

  useEffect(() => pollSeller(signal => sellerApi.stores(signal), data => {
    setStores(data); setStoresLoading(false); setStoresError(null)
  }, e => { setStoresError(sellerErrorKey(e)); setStoresLoading(false) }), [refresh])
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => { if (upload) reviewHeading.current?.focus() }, [upload])
  useEffect(() => { if (committed) successHeading.current?.focus() }, [committed])

  async function analyze(event: FormEvent) {
    event.preventDefault()
    if (request.current) return
    const storeName = name.trim()
    if (storeName.length < SELLER_LIMITS.nameMin || storeName.length > SELLER_LIMITS.nameMax) {
      setError('seller.error.name'); nameInput.current?.focus(); return
    }
    if (!file || !/\.(csv|xlsx)$/i.test(file.name)) { setError('seller.error.file'); return }
    if (file.size > SELLER_LIMITS.fileBytes) { setError('seller.error.large'); return }
    const controller = new AbortController(); request.current = controller
    setBusy('upload'); setError(null); setAlreadyCommitted(false)
    try {
      const data = await sellerApi.upload(file, storeName, lang, controller.signal)
      if (!controller.signal.aborted) { setUpload(data); setPage(0); setSelectedId('') }
    } catch (e) { if (!controller.signal.aborted) setError(sellerErrorKey(e)) }
    finally { if (!controller.signal.aborted) { setBusy(null); request.current = null } }
  }
  async function commit() {
    if (!upload || request.current || !upload.rows_ok || alreadyCommitted) return
    const controller = new AbortController(); request.current = controller; setBusy('commit'); setError(null)
    try {
      const result = await sellerApi.commit(upload.upload_id, controller.signal)
      if (!controller.signal.aborted) { setCommitted(result); setSelectedId(result.store_id); setRefresh(n => n + 1) }
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(sellerErrorKey(e))
        if (e instanceof SellerApiError && (e.code === 'already_committed' || e.status === 409)) {
          setAlreadyCommitted(true); setError('seller.error.committed'); setRefresh(n => n + 1)
        }
      }
    } finally { if (!controller.signal.aborted) { request.current = null; setBusy(null) } }
  }
  function restart() {
    setUpload(null); setCommitted(null); setSelectedId(''); setFile(null); setName(''); setError(null); setAlreadyCommitted(false)
    setFormKey(n => n + 1)
    requestAnimationFrame(() => nameInput.current?.focus())
  }
  const pageRows = upload?.rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) ?? []
  return <div className="seller-page">
    <section className="seller-hero" aria-labelledby="seller-title">
      <div><p className="seller-kicker">{t('seller.eyebrow')}</p><h1 id="seller-title">{t('seller.title')}</h1>
        <p>{t('seller.subtitle')}</p><span className="badge b-info">{t('seller.demo')}</span></div>
      <div className="seller-hero-art" aria-hidden="true"><span><Icon name="store" size={58} /></span><i><Icon name="check" size={22} /></i></div>
    </section>
    <ol className="seller-steps" aria-label={t('seller.steps')}>{steps.map((key, index) => <li key={key}
      className={index <= step ? 'is-reached' : ''} aria-current={index === step ? 'step' : undefined}>
      <span aria-hidden="true">{index < step ? <Icon name="check" size={18} /> : index + 1}</span><strong>{t(key)}</strong></li>)}</ol>

    {!upload && !committed && <section className="seller-panel seller-upload" aria-labelledby="seller-upload-title">
      <div className="seller-upload-intro"><span className="seller-icon"><Icon name="upload" size={26} /></span>
        <h2 id="seller-upload-title">{t('seller.upload.title')}</h2><p>{t('seller.upload.note')}</p>
        <a className="btn" href={sellerApi.template} download>{t('seller.template')}<Icon name="arrow" /></a>
        <small>{t('seller.file.columns')}</small></div>
      <form key={formKey} className="seller-form" onSubmit={analyze} noValidate aria-busy={busy === 'upload'}>
        <label htmlFor="seller-name">{t('seller.name')}</label>
        <input ref={nameInput} id="seller-name" value={name} onChange={e => setName(e.target.value)} maxLength={SELLER_LIMITS.nameMax}
          autoComplete="organization" required disabled={!!busy} aria-describedby="seller-name-hint" aria-invalid={error === 'seller.error.name'} />
        <small id="seller-name-hint">{t('seller.name.hint', sellerLimits)}</small>
        <label htmlFor="seller-file">{t('seller.file')}</label>
        <div className="seller-file-box"><div className="seller-file-target"><span aria-hidden="true"><Icon name="upload" />{file?.name ?? t('seller.file.choose')}</span><input id="seller-file" type="file" accept=".csv,.xlsx" required disabled={!!busy}
          onChange={e => { setFile(e.target.files?.[0] ?? null); setError(null) }} aria-describedby="seller-file-hint"
          aria-invalid={error === 'seller.error.file' || error === 'seller.error.large'} /></div>
          <small id="seller-file-hint">{t('seller.file.hint', sellerLimits)}</small></div>
        {error && <p className="seller-alert" role="alert">{t(error, sellerLimits)}</p>}
        <button className="btn pri" disabled={!!busy} type="submit">{t(busy ? 'seller.analyzing' : 'seller.analyze')}{!busy && <Icon name="arrow" />}</button>
        {busy === 'upload' && <div className="seller-loading" role="status"><span className="sr-only">{t('seller.analyzing')}</span><div className="skeleton shimmer" /><div className="skeleton shimmer" /></div>}
      </form>
    </section>}

    {upload && !committed && <section className="seller-panel seller-review" aria-labelledby="seller-review-title" aria-busy={busy === 'commit'}>
      <div className="seller-section-top"><div><p className="seller-kicker">{upload.store_name}</p>
        <h2 ref={reviewHeading} tabIndex={-1} id="seller-review-title">{t('seller.review.title')}</h2></div>
        <button className="btn" type="button" onClick={restart} disabled={!!busy}>{t('seller.replace')}</button></div>
      <dl className="seller-stats">{([
        ['seller.rows.total', upload.rows_total], ['seller.rows.ok', upload.rows_ok],
        ['seller.rows.failed', upload.rows_failed], ['seller.commission.current', upload.commission_pct === null ? '—' : `${upload.commission_pct}%`],
      ] as const).map(([key, value]) => <div key={key}><dt>{t(key)}</dt><dd>{value}</dd></div>)}</dl>
      <div className="seller-analysis"><span className="badge b-info"><Icon name="spark" size={16} />{t(upload.ai.mode === 'gemini' ? 'seller.ai.gemini' : 'seller.ai.simple')}</span>
        <p>{text(upload.ai.text)}</p><small>{t('seller.ai.note')}</small>
        {upload.ai.warnings.length > 0 && <div className="seller-warnings"><strong>{t('seller.warnings')}</strong><ul>{upload.ai.warnings.map((warning, i) => <li key={i}>{text(warning)}</li>)}</ul></div>}
      </div>
      <p className="seller-table-hint" id="seller-table-hint">{t('seller.table.hint')}</p>
      <div className="seller-table-wrap" role="region" tabIndex={0} aria-label={t('seller.table.caption')} aria-describedby="seller-table-hint">
        <table className="seller-table"><caption className="sr-only">{t('seller.table.caption')}</caption><thead><tr>
          {(['line', 'product', 'qty', 'price', 'market', 'status'] as const).map(col => <th key={col} scope="col">{t(`seller.col.${col}`)}</th>)}
        </tr></thead><tbody>{pageRows.map((row, index) => <tr key={`${row.line}-${index}`}>
          <td>{row.line}</td><th scope="row"><strong>{text(row.name || '—')}</strong>
            {row.match && <small>{text(row.match.name)} · {text(row.match.pack)}<br />{t('seller.match', { pct: Math.round(row.match.confidence * 100) })}</small>}
            {row.error && <small className="seller-row-error">{text(row.error)}</small>}</th>
          <td>{row.qty ?? '—'}</td><td><strong>{row.price === null ? '—' : money(row.price)}</strong>
            {row.price_flag && <span className={`badge ${row.price_flag === 'ok' ? 'b-ok' : 'b-warn'}`}>{t(`seller.price.${row.price_flag}`)}</span>}</td>
          <td>{row.market ? <><span>{t('seller.market.median', { price: money(row.market.median) })}</span>
            <small>{t('seller.market.range', { min: money(row.market.min), max: money(row.market.max), stores: row.market.stores })}</small></> : <small>{t('seller.no.market')}</small>}</td>
          <td><span className={`badge ${row.status === 'matched' ? 'b-ok' : row.status === 'invalid' ? 'b-bad' : 'b-info'}`}>{t(`seller.${row.status}`)}</span></td>
        </tr>)}</tbody></table>
      </div>
      {upload.rows.length > PAGE_SIZE && <div className="seller-pagination"><span role="status">{t('seller.page', { from: page * PAGE_SIZE + 1, to: Math.min((page + 1) * PAGE_SIZE, upload.rows.length), total: upload.rows.length })}</span>
        <div><button className="btn" disabled={!page} onClick={() => setPage(p => p - 1)}>{t('seller.prev')}</button>
          <button className="btn" disabled={(page + 1) * PAGE_SIZE >= upload.rows.length} onClick={() => setPage(p => p + 1)}>{t('seller.next')}</button></div></div>}
      <div className="seller-commit"><div><h3>{t('seller.step.commit')}</h3>
        <p>{t(upload.rows_ok ? 'seller.commit.note' : 'seller.commit.empty', { count: upload.rows_ok })}</p></div>
        <button className="btn pri" onClick={() => void commit()} disabled={!!busy || !upload.rows_ok || alreadyCommitted}>
          {t(busy === 'commit' ? 'seller.committing' : 'seller.step.commit')}<Icon name="check" /></button></div>
      {error && <p className="seller-alert" role="alert">{t(error, sellerLimits)}</p>}
    </section>}

    {committed && <section className="seller-panel seller-success" aria-labelledby="seller-success-title">
      <span className="seller-icon"><Icon name="check" size={30} /></span><div><h2 id="seller-success-title" ref={successHeading} tabIndex={-1}>{t('seller.success')}</h2>
        <p role="status">{t('seller.success.note', { offers: committed.offers_added, products: committed.products_added })}</p>
        <div className="seller-actions"><Link className="btn pri" to="/">{t('seller.storefront')}<Icon name="arrow" /></Link>
          <button className="btn" onClick={restart}>{t('seller.another')}</button></div></div></section>}

    <section className="seller-existing" aria-labelledby="seller-existing-title">
      <div><h2 id="seller-existing-title">{t('seller.existing')}</h2><p>{t('seller.temporary')}</p></div>
      <div className="seller-store-select"><label htmlFor="seller-store">{t('seller.select')}</label>
        <select id="seller-store" value={selectedId} onChange={e => setSelectedId(e.target.value)} disabled={!!busy || storesLoading}>
          <option value="">{t('seller.select.placeholder')}</option>
          {committed && !stores.some(store => store.store_id === committed.store_id) && <option value={committed.store_id}>{committed.store_name}</option>}
          {stores.map(store => <option key={store.store_id} value={store.store_id}>{store.store_name}</option>)}
        </select>
        {!storesLoading && !storesError && !stores.length && !committed && <small>{t('seller.stores.empty')}</small>}
        {storesError && <div className="seller-alert" role="status"><p>{t(storesError, sellerLimits)}</p><button className="btn" onClick={() => setRefresh(n => n + 1)}>{t('seller.retry')}</button></div>}
      </div>
    </section>
    {active && <section className="seller-management" aria-labelledby="seller-manage-title">
      <div className="seller-section-top"><div><p className="seller-kicker">{active.store_name} · {t('seller.offers', { count: active.offers })}</p><h2 id="seller-manage-title">{t('seller.manage')}</h2></div></div>
      <SellerDiscountCheck key={`discount-${active.store_id}`} storeId={active.store_id} />
      <div className="seller-manage-grid"><SellerCommission key={`commission-${active.store_id}`} store={active} /><SellerChat key={`chat-${active.store_id}`} storeId={active.store_id} /></div>
    </section>}
  </div>
}
