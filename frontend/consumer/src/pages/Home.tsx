import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCategories, getDeals } from '../api'
import { som } from '../format'
import { State, useAsync } from '../components/ui'

const ICON: Record<string, string> = { food: '🛒', electronics: '📱', medicine: '💊' }

export default function Home() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const cats = useAsync(getCategories, [])
  const deals = useAsync(() => getDeals('', 8), [])
  const go = (e: FormEvent) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`) }

  return (
    <>
      <section className="hero">
        <h1>Qayerda arzon? Chegirma haqiqiymi?</h1>
        <p>Tovar nomini yozing — do'konlarda narxni yonma-yon ko'ring.</p>
        <form onSubmit={go} className="search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Masalan: sut, shokolad, smartfon" aria-label="Qidiruv" />
          <button>Qidirish</button>
        </form>
      </section>

      <Link to="/product/p0035" className="card tour-card">
        <b>🍫 Demo: Yashil Vodiy shokolad — 8 ta do'kon</b>
        <small>Eng arzon, haqiqiy aksiya, ikkita soxta aksiya va qimmat taklif — bir joyda</small>
      </Link>
      <h2>Kategoriyalar</h2>
      <State loading={cats.loading} error={cats.error} />
      <div className="cats">
        {cats.data?.map((c) => (
          <Link key={c.code} to={`/search?q=&category=${c.code}`} className="card cat">
            <span className="ic">{ICON[c.code] ?? '🏷️'}</span>
            <b>{c.name_uz}</b>
            <small>{c.products} tovar · {c.offers} taklif</small>
          </Link>
        ))}
      </div>

      <h2>Bugungi haqiqiy aksiyalar</h2>
      <State loading={deals.loading} error={deals.error} empty={deals.data?.items.length === 0} />
      <div className="grid">
        {deals.data?.items.map((d) => (
          <Link key={d.offer_id} to={`/product/${d.product.id}`} className="card deal">
            <span className="vb real"><i>✓</i>−{d.discount_pct}% tekshirildi</span>
            <b>{d.product.title}</b>
            <div className="price">{som(d.price)} <s>{som(d.old_price)}</s></div>
            <small>{d.store.name}, {d.store.city}</small>
          </Link>
        ))}
      </div>
    </>
  )
}
