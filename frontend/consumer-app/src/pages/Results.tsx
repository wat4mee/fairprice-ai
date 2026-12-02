import { FormEvent, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCategories, search } from '../api'
import { useI18n } from '../i18n'
import { State, Thumb, useAsync } from '../components/ui'

export default function Results() {
  const { t, tr, money } = useI18n()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  const category = sp.get('category') ?? ''
  const [text, setText] = useState(q)
  useEffect(() => setText(q), [q])
  const cats = useAsync(getCategories, [])
  const res = useAsync(() => search(q, category), [q, category])

  const submit = (e: FormEvent) => { e.preventDefault(); setSp({ q: text.trim(), ...(category && { category }) }) }
  const pick = (c: string) => setSp({ q, ...(c && { category: c }) })

  return (
    <>
      <form onSubmit={submit} className="search" role="search">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('search.placeholder')} aria-label={t('search.placeholder')} />
        <button className="btn pri">{t('home.search')}</button>
      </form>
      <div className="chips" role="group">
        <button className={!category ? 'on' : ''} aria-pressed={!category} onClick={() => pick('')}>{t('search.all')}</button>
        {cats.data?.map((c) => (
          <button key={c.code} className={category === c.code ? 'on' : ''} aria-pressed={category === c.code} onClick={() => pick(c.code)}>{tr(c.name)}</button>
        ))}
      </div>
      <State loading={res.loading} error={res.error} empty={res.data?.items.length === 0} onRetry={res.reload} />
      {res.data && res.data.items.length > 0 && <p className="muted count">{t('search.results', { n: res.data.total })}</p>}
      <div className="grid">
        {res.data?.items.map((p) => (
          <Link key={p.id} to={`/product/${p.id}`} className="card fam">
            <Thumb src={p.image} alt="" />
            <div className="fam-body">
              <b>{tr(p.name)}</b>
              <small>{tr(p.category.name)} · {tr(p.subcategory)}</small>
              <div className="price big">{money(p.min_price)}</div>
              <small>{t('search.from', { pack: tr(p.variants[0].pack) })}</small>
              {p.variants.length > 1 && (
                <div className="packs">{p.variants.map((v) => <span key={v.id} className="pk">{tr(v.pack)}</span>)}</div>
              )}
              <small>{t('search.stores', { n: p.offers_count, store: p.cheapest_store })}</small>
              <div className="row">
                {p.savings_pct > 0 && <span className="badge b-info">{t('search.saving', { pct: p.savings_pct })}</span>}
                {p.has_real_deal && <span className="badge b-ok"><i className="dot" aria-hidden />{t('search.real')}</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
