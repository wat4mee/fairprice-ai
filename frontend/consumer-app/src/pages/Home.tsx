import { FormEvent, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getCategories, getDeals, search } from '../api'
import { useI18n } from '../i18n'
import { DEMO_ID } from '../format'
import FamilyCard from '../components/FamilyCard'
import { State, Thumb, useAsync } from '../components/ui'

// Три типа товаров платформы: еда, электроника, лекарства
const TYPES = ['food', 'electronics', 'medicine'] as const
type TypeCode = (typeof TYPES)[number]

export default function Home() {
  const { t, tr, money } = useI18n()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const type: TypeCode = (TYPES as readonly string[]).includes(sp.get('type') ?? '') ? (sp.get('type') as TypeCode) : 'food'
  const [q, setQ] = useState('')
  const cats = useAsync(getCategories, [])
  const deals = useAsync(() => getDeals(type, 6), [type])
  const popular = useAsync(() => search('', type, 6), [type])
  const go = (e: FormEvent) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q.trim())}&category=${type}`) }

  return (
    <>
      <section className="hero">
        <h1>{t('home.title')}</h1>
        <p>{t('home.sub')}</p>
        <form onSubmit={go} className="search" role="search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.placeholder')} aria-label={t('home.search')} autoFocus />
          <button className="btn pri">{t('home.search')}</button>
        </form>
      </section>

      {/* Три типа: переключатель задаёт, какие акции и товары показаны ниже */}
      <div className="types" role="tablist" aria-label={t('home.categories')}>
        {TYPES.map((code) => {
          const c = cats.data?.find((x) => x.code === code)
          return (
            <button key={code} role="tab" aria-selected={type === code} className={`type ${type === code ? 'on' : ''}`}
                    onClick={() => setSp(code === 'food' ? {} : { type: code })}>
              <b>{c ? tr(c.name) : code}</b>
              <small>{c ? t('cat.stats', { n: c.families, m: c.offers }) : ' '}</small>
            </button>
          )
        })}
      </div>

      <h2>{t('home.deals')}</h2>
      <State loading={deals.loading} error={deals.error} empty={deals.data?.items.length === 0} onRetry={deals.reload} />
      <div className="grid">
        {deals.data?.items.map((d) => (
          <Link key={d.offer_id} to={`/product/${d.product.id}`} className="card deal">
            <Thumb src={d.family.image} alt="" className="sm" />
            <span className="badge b-ok"><i className="dot" aria-hidden />{t('deal.checked', { pct: d.discount_pct })}</span>
            <b>{tr(d.family.name)}</b>
            <small>{tr(d.product.pack)} · {d.store.name}, {tr(d.store.city)}</small>
            <div className="price">{money(d.price)} <s>{money(d.old_price)}</s></div>
          </Link>
        ))}
      </div>

      <div className="sec-head">
        <h2>{t('home.popular')}</h2>
        <Link to={`/search?q=&category=${type}`} className="link">{t('home.seeAll')} →</Link>
      </div>
      <State loading={popular.loading} error={popular.error} empty={popular.data?.items.length === 0} onRetry={popular.reload} />
      <div className="grid">
        {popular.data?.items.map((p) => <FamilyCard key={p.id} p={p} />)}
      </div>

      <Link to={`/product/${DEMO_ID}`} className="strip">
        <b>{t('home.tour.title')}</b>
        <span>{t('home.tour.sub')}</span>
      </Link>
    </>
  )
}
