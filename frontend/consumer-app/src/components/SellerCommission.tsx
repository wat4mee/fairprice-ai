import { FormEvent, useEffect, useRef, useState } from 'react'
import { SELLER_LIMITS, sellerDate, type ActiveSeller, type CommissionRequest } from '../../../shared/seller'
import { useI18n } from '../i18n'
import { sellerApi, sellerErrorKey, sellerLimits } from '../seller-api'
import type { Key } from '../locales/uz'

export default function SellerCommission({ store }: { store: ActiveSeller }) {
  const { t, lang } = useI18n()
  const [rate, setRate] = useState(''), [reason, setReason] = useState('')
  const [pending, setPending] = useState<CommissionRequest | null>(null)
  const [error, setError] = useState<Key | null>(null), [busy, setBusy] = useState(false)
  const request = useRef<AbortController | null>(null)
  const result = useRef<HTMLDivElement>(null)
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => { if (pending) result.current?.focus() }, [pending])
  const maxed = store.commission_pct >= SELLER_LIMITS.commissionMax
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (request.current || pending) return
    const pct = Number(rate), why = reason.trim()
    if (!rate.trim() || !Number.isFinite(pct) || pct <= store.commission_pct || pct > SELLER_LIMITS.commissionMax ||
      why.length < SELLER_LIMITS.reasonMin || why.length > SELLER_LIMITS.reasonMax) { setError('seller.commission.error'); return }
    const controller = new AbortController(); request.current = controller; setBusy(true); setError(null)
    try {
      const data = await sellerApi.commission(store.store_id, pct, why, controller.signal)
      if (!controller.signal.aborted) setPending(data)
    } catch (e) { if (!controller.signal.aborted) setError(sellerErrorKey(e)) }
    finally { if (!controller.signal.aborted) { request.current = null; setBusy(false) } }
  }
  return <section className="seller-panel" aria-labelledby="seller-commission-title">
    <p className="seller-kicker">{t('seller.commission.current')} <strong>{store.commission_pct}%</strong></p>
    <h3 id="seller-commission-title">{t('seller.commission.title')}</h3>
    <p className="seller-muted">{t('seller.commission.note')}</p>
    {pending ? <div className="seller-pending" ref={result} tabIndex={-1} role="status">
      <span className="badge b-info">{t('seller.commission.pending')}</span>
      <p>{t('seller.commission.date', { date: sellerDate(pending.effective_at, lang) })}</p>
      <small>{t('seller.commission.rule')}</small>
    </div> : maxed ? <p className="seller-alert">{t('seller.commission.max')}</p> : <form className="seller-form" onSubmit={submit} noValidate>
      <label htmlFor="seller-new-rate">{t('seller.commission.new')}</label>
      <input id="seller-new-rate" type="number" inputMode="decimal" step="any" min={store.commission_pct} max={SELLER_LIMITS.commissionMax}
        value={rate} onChange={e => setRate(e.target.value)} disabled={busy} required aria-describedby="seller-rate-hint" aria-invalid={error === 'seller.commission.error'} />
      <small id="seller-rate-hint">{t('seller.commission.hint', { current: store.commission_pct, max: SELLER_LIMITS.commissionMax })}</small>
      <label htmlFor="seller-reason">{t('seller.commission.reason')}</label>
      <textarea id="seller-reason" rows={4} value={reason} onChange={e => setReason(e.target.value)} disabled={busy} required
        minLength={SELLER_LIMITS.reasonMin} maxLength={SELLER_LIMITS.reasonMax} aria-describedby="seller-reason-hint" aria-invalid={error === 'seller.commission.error'} />
      <small id="seller-reason-hint">{t('seller.commission.reason.hint', { min: SELLER_LIMITS.reasonMin, max: SELLER_LIMITS.reasonMax })}</small>
      {error && <p className="seller-alert" role="alert">{t(error, error === 'seller.commission.error' ?
        { max: SELLER_LIMITS.commissionMax, min: SELLER_LIMITS.reasonMin, length: SELLER_LIMITS.reasonMax } : sellerLimits)}</p>}
      <button className="btn pri" disabled={busy} type="submit">{t(busy ? 'seller.sending' : 'seller.commission.send')}</button>
      <small>{t('seller.commission.rule')}</small>
    </form>}
  </section>
}
