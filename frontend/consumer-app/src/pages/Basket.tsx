import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBasketPlan, getFamily } from '../api'
import { BASKET_MAX, QTY_MAX, BasketLine, clearBasket, removeFromBasket, setQty, useBasket } from '../basketList'
import { State, Thumb, VerdictBadge } from '../components/ui'
import Icon from '../components/Icon'
import { useI18n } from '../i18n'
import type { BasketPlan, BasketPlanResp, BasketStorePlan, FamilyResp } from '../types'

type Kind = 'single' | 'split'
// undefined — yuklanmoqda, null — topilmadi
type Info = Record<string, FamilyResp | null | undefined>

// Rasm, nom va qadoq: savat ro'yxati hisob (plan) xato bo'lsa ham ko'rinadi
function useProducts(ids: string[]): Info {
  const [info, setInfo] = useState<Info>({})
  const asked = useRef(new Set<string>())
  useEffect(() => {
    for (const id of ids) {
      if (asked.current.has(id)) continue
      asked.current.add(id)
      getFamily(id).then(f => setInfo(x => ({ ...x, [id]: f })), e => {
        if (e?.status !== 404) asked.current.delete(id)
        setInfo(x => ({ ...x, [id]: null }))
      })
    }
  }, [ids])
  return info
}

// Savat o'zgarganda eski hisob ekranda qoladi (miltillamaydi), yangisi kelguncha «band» deb belgilanadi
function usePlan(lines: BasketLine[]) {
  const key = JSON.stringify(lines)
  const [state, setState] = useState<{ key: string; data: BasketPlanResp | null; error: string | null }>({ key: '', data: null, error: null })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!lines.length) { setState({ key, data: null, error: null }); return }
    let off = false
    setState(s => ({ ...s, key: '', error: null }))
    // qty tugmasi ketma-ket bosilganda bitta so'rov
    const timer = setTimeout(() => {
      getBasketPlan(lines).then(
        data => { if (!off) setState({ key, data, error: null }) },
        e => { if (!off) setState({ key, data: null, error: String(e.message || e) }) })
    }, 250)
    return () => { off = true; clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick])
  const reload = useCallback(() => setTick(n => n + 1), [])
  return { data: lines.length ? state.data : null, error: state.error, busy: lines.length > 0 && state.key !== key, reload }
}

