import { Link, useSearchParams } from 'react-router-dom'
import { getOffers, search } from '../api'
import { useI18n } from '../i18n'
import { State, Thumb, VerdictBadge, useAsync } from '../components/ui'
import type { OffersResp } from '../types'

// Сравнение 2–3 товаров (вариантов): /compare?ids=p0035,p0005
export default function Compare() {
  const { t, tr, money, unit } = useI18n()
  const [sp, setSp] = useSearchParams()
  const ids = (sp.get('ids') ?? '').split(',').filter(Boolean).slice(0, 3)
  const all = useAsync(() => search('', '', 12), [])
  const data = useAsync(() => Promise.all(ids.map((i) => getOffers(i).catch(() => null))), [ids.join()])
  const toggle = (id: string) => {
    const n = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-3)
    setSp(n.length ? { ids: n.join(',') } : {})
  }
  const rows = (data.data ?? []).filter(Boolean) as OffersResp[]
  return (
    <>
      <h1>{t('compare.title')}</h1>
      <p className="muted">{t('compare.hint')}</p>
      <div className="chips" role="group">
        {all.data?.items.map((p) => {
          const v = p.variants[0]
          return (
            <button key={p.id} className={ids.includes(v.id) ? 'on' : ''} aria-pressed={ids.includes(v.id)} onClick={() => toggle(v.id)}>
              {tr(p.name)}, {tr(v.pack)}
            </button>
          )
        })}
      </div>
      <State loading={all.loading || (ids.length > 0 && data.loading)} error={all.error || data.error}
             empty={ids.length > 0 && rows.length === 0} onRetry={() => { all.reload(); data.reload() }} />
      <div className="cmp" style={{ gridTemplateColumns: `repeat(${rows.length || 1}, minmax(0, 1fr))` }}>
        {rows.map((r) => (
          <div key={r.product.id} className="card">
            <Thumb src={r.family.image} alt="" className="sm" />
            <Link to={`/product/${r.product.id}`} className="cmp-title"><b>{tr(r.family.name)}</b><small>{tr(r.product.pack)}</small></Link>
            <div className="price big">{money(r.offers[0].price)}</div>
            {r.offers[0].unit_price && <small>{money(r.offers[0].unit_price.value)} / {unit(r.offers[0].unit_price.unit)}</small>}
            <small>{t('compare.stores', { store: r.offers[0].store.name, n: r.offers.length })}</small>
            <small>{t('product.quality', { q: r.family.quality_score })}</small>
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
