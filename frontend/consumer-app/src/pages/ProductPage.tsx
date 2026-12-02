import { Suspense, lazy, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getFamily, getHistory, getOffers } from '../api'
import { useI18n } from '../i18n'
import { State, Thumb, VerdictBadge, useAsync } from '../components/ui'
import type { Offer } from '../types'

// Графики грузим лениво — Recharts тяжёлый
const PriceChart = lazy(() => import('../components/PriceChart'))

function OfferCard({ o, sel, onSel }: { o: Offer; sel: boolean; onSel: () => void }) {
  const { t, tr, money, unit, flagText } = useI18n()
  return (
    <div className={`card offer v-${o.promo_verdict} ${sel ? 'sel' : ''}`} onClick={onSel} role="button" tabIndex={0}
         onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSel()} aria-pressed={sel}>
      <div className="row between">
        <b>{o.store.name}</b>
        <span className="muted">{tr(o.store.city)} · ★ {o.rating.toFixed(1)}</span>
      </div>
      <div className="price big">{money(o.price)} {o.old_price && <s>{money(o.old_price)}</s>}</div>
      {o.unit_price && <small>{money(o.unit_price.value)} / {unit(o.unit_price.unit)}</small>}
      <div className="row">
        {o.badges.map((b) => <span key={b} className="tag">{t(`badge.${b}` as const)}</span>)}
        {o.price_vs_median >= 1.25 && <span className="tag warn">{t('tag.pricey')}</span>}
        {o.shown_discount_pct != null && <span className="tag">{t('tag.discount', { pct: Math.round(o.shown_discount_pct) })}</span>}
      </div>
      <VerdictBadge v={o.promo_verdict} />
      {o.flags.map((f) => <p key={f.code} className="flag">{flagText(f)}</p>)}
    </div>
  )
}

export default function ProductPage() {
  const { t, tr, money, unit } = useI18n()
  const { id = '' } = useParams()
  const fam = useAsync(() => getFamily(id), [id])
  const [pick, setPick] = useState<string | null>(null)
  const [selOffer, setSelOffer] = useState<string | null>(null)
  useEffect(() => { setPick(null); setSelOffer(null) }, [id])
  const pid = pick ?? fam.data?.selected ?? ''
  useEffect(() => setSelOffer(null), [pid])
  const offers = useAsync(() => (pid ? getOffers(pid) : Promise.resolve(null)), [pid])
  const hist = useAsync(() => (pid ? getHistory(pid) : Promise.resolve(null)), [pid])

  if (fam.loading || fam.error) return <State loading={fam.loading} error={fam.error} />
  const { family, variants } = fam.data!
  const list = offers.data?.offers ?? []
  const best = list[0]
  const series = hist.data?.series.find((s) => s.offer_id === (selOffer ?? best?.offer_id))

  return (
    <>
      <Link to="/" className="muted">{t('product.back')}</Link>
      <div className="phead">
        <Thumb src={family.image} alt={tr(family.name)} className="lg" />
        <div>
          <h1>{tr(family.name)}</h1>
          <p className="muted">{tr(family.category.name)} · {tr(family.subcategory)} · {t('product.quality', { q: family.quality_score })}</p>
        </div>
      </div>

      {variants.length > 1 && (
        <>
          <h2>{t('product.pack')}</h2>
          <div className="chips" role="tablist">
            {variants.map((v) => (
              <button key={v.id} role="tab" aria-selected={v.id === pid} className={v.id === pid ? 'on' : ''} onClick={() => setPick(v.id)}>
                {tr(v.pack)} · {money(v.min_price)}
              </button>
            ))}
          </div>
        </>
      )}

      <State loading={offers.loading} error={offers.error} />
      {best && (
        <div className="best card">
          <small>{t('product.cheapest')}{variants.length > 1 && offers.data ? ` · ${tr(offers.data.product.pack)}` : ''}</small>
          <div className="price big">{money(best.price)}</div>
          {best.unit_price && <small>{money(best.unit_price.value)} / {unit(best.unit_price.unit)}</small>}
          <div><b>{best.store.name}</b>, {tr(best.store.city)}</div>
        </div>
      )}
      <Link to={`/compare?ids=${pid}`} className="tag">{t('product.compare')}</Link>
      <h2>{t('product.stores', { n: list.length })}</h2>
      <div className="grid">
        {list.map((o) => <OfferCard key={o.offer_id} o={o} sel={o.offer_id === (selOffer ?? best?.offer_id)} onSel={() => setSelOffer(o.offer_id)} />)}
      </div>
      <h2>{t('product.history')}</h2>
      <p className="muted">{t('product.history.hint')}</p>
      <State loading={hist.loading} error={hist.error} />
      {series && (
        <>
          <p><b>{series.store.name}</b></p>
          <Suspense fallback={<State loading error={null} />}><PriceChart s={series} /></Suspense>
        </>
      )}
    </>
  )
}
