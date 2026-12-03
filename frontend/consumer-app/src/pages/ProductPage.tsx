import { Suspense, lazy, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getFamily, getHistory, getOffers } from '../api'
import { useI18n } from '../i18n'
import { setCompare, useCompareList } from '../compareList'
import { BASKET_MAX, QTY_MAX, addToBasket, useBasket } from '../basketList'
import { State, Thumb, VerdictBadge, useAsync, moveTab } from '../components/ui'
import DriversPanel from '../components/DriversPanel'
import { useSearchParams } from 'react-router-dom'
import type { AssistantContext, Offer } from '../types'

// Графики грузим лениво — Recharts тяжёлый
const PriceChart = lazy(() => import('../components/PriceChart'))

function OfferRow({ o, sel, onSel }: { o: Offer; sel: boolean; onSel: () => void }) {
  const { t, tr, money, unit, flagText } = useI18n()
  return (
    <li className={`orow v-${o.promo_verdict} ${sel ? 'sel' : ''}`}>
      <button className="o-hit" onClick={onSel} aria-pressed={sel}>
        <span className="o-store">
          <b>{o.store.name}</b>
          <small>{tr(o.store.city)} · ★ {o.rating.toFixed(1)}</small>
        </span>
        <span className="o-price">
          <b>{money(o.price)}</b>
          {o.old_price && <s>{money(o.old_price)}</s>}
          {o.unit_price && <small>{money(o.unit_price.value)} / {unit(o.unit_price.unit)}</small>}
        </span>
      </button>
      {(o.installment || (o.stock_left != null && o.stock_left <= 10 && !o.flags.some((f) => f.code === 'FAKE_SCARCITY'))) && (
        <div className="o-meta">
          {o.installment && <small>{t('offer.installment', { months: o.installment.months, monthly: money(o.installment.monthly), total: money(o.installment.total) })}</small>}
          {o.stock_left != null && o.stock_left <= 10 && !o.flags.some((f) => f.code === 'FAKE_SCARCITY') && <small>{t('offer.lowStock', { n: o.stock_left })}</small>}
        </div>
      )}
      <div className="o-tags">
        {o.badges.map((b) => <span key={b} className="badge b-info">{t(`badge.${b}` as const)}</span>)}
        {o.price_vs_median >= 1.25 && <span className="badge b-warn">{t('tag.pricey')}</span>}
        {o.shown_discount_pct != null && <span className="badge">{t('tag.discount', { pct: Math.round(o.shown_discount_pct) })}</span>}
        <VerdictBadge v={o.promo_verdict} />
      </div>
      {o.flags.length > 0 && (
        <ul className="o-flags">{o.flags.map((f) => <li key={f.code}>{flagText(f)}
          {f.explain && <details><summary>{t('flag.more')}</summary><p>{tr(f.explain)}</p></details>}
        </li>)}</ul>
      )}
    </li>
  )
}

type Selection = { onSelection: (value?: AssistantContext) => void }
function SelectedOffer({ pid, store, onSelection }: Selection & { pid: string; store: string }) {
  useEffect(() => {
    onSelection({ product_id: pid, store })
    return () => onSelection(undefined)
  }, [pid, store, onSelection])
  return null
}

