import { Link, useSearchParams } from 'react-router-dom'
import { getOffers, search } from '../api'
import { useI18n } from '../i18n'
import { State, Thumb, VerdictBadge, useAsync } from '../components/ui'
import Icon from '../components/Icon'

export default function Compare() {
  const { t, tr, money, unit } = useI18n()
  const [sp, setSp] = useSearchParams()
  const ids = [...new Set((sp.get('ids') ?? '').split(',').filter(Boolean))].slice(0, 3)
  const all = useAsync(() => search('', '', 12), [])
  const selected = useAsync(() => Promise.allSettled(ids.map(getOffers)), [ids.join(',')])
  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id].slice(-3)
    setSp(next.length ? { ids: next.join(',') } : {})
  }
  const results = selected.data ?? []
  const rows = results.flatMap(r => r.status === 'fulfilled' ? [r.value] : [])
  const missing = results.filter(r => r.status === 'rejected').length
  // Выбор вариантов загружается раньше карточек: поздние фильтры не сдвигают результат.
  if (all.loading) return <>
    <div className="page-heading"><span><Icon name="compare" size={24} /></span><h1>{t('compare.title')}</h1></div>
    <p className="muted">{t('compare.hint')}</p><State loading error={null} />
  </>
  return <>
    <div className="page-heading"><span><Icon name="compare" size={24} /></span><h1>{t('compare.title')}</h1></div>
    <p id="compare-hint" className="muted">{t('compare.hint')}</p>
    <div className="chips" role="group" aria-labelledby="compare-hint">
      {all.data?.items.map(p => {
        const v = p.variants[0]
        return v && <button key={p.id} className={ids.includes(v.id) ? 'on' : ''} aria-pressed={ids.includes(v.id)} onClick={() => toggle(v.id)}>
          {tr(p.name)}, {tr(v.pack)}
        </button>
      })}
    </div>
    <State loading={all.loading} error={all.error} onRetry={all.reload} />
    {!all.loading && !all.error && ids.length === 0 && <State loading={false} error={null} empty emptyText={t('compare.hint')} />}
    <State loading={ids.length > 0 && selected.loading} error={selected.error} onRetry={selected.reload} />
    {missing > 0 && <div className="state err" role="alert"><p>{t('compare.missing', { n: missing })}</p><button className="btn" onClick={selected.reload}>{t('state.retry')}</button></div>}
    <div className="cmp" style={{ gridTemplateColumns: `repeat(${rows.length || 1}, minmax(0, 1fr))` }}>
      {rows.map(r => {
        const best = r.offers[0]
        return <article key={r.product.id} className="card compare-card">
          <button className="cmp-remove" aria-label={t('compare.remove', {name: tr(r.family.name)})} onClick={() => toggle(r.product.id)}>×</button>
          <Thumb src={r.family.image} className="sm" />
          <Link to={`/product/${r.product.id}`} className="cmp-title"><b>{tr(r.family.name)}</b><small>{tr(r.product.pack)}</small></Link>
          {best ? <>
            <div className="price big">{money(best.price)}</div>
            {best.unit_price && <small>{money(best.unit_price.value)} / {unit(best.unit_price.unit)}</small>}
            <small>{t('compare.stores', { store: best.store.name, n: r.offers.length })}</small>
          </> : <small>{t('product.noOffers')}</small>}
          <small>{t('product.quality', { q: r.family.quality_score })}</small>
          <div className="row">
            {r.offers.some(o => o.promo_verdict === 'fake') && <VerdictBadge v="fake" />}
            {r.offers.some(o => o.promo_verdict === 'real') && <VerdictBadge v="real" />}
          </div>
        </article>
      })}
    </div>
  </>
}
