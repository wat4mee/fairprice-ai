import { Link, useSearchParams } from 'react-router-dom'
import { getOffers, search } from '../api'
import { som } from '../format'
import { State, VerdictBadge, useAsync } from '../components/ui'
import type { OffersResp } from '../types'

// Сравнение 2–3 товаров: /compare?ids=p0035,p0005
export default function Compare() {
  const [sp, setSp] = useSearchParams()
  const ids = (sp.get('ids') ?? '').split(',').filter(Boolean).slice(0, 3)
  const all = useAsync(() => search('', ''), [])
  const data = useAsync(() => Promise.all(ids.map((i) => getOffers(i).catch(() => null))), [ids.join()])
  const toggle = (id: string) => {
    const n = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-3)
    setSp(n.length ? { ids: n.join(',') } : {})
  }
  const rows = (data.data ?? []).filter(Boolean) as OffersResp[]
  return (
    <>
      <h1>Taqqoslash</h1>
      <p className="muted">2–3 ta tovarni tanlang.</p>
      <div className="chips">
        {all.data?.items.slice(0, 12).map((p) => (
          <button key={p.id} className={ids.includes(p.id) ? 'on' : ''} onClick={() => toggle(p.id)}>{p.title}</button>
        ))}
      </div>
      <State loading={all.loading || (ids.length > 0 && data.loading)} error={all.error || data.error} empty={ids.length > 0 && rows.length === 0} />
      <div className="cmp" style={{ gridTemplateColumns: `repeat(${rows.length || 1}, 1fr)` }}>
        {rows.map((r) => (
          <div key={r.product.id} className="card">
            <Link to={`/product/${r.product.id}`}><b>{r.product.title}</b></Link>
            <div className="price big">{som(r.offers[0].price)}</div>
            <small>{r.offers[0].store.name} · {r.offers.length} do'kon</small>
            <small>Sifat: {r.product.quality_score}/100</small>
            <div className="row">
              {r.offers.some((o) => o.promo_verdict === 'fake') && <VerdictBadge v="fake" />}
              {r.offers.some((o) => o.promo_verdict === 'real') && <VerdictBadge v="real" />}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
