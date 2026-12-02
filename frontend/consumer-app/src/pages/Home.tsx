import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCategories, getDeals } from '../api'
import { useI18n } from '../i18n'
import { DEMO_ID } from '../format'
import { State, Thumb, useAsync } from '../components/ui'

export default function Home() {
  const { t, tr, money } = useI18n()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const cats = useAsync(getCategories, [])
  const deals = useAsync(() => getDeals('', 8), [])
  const go = (e: FormEvent) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q.trim())}`) }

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

      <Link to={`/product/${DEMO_ID}`} className="strip">
        <b>{t('home.tour.title')}</b>
        <span>{t('home.tour.sub')}</span>
      </Link>

      <h2>{t('home.categories')}</h2>
      <State loading={cats.loading} error={cats.error} onRetry={cats.reload} />
      <div className="cats">
        {cats.data?.map((c) => (
          <Link key={c.code} to={`/search?q=&category=${c.code}`} className="card cat">
            <b>{tr(c.name)}</b>
            <small>{t('cat.stats', { n: c.families, m: c.offers })}</small>
          </Link>
        ))}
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
    </>
  )
}
