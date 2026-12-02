import { CSSProperties, FormEvent, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getCategories, getDeals, getStoreCount, search } from '../api'
import { useI18n } from '../i18n'
import { DEMO_ID } from '../format'
import FamilyCard from '../components/FamilyCard'
import { State, Thumb, useAsync, moveTab } from '../components/ui'
import { useCountUp } from '../components/motion'
import Icon from '../components/Icon'
import PricePreview from '../components/PricePreview'

const TYPES = ['food', 'electronics', 'medicine'] as const
type TypeCode = (typeof TYPES)[number]

function Metric({ label, value }: { label: string; value?: number }) {
  const { lang } = useI18n()
  const count = useCountUp(value)
  const format = (n: number) => n.toLocaleString(lang === 'uz' ? 'uz-Latn' : lang)
  return <div><dt>{label}</dt><dd>
    <span aria-hidden>{count == null ? '—' : format(count)}</span>
    <span className="sr-only">{value == null ? '—' : format(value)}</span>
  </dd></div>
}

export default function Home() {
  const { t, tr, money } = useI18n()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const type: TypeCode = TYPES.find(code => code === sp.get('type')) ?? 'food'
  const [q, setQ] = useState('')
  const cats = useAsync(getCategories, [])
  const stores = useAsync(getStoreCount, [])
  const deals = useAsync(() => getDeals(type, 6), [type])
  const popular = useAsync(() => search('', type, 6), [type])
  const feature = !deals.loading && deals.data?.items[0]
  const go = (event: FormEvent) => {
    event.preventDefault()
    nav(`/search?${new URLSearchParams({ q: q.trim(), category: type })}`)
  }

  return <>
    <section className="hero">
      <div className="hero-copy">
        <span className="hero-eyebrow"><Icon name="spark" size={15} />{t('home.eyebrow')}</span>
        <h1>{t('home.head')} <span>{t('home.question')}</span></h1>
        <p>{t('home.sub')}</p>
        <label className="field-label" htmlFor="home-query">{t('search.placeholder')}</label>
        <form onSubmit={go} className="search" role="search">
          <input id="home-query" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('home.placeholder')} />
          <button className="btn pri">{t('home.search')}<Icon name="search" size={18} /></button>
        </form>
        <dl className="metrics">
          <Metric label={t('kpi.products')} value={cats.data?.reduce((n, c) => n + c.products, 0)} />
          <Metric label={t('kpi.stores')} value={stores.data ?? undefined} />
          <Metric label={t('kpi.offers')} value={cats.data?.reduce((n, c) => n + c.offers, 0)} />
        </dl>
      </div>
      {feature ? <PricePreview key={feature.product.id} deal={feature} /> : <div className={deals.loading ? 'feature feature-blank shimmer' : 'feature-blank'} aria-hidden />}
    </section>

    <div className="types" role="tablist" aria-label={t('home.categories')} style={{ '--active': TYPES.indexOf(type) } as CSSProperties}>
      {TYPES.map(code => {
        const c = cats.data?.find(x => x.code === code)
        return <button key={code} id={`tab-${code}`} role="tab" aria-selected={type === code} aria-controls="category-panel"
          tabIndex={type === code ? 0 : -1} onKeyDown={moveTab} className={`type ${type === code ? 'on' : ''}`}
          onClick={() => setSp(code === 'food' ? {} : { type: code })}>
          <span className="type-icon"><Icon name={code} size={21} /></span>
          <span><b>{c ? tr(c.name) : t(`cat.${code}`)}</b>
          {c && <small>{t('cat.stats', { n: c.families, m: c.offers })}</small>}</span>
        </button>
      })}
    </div>
    <div id="category-panel" className="home-products" role="tabpanel" aria-labelledby={`tab-${type}`} tabIndex={0}>
      <div className="sec-head"><h2><Icon name="shield" />{t('home.deals')}</h2><span className="section-caption">{t('home.evidence')}</span></div>
      <State loading={deals.loading} error={deals.error} empty={deals.data?.items.length === 0} emptyText={t('home.noDeals')} onRetry={deals.reload} />
      {!deals.loading && <div className="grid">
        {deals.data?.items.map(d => <Link key={d.offer_id} to={`/product/${d.product.id}`} className="card deal">
          <div className="card-media"><Thumb src={d.family.image} alt="" /><span className="card-arrow"><Icon name="arrow" size={17} /></span></div>
          <div className="deal-body">
            <span className="badge b-ok"><i className="dot" aria-hidden />{t('deal.checked', { pct: d.discount_pct })}</span>
            <b>{tr(d.family.name)}</b>
            <small>{tr(d.product.pack)} · {d.store.name}, {tr(d.store.city)}</small>
            <div className="price">{money(d.price)} <s>{money(d.old_price)}</s></div>
          </div>
        </Link>)}
      </div>}

      <div className="sec-head"><h2><Icon name="food" />{t('home.popular')}</h2>
        <Link to={`/search?q=&category=${type}`} className="link">{t('home.seeAll')} →</Link>
      </div>
      <State loading={popular.loading} error={popular.error} empty={popular.data?.items.length === 0} onRetry={popular.reload} />
      {!popular.loading && <div className="grid">{popular.data?.items.map(p => <FamilyCard key={p.id} p={p} />)}</div>}
    </div>
    <Link to={`/product/${DEMO_ID}`} className="strip tour-strip"><span className="tour-icon"><Icon name="chart" size={28} /></span><div><b>{t('home.tour.title')}</b><span>{t('home.tour.sub')}</span></div><Icon name="arrow" /></Link>
  </>
}