function Items({ lines, info }: { lines: BasketLine[]; info: Info }) {
  const { t, tr } = useI18n()
  const heading = useRef<HTMLHeadingElement>(null)
  const remove = (id: string) => {
    removeFromBasket(id)
    heading.current?.focus()          // o'chirilgan tugmadagi fokus yo'qolmasin
  }
  return (
    <section aria-labelledby="basket-items">
      <div className="bsk-head">
        <h2 id="basket-items" ref={heading} tabIndex={-1}>{t('basket.items')}</h2>
        <button type="button" className="btn" onClick={clearBasket}>{t('basket.clear')}</button>
      </div>
      <ul className="bsk-items">
        {lines.map(({ product_id: id, qty }) => {
          const f = info[id]
          const variant = f?.variants.find(v => v.id === id)
          const name = f ? tr(f.family.name) : f === null ? t('basket.missing') : t('basket.loadingItem')
          const label = variant ? `${name}, ${tr(variant.pack)}` : name
          return (
            <li key={id}>
              {f ? <Thumb src={f.family.image} className="sm" /> : <div className="thumb sm ph" aria-hidden />}
              <div className="bsk-name">
                {f ? <Link to={`/product/${id}`}><b>{name}</b></Link> : <b>{name}</b>}
                <small className="muted">{variant ? tr(variant.pack) : id}</small>
              </div>
              <div className="bsk-qty" role="group" aria-label={t('basket.qty', { name: label })}>
                <button type="button" aria-label={t('basket.less', { name: label })} disabled={qty <= 1} onClick={() => setQty(id, qty - 1)}>−</button>
                <output aria-live="polite">{qty}</output>
                <button type="button" aria-label={t('basket.more', { name: label })} disabled={qty >= QTY_MAX} onClick={() => setQty(id, qty + 1)}>+</button>
              </div>
              <button type="button" className="btn bsk-remove" aria-label={t('basket.removeNamed', { name: label })} onClick={() => remove(id)}>{t('basket.remove')}</button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function StoreBlock({ s }: { s: BasketStorePlan }) {
  const { t, tr, money } = useI18n()
  return (
    <article className="bsk-store">
      <h3>{s.store.name}<small className="muted"> · {tr(s.store.city)} · ★ {s.store.rating.toFixed(1)}</small></h3>
      <ul className="bsk-lines">
        {s.lines.map(l => {
          const doubt = l.promo_verdict === 'fake' || l.promo_verdict === 'suspicious'
          return (
            <li key={l.product_id} className={doubt ? `doubt ${l.promo_verdict}` : undefined}>
              <div>
                <Link to={`/product/${l.product_id}?store=${s.store.id}`}><b>{tr(l.name)}</b></Link>
                <small className="muted"> {tr(l.pack)} · {l.qty} × {money(l.price)}</small>
              </div>
              <b className="bsk-sum">{money(l.line_total)}</b>
              {(doubt || l.flags > 0) && <div className="bsk-warn">
                {doubt && <><span aria-hidden>⚠</span><VerdictBadge v={l.promo_verdict} /></>}
                {l.flags > 0 && <Link className="link" to={`/product/${l.product_id}?store=${s.store.id}`}>{t('basket.flags', { n: l.flags })}</Link>}
              </div>}
            </li>
          )
        })}
      </ul>
      <dl className="bsk-totals">
        <div><dt>{t('basket.goods')}</dt><dd>{money(s.goods_total)}</dd></div>
        <div><dt>{t('basket.delivery')}</dt><dd>{s.delivery_fee === 0 ? t('basket.free') : money(s.delivery_fee)}</dd></div>
        <div className="grand"><dt>{t('basket.grand')}</dt><dd>{money(s.grand_total)}</dd></div>
      </dl>
      {s.delivery_fee > 0 && s.free_delivery_gap > 0 && <p className="bsk-note">{t('basket.gap', { sum: money(s.free_delivery_gap) })}</p>}
      <p className={`bsk-note${s.min_order_ok ? '' : ' bad'}`}>
        {s.min_order === 0 ? t('basket.minNone') : t(s.min_order_ok ? 'basket.minOk' : 'basket.minNo', { sum: money(s.min_order) })}
      </p>
      <p className="bsk-note">{t('basket.days', { n: s.delivery_days })}</p>
      <div className="bsk-go">
        <button type="button" className="btn" disabled aria-describedby={`go-${s.store.id}`}>{t('basket.go')}</button>
        <small id={`go-${s.store.id}`} className="muted">{t('basket.goNote')}</small>
      </div>
    </article>
  )
}

function Result({ data }: { data: BasketPlanResp }) {
  const { t, tr, money } = useI18n()
  const [picked, setPicked] = useState<Kind | null>(null)
  const kind: Kind | null = picked && data[picked] ? picked : data.recommended
  const shown = kind ? data[kind] : null
  const rec = data.recommended ? data[data.recommended] : null
  const names = (plan: BasketPlan) => plan.stores.map(s => s.store.name).join(' + ')
  const why = data.recommended === 'split'
    ? (data.single ? 'basket.why.split' : 'basket.why.splitOnly')
    : (data.split ? 'basket.why.single' : 'basket.why.singleOnly')
  const missing = data.items.filter(i => data.unavailable.includes(i.product_id)).map(i => `${tr(i.name)}, ${tr(i.pack)}`)

  return <>
    {data.unavailable.length > 0 && <p className="bsk-alert" role="alert">⚠ {t('basket.unavailable', { names: missing.join('; ') || data.unavailable.join(', ') })}</p>}
    {rec ? (
      <section className="best bsk-rec" aria-labelledby="bsk-rec-title">
        <small className="lbl" id="bsk-rec-title">{t('basket.recommended')}: {t(`basket.${data.recommended!}`)}</small>
        <h2>{names(rec)}</h2>
        <div className="best-row"><span className="price big">{money(rec.grand_total)}</span><small>{t('basket.total')}</small></div>
        {data.saving_vs_single > 0 && <span className="badge b-ok">{t('basket.saving', { sum: money(data.saving_vs_single) })}</span>}
        <p>{t(why)}</p>
      </section>
    ) : <div className="state" role="status"><p>{t('basket.none')}</p></div>}

    {rec && <>
      <h2>{t('basket.compare')}</h2>
      <div className="bsk-options">
        {(['single', 'split'] as const).map(k => {
          const plan = data[k]
          return (
            <section key={k} className={`bsk-option${kind === k ? ' on' : ''}`} aria-labelledby={`opt-${k}`}>
              <h3 id={`opt-${k}`}>{t(`basket.${k}`)}{data.recommended === k && <span className="badge b-info">{t('basket.recommended')}</span>}</h3>
              {plan ? <>
                <span className="price">{money(plan.grand_total)}</span>
                <dl className="bsk-totals">
                  <div><dt>{t('basket.storesCount')}</dt><dd>{plan.stores_count}</dd></div>
                  <div><dt>{t('basket.delivery')}</dt><dd>{plan.delivery_total === 0 ? t('basket.free') : money(plan.delivery_total)}</dd></div>
                </dl>
                <small className="muted">{names(plan)}</small>
                <button type="button" className="btn" aria-pressed={kind === k} aria-describedby={`opt-${k}`} onClick={() => setPicked(k)}>{t('basket.show')}</button>
              </> : <p className="muted">{t(k === 'single' ? 'basket.noSingle' : 'basket.noSplit')}</p>}
            </section>
          )
        })}
      </div>
    </>}

    {shown && <>
      <h2 aria-live="polite">{t('basket.details', { plan: t(`basket.${kind!}`) })}</h2>
      <div className="bsk-stores">{shown.stores.map(s => <StoreBlock key={s.store.id} s={s} />)}</div>
    </>}
  </>
}

export default function Basket() {
  const { t, money } = useI18n()
  const lines = useBasket()
  const ids = lines.map(l => l.product_id)
  const info = useProducts(ids)
  const { data, error, busy, reload } = usePlan(lines)
  const rec = data?.recommended ? data[data.recommended] : null
  const unknown = !!error?.includes('404')

  return <>
    <div className="page-heading"><span><Icon name="compare" size={24} /></span><h1>{t('basket.title')}</h1></div>
    <p className="muted">{t('basket.hint', { max: BASKET_MAX })}</p>
    <p className="sr-only" role="status">{busy ? t('basket.calculating') : rec ? t('basket.ready', { total: money(rec.grand_total) }) : ''}</p>

    {lines.length === 0 ? (
      <div className="state"><p>{t('basket.empty')}</p><Link className="btn" to="/">{t('basket.browse')}</Link></div>
    ) : <>
      <Items lines={lines} info={info} />
      {(!data || data.logistics_synthetic) && <p className="bsk-demo" role="note">ⓘ {t('basket.synthetic')}</p>}
      {unknown
        ? <p className="bsk-alert" role="alert">⚠ {t('basket.unknown')}</p>
        : <State loading={busy && !data} error={busy ? null : error} onRetry={reload} />}
      {data && <div className={busy ? 'bsk-result busy' : 'bsk-result'} aria-busy={busy}><Result data={data} /></div>}
    </>}
  </>
}
