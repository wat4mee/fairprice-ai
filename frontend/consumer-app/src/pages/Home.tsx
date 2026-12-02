import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCategories, getDeals } from '../api'
import { useI18n } from '../i18n'
import { DEMO_ID } from '../format'
import { State, Thumb, useAsync } from '../components/ui'

const ICON: Record<string, string> = { food: '🛒', electronics: '📱', medicine: '💊' }

export default function Home() {
  const { t, tr, money } = useI18n()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const cats = useAsync(getCategories, [])
  const deals = useAsync(() => getDeals('', 8), [])
  const go = (e: FormEvent) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`) }

  return (
    <>
      <section className="hero">
        <h1>{t('home.title')}</h1>
        <p>{t('home.sub')}</p>
        <form onSubmit={go} className="search" role="search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.placeholder')} aria-label={t('home.search')} />
          <button>{t('home.search')}</button>
        </form>
      </section>

      <Link to={`/product/${DEMO_ID}`} className="card tour-card">
        <b>{t('home.tour.title')}</b>
        <small>{t('home.tour.sub')}</small>
      </Link>

      <h2>{t('home.categories')}</h2>
      <State loading={cats.loading} error={cats.error} />
      <div className="cats">
        {cats.data?.map((c) => (
          <Link key={c.code} to={`/search?q=&category=${c.code}`} className="card cat">
            <span className="ic" aria-hidden>{ICON[c.code] ?? '🏷️'}</span>
            <b>{tr(c.name)}</b>
            <small>{t('cat.stats', { n: c.families, m: c.offers })}</small>
          </Link>
        ))}
      </div>

      <h2>{t('home.deals')}</h2>
      <State loading={deals.loading} error={deals.error} empty={deals.data?.items.length === 0} />
      <div className="grid">
        {deals.data?.items.map((d) => (
          <Link key={d.offer_id} to={`/product/${d.product.id}`} className="card deal">
            <Thumb src={d.family.image} alt="" className="sm" />
            <span className="vb real"><i aria-hidden>✓</i>{t('deal.checked', { pct: d.discount_pct })}</span>
            <b>{tr(d.family.name)}, {tr(d.product.pack)}</b>
            <div className="price">{money(d.price)} <s>{money(d.old_price)}</s></div>
            <small>{d.store.name}, {tr(d.store.city)}</small>
          </Link>
        ))}
      </div>
    </>
  )
}
