import { FormEvent, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCategories, search } from '../api'
import { som } from '../format'
import { State, useAsync } from '../components/ui'

export default function Results() {
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  const category = sp.get('category') ?? ''
  const [text, setText] = useState(q)
  useEffect(() => setText(q), [q])
  const cats = useAsync(getCategories, [])
  const res = useAsync(() => search(q, category), [q, category])

  const submit = (e: FormEvent) => { e.preventDefault(); setSp({ q: text, ...(category && { category }) }) }
  const pick = (c: string) => setSp({ q, ...(c && { category: c }) })

  return (
    <>
      <form onSubmit={submit} className="search">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Tovar nomi" aria-label="Qidiruv" />
        <button>Qidirish</button>
      </form>
      <div className="chips">
        <button className={!category ? 'on' : ''} onClick={() => pick('')}>Hammasi</button>
        {cats.data?.map((c) => (
          <button key={c.code} className={category === c.code ? 'on' : ''} onClick={() => pick(c.code)}>{c.name_uz}</button>
        ))}
      </div>
      <State loading={res.loading} error={res.error} empty={res.data?.items.length === 0} />
      {res.data && res.data.items.length > 0 && <p className="muted">{res.data.total} ta natija</p>}
      <div className="grid">
        {res.data?.items.map((p) => (
          <Link key={p.id} to={`/product/${p.id}`} className="card">
            <b>{p.title}</b>
            <small>{p.category_uz} · {p.subcategory}</small>
            <div className="price big">{som(p.min_price)}</div>
            <small>{p.offers_count} ta do'konda · eng arzon: {p.cheapest_store}</small>
            <div className="row">
              {p.savings_pct > 0 && <span className="tag">Tejash {p.savings_pct}%</span>}
              {p.has_real_deal && <span className="vb real"><i>✓</i>Haqiqiy aksiya bor</span>}
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
