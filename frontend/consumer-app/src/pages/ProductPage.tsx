import { Suspense, lazy, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getHistory, getOffers } from '../api'
import { som } from '../format'
import { State, VerdictBadge, useAsync } from '../components/ui'
import type { Badge, Offer } from '../types'

const BADGE: Record<Badge, string> = { cheapest: '💰 Eng arzon', best_quality: '⭐ Eng sifatli', best_value: '👍 Narxiga yaxshi' }

function OfferCard({ o, sel, onSel }: { o: Offer; sel: boolean; onSel: () => void }) {
  const frozen = o.flags.some((f) => f.code === 'STOCK_FROZEN')
  const pricey = o.price_vs_median >= 1.25
  const inst = o.installment && o.installment.overpay_pct > 1 ? o.installment : null
  return (
    <div className={`card offer v-${o.promo_verdict} ${sel ? 'sel' : ''}`} onClick={onSel}>
      <div className="row between">
        <b>{o.store.name}</b>
        <span className="muted">{o.store.city} · ★ {o.rating.toFixed(1)}</span>
      </div>
      <div className="price big">{som(o.price)} {o.old_price && <s>{som(o.old_price)}</s>}</div>
      <div className="row">
        {o.badges.map((b) => <span key={b} className="tag">{BADGE[b]}</span>)}
        {pricey && <span className="tag warn">Bozordan qimmat</span>}
        {o.promo_label && <span className="tag">{o.promo_label}</span>}
      </div>
      <VerdictBadge v={o.promo_verdict} />
      {o.flags.filter((f) => f.code !== 'STOCK_FROZEN').map((f) => <p key={f.code} className="flag">{f.text}</p>)}
      {inst && <p className="flag warn">Muddatli to'lovda +{inst.overpay_pct}% qimmat ({inst.months} oy × {som(inst.monthly)} = {som(inst.total)})</p>}
      {o.stock_left != null && (frozen
        ? <p className="flag warn">Bu yozuv shubhali: son bir necha kun o'zgarmagan</p>
        : o.stock_left < 30 && <p className="muted">Oz qoldi: {o.stock_left} dona</p>)}
    </div>
  )
}

// Графики грузим лениво — Recharts тяжёлый
const PriceChart = lazy(() => import('../components/PriceChart'))

export default function ProductPage() {
  const { id = '' } = useParams()
  const offers = useAsync(() => getOffers(id), [id])
  const hist = useAsync(() => getHistory(id), [id])
  const [selId, setSelId] = useState<string | null>(null)

  if (offers.loading || offers.error) return <State loading={offers.loading} error={offers.error} />
  const { product, offers: list } = offers.data!
  const best = list[0]
  const series = hist.data?.series.find((s) => s.offer_id === (selId ?? best?.offer_id))

  return (
    <>
      <Link to="/" className="muted">← Bosh sahifa</Link>
      <h1>{product.title}</h1>
      <p className="muted">{product.category_uz} · {product.subcategory} · sifat: {product.quality_score}/100</p>
      {best && (
        <div className="best card">
          <small>Eng arzon taklif</small>
          <div className="price big">{som(best.price)}</div>
          <b>{best.store.name}</b>, {best.store.city}
        </div>
      )}
      <Link to={`/compare?ids=${product.id}`} className="tag">⚖️ Taqqoslashga qo'shish</Link>
      <h2>Do'konlar ({list.length})</h2>
      {list.length === 0 && <State loading={false} error={null} empty />}
      <div className="grid">
        {list.map((o) => <OfferCard key={o.offer_id} o={o} sel={o.offer_id === (selId ?? best?.offer_id)} onSel={() => setSelId(o.offer_id)} />)}
      </div>
      <h2>Narx tarixi (60 kun)</h2>
      <p className="muted">Do'konni tanlang — grafik o'zgaradi.</p>
      <State loading={hist.loading} error={hist.error} />
      {series && <><p><b>{series.store.name}</b></p><Suspense fallback={<State loading error={null} />}><PriceChart s={series} /></Suspense></>}
    </>
  )
}