export default function ProductPage({ onSelection }: Selection) {
  const { t, tr, money, unit } = useI18n()
  const stored = useCompareList()
  const basket = useBasket()
  const { id = '' } = useParams()
  const [query] = useSearchParams()
  const fam = useAsync(() => getFamily(id), [id])
  const [pick, setPick] = useState<string | null>(null)
  const [selOffer, setSelOffer] = useState<string | null>(null)
  useEffect(() => { setPick(null); setSelOffer(null) }, [id])
  const pid = pick ?? fam.data?.selected ?? ''
  useEffect(() => setSelOffer(null), [pid])
  const offers = useAsync(() => (pid ? getOffers(pid) : Promise.resolve(null)), [pid])
  const hist = useAsync(() => (pid ? getHistory(pid) : Promise.resolve(null)), [pid])

  if (fam.loading || fam.error) {
    return <>
      <Link to="/" className="back">{t('product.back')}</Link>
      <State loading={fam.loading} error={fam.error} onRetry={fam.reload} />
    </>
  }
  const { family, variants } = fam.data!
  const list = offers.data?.offers ?? []
  const best = list[0]
  const pack = offers.data ? tr(offers.data.product.pack) : ''
  const selected = list.find(o => o.offer_id === selOffer) ?? list.find(o => o.store.id === query.get('store')) ?? best
  const series = hist.data?.series.find(s => s.offer_id === selected?.offer_id)
  const inBasket = basket.find(l => l.product_id === pid)?.qty ?? 0
  const basketBlock = !inBasket && basket.length >= BASKET_MAX ? t('basket.full', { max: BASKET_MAX })
    : inBasket >= QTY_MAX ? t('basket.maxQty', { max: QTY_MAX }) : ''

  return (
    <>
      <Link to="/" className="back">{t('product.back')}</Link>
      <div className="phead">
        <Thumb src={family.image} className="lg" priority />
        <div>
          <h1>{tr(family.name)}</h1>
          <p className="muted">{tr(family.category.name)} · {tr(family.subcategory)} · {t('product.quality', { q: family.quality_score })}</p>
        </div>
      </div>

      {variants.length > 1 && (
        <div className="packrow">
          <small className="lbl">{t('product.pack')}</small>
          <div className="seg wide" role="tablist" aria-label={t('product.pack')}>
            {variants.map((v) => (
              <button key={v.id} role="tab" id={`pack-${v.id}`} aria-controls="pack-panel" tabIndex={v.id === pid ? 0 : -1} onKeyDown={moveTab} aria-selected={v.id === pid} className={v.id === pid ? 'on' : ''} onClick={() => setPick(v.id)}>
                {tr(v.pack)}<small> · {money(v.min_price)}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div id="pack-panel" role={variants.length > 1 ? 'tabpanel' : undefined} aria-labelledby={variants.length > 1 ? `pack-${pid}` : undefined}>
      <State loading={offers.loading} error={offers.error} empty={!!offers.data && list.length === 0} emptyText={t('product.noOffers')} onRetry={offers.reload} />
      {best && (
        <section className="best" aria-label={t('product.cheapest')}>
          <small className="lbl">{variants.length > 1 ? t('product.cheapestFor', { pack }) : t('product.cheapest')}</small>
          <div className="best-row">
            <span className="price big">{money(best.price)}</span>
            {best.unit_price && <small>{money(best.unit_price.value)} / {unit(best.unit_price.unit)}</small>}
          </div>
          <span><b>{best.store.name}</b> · {tr(best.store.city)}</span>
        </section>
      )}
      {best && <div className="bsk-add">
        <button type="button" className="btn pri" disabled={!!basketBlock} onClick={() => addToBasket(pid)}>{t('basket.add')}</button>
        <span role="status">{inBasket > 0 && t('basket.inQty', { n: inBasket })} {basketBlock}</span>
        {inBasket > 0 && <Link className="link" to="/basket">{t('basket.open')} →</Link>}
      </div>}
      {pid && <Link to={`/compare?ids=${[...stored.filter(x => x !== pid), pid].slice(-3).join(',')}`} className="link" onClick={() => setCompare([...stored.filter(x => x !== pid), pid])}>{t('product.compare')} →</Link>}

      {list.length > 0 && <h2>{t('product.stores', { n: list.length })}</h2>}
      <ul className="offers">
        {list.map((o) => <OfferRow key={o.offer_id} o={o} sel={o.offer_id === selected?.offer_id} onSel={() => setSelOffer(o.offer_id)} />)}
      </ul>

      {selected && !offers.loading && <SelectedOffer pid={pid} store={selected.store.id} onSelection={onSelection} />}
      {selected && !offers.loading && <DriversPanel key={selected.offer_id} product={pid} store={selected.store} />}
      <h2>{t('product.history')}</h2>
      <p className="muted">{t('product.history.hint')}</p>
      <State loading={hist.loading} error={hist.error} empty={!!hist.data && !!selected && !series?.points.length} emptyText={t('product.noHistory')} onRetry={hist.reload} />
      {!!series?.points.length && (
        <>
          <p className="series-name"><b>{series.store.name}</b></p>
          <Suspense fallback={<State loading error={null} />}><PriceChart s={series} /></Suspense>
        </>
      )}
      </div>
    </>
  )
}
