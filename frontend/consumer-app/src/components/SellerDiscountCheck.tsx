import { useEffect, useRef, useState, type FormEvent } from 'react'
import { SellerApiError, type DiscountCheckResult, type SellerOffer } from '../../../shared/seller'
import { useI18n } from '../i18n'
import { sellerApi } from '../seller-api'
import type { Key } from '../locales/uz'
import Icon from './Icon'

function errorKey(error: unknown): Key {
  if (error instanceof SellerApiError) {
    if (error.code === 'store_not_found') return 'seller.discount.storeMissing'
    if (error.code === 'offer_not_found') return 'seller.discount.offerMissing'
    if (error.status === 422) return 'seller.discount.pricesError'
    if ([404, 405, 501, 502, 503].includes(error.status)) return 'seller.discount.unavailable'
  }
  return 'seller.discount.error'
}

export default function SellerDiscountCheck({ storeId }: { storeId: string }) {
  const { t, lang, money, text } = useI18n()
  const [offers, setOffers] = useState<SellerOffer[]>([])
  const [productId, setProductId] = useState(''), [oldPrice, setOldPrice] = useState(''), [newPrice, setNewPrice] = useState('')
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState<Key | null>(null), [error, setError] = useState<Key | null>(null)
  const [result, setResult] = useState<DiscountCheckResult | null>(null)
  const [applied, setApplied] = useState(false), [retry, setRetry] = useState(0)
  const request = useRef<AbortController | null>(null)
  const oldInput = useRef<HTMLInputElement>(null), resultHeading = useRef<HTMLHeadingElement>(null)
  const selected = offers.find(offer => offer.product_id === productId)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setLoadError(null); setOffers([]); setProductId(''); setResult(null); setError(null); setApplied(false)
    void sellerApi.offers(storeId, controller.signal).then(data => {
      if (controller.signal.aborted) return
      setOffers(data); setProductId(data[0]?.product_id ?? ''); setOldPrice(data[0] ? String(data[0].price) : ''); setNewPrice('')
    }).catch(e => { if (!controller.signal.aborted) setLoadError(errorKey(e)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [storeId, retry])
  // Ответ относится к выбранному магазину и языку; устаревший ответ не показываем.
  useEffect(() => {
    setResult(null); setError(null); setApplied(false); setBusy(false)
    return () => { request.current?.abort(); request.current = null }
  }, [storeId, lang])
  useEffect(() => { if (result) resultHeading.current?.focus() }, [result])

  function changed() { setResult(null); setError(null); setApplied(false) }
  function selectProduct(id: string) {
    changed(); setProductId(id); setOldPrice(String(offers.find(offer => offer.product_id === id)?.price ?? '')); setNewPrice('')
  }
  async function check(event: FormEvent) {
    event.preventDefault()
    if (request.current || !selected) return
    const oldValue = Number(oldPrice), newValue = Number(newPrice)
    if (!Number.isSafeInteger(oldValue) || !Number.isSafeInteger(newValue) || oldValue <= 0 || newValue <= 0) {
      setError('seller.discount.pricesError'); setResult(null); return
    }
    const controller = new AbortController(); request.current = controller
    setBusy(true); setResult(null); setError(null); setApplied(false)
    try {
      const data = await sellerApi.discountCheck({ store_id: storeId, product_id: selected.product_id, old_price: oldValue, new_price: newValue, lang }, controller.signal)
      if (!controller.signal.aborted) setResult(data)
    } catch (e) { if (!controller.signal.aborted) setError(errorKey(e)) }
    finally { if (request.current === controller) { request.current = null; setBusy(false) } }
  }
  function applyRecommendation() {
    if (!result) return
    setOldPrice(String(result.recommended_old_price)); setResult(null); setApplied(true); oldInput.current?.focus()
  }
  const pct = (value: number) => new Intl.NumberFormat({ uz: 'uz-UZ', ru: 'ru-RU', en: 'en-GB' }[lang], { maximumFractionDigits: 2 }).format(value) + '%'
  return <section className="seller-panel seller-discount" aria-labelledby="seller-discount-title">
    <div className="seller-panel-heading"><span className="seller-icon"><Icon name="shield" size={25} /></span><div>
      <h3 id="seller-discount-title">{t('seller.discount.title')}</h3><p>{t('seller.discount.note')}</p>
    </div></div>
    {loading ? <div className="seller-loading" role="status"><p>{t('seller.discount.loading')}</p><div className="skeleton shimmer" /><div className="skeleton shimmer" /></div> :
      loadError ? <div className="seller-alert" role="alert"><p>{t(loadError)}</p><button type="button" className="btn" onClick={() => setRetry(n => n + 1)}>{t('seller.retry')}</button></div> :
      !offers.length ? <p className="seller-muted" role="status">{t('seller.discount.empty')}</p> : <div className="seller-discount-grid">
        <form className="seller-form" onSubmit={check} noValidate aria-busy={busy}>
          <label htmlFor="seller-discount-product">{t('seller.discount.product')}</label>
          <select id="seller-discount-product" value={productId} onChange={e => selectProduct(e.target.value)} disabled={busy}>
            {offers.map(offer => <option key={offer.product_id} value={offer.product_id}>{text(offer.name)} · {text(offer.pack)}</option>)}
          </select>
          {selected && <small>{t('seller.discount.current', { price: money(selected.price) })}</small>}
          <label htmlFor="seller-discount-old">{t('seller.discount.old')}</label>
          <input id="seller-discount-old" ref={oldInput} type="number" min={1} step={1} inputMode="numeric" required value={oldPrice} disabled={busy}
            onChange={e => { changed(); setOldPrice(e.target.value) }} aria-describedby="seller-discount-hint" aria-invalid={error === 'seller.discount.pricesError'} />
          <label htmlFor="seller-discount-new">{t('seller.discount.new')}</label>
          <input id="seller-discount-new" type="number" min={1} step={1} inputMode="numeric" required value={newPrice} disabled={busy}
            onChange={e => { changed(); setNewPrice(e.target.value) }} aria-describedby="seller-discount-hint" aria-invalid={error === 'seller.discount.pricesError'} />
          <small id="seller-discount-hint">{t('seller.discount.priceHint')}</small>
          {error && <div className="seller-alert" role="alert"><p>{t(error)}</p>
            {error === 'seller.discount.offerMissing' && <button className="btn" type="button" onClick={() => setRetry(n => n + 1)}>{t('seller.discount.refresh')}</button>}</div>}
          <button className="btn pri" type="submit" disabled={busy || !selected}>{t(busy ? 'seller.discount.checking' : 'seller.discount.submit')}<Icon name="check" /></button>
          <p className="seller-discount-update" role="status">{applied ? t('seller.discount.applied') : ''}</p>
        </form>
        <div className="seller-discount-output" aria-live="polite" aria-atomic="true" aria-busy={busy}>
          {busy ? <div className="seller-loading"><p>{t('seller.discount.checking')}</p><div className="skeleton shimmer" /><div className="skeleton shimmer" /></div> : result ?
            <article className="seller-discount-result" data-verdict={result.verdict} aria-labelledby="seller-discount-verdict">
              <div className="seller-discount-verdict"><span><Icon name={result.verdict === 'ok' ? 'check' : result.verdict === 'fake' ? 'alert' : 'minus'} size={24} /></span>
                <h4 ref={resultHeading} id="seller-discount-verdict" tabIndex={-1}>{t(`seller.discount.${result.verdict}`)}</h4></div>
              <p className="seller-discount-product">{text(result.product.name)} · {text(result.product.pack)}</p>
              <dl className="seller-discount-stats">
                <div><dt>{t('seller.discount.minimum')}</dt><dd>{money(result.min_30d)}</dd></div>
                <div><dt>{t('seller.discount.shown')}</dt><dd>{pct(result.shown_discount_pct)}</dd></div>
                <div><dt>{t('seller.discount.legit')}</dt><dd>{pct(result.legit_discount_pct)}</dd></div>
              </dl>
              <div className="seller-discount-recommendation"><p>{t('seller.discount.recommended')}<strong>{money(result.recommended_old_price)}</strong></p>
                <button className="btn" type="button" onClick={applyRecommendation}>{t('seller.discount.apply')}<Icon name="arrow" /></button></div>
              <div className="seller-discount-explanation"><span className="badge b-info"><Icon name={result.ai_mode === 'gemini' ? 'spark' : 'chart'} size={16} />{t(`seller.discount.${result.ai_mode}`)}</span><p>{text(result.text)}</p></div>
            </article> : <div className="seller-discount-placeholder"><Icon name="shield" size={32} /><p>{t('seller.discount.prompt')}</p></div>}
        </div>
      </div>}
    <p className="seller-discount-note">{t('seller.discount.resultNote')}</p>
  </section>
}
