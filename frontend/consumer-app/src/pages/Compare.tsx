import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCompare, getFamily, search } from '../api'
import { setCompare, useCompareList } from '../compareList'
import { useI18n } from '../i18n'
import type { Key } from '../locales/uz'
import type { CompareItem, CompareResp, FamilyResp } from '../types'
import { State, Thumb, useAsync } from '../components/ui'
import Icon from '../components/Icon'

const CATEGORIES = ['', 'food', 'electronics', 'medicine'] as const
const EXAMPLES = [['sut', 'compare.ex.milk'], ['telefon', 'compare.ex.phone'], ['non', 'compare.ex.bread']] as const
const MAX = 3

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value)
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id) }, [value, ms])
  return v
}

interface Loaded { cmp: CompareResp; fams: FamilyResp[] }

export default function Compare() {
  const { t, tr, money, unit } = useI18n()
  const [sp, setSp] = useSearchParams()
  const stored = useCompareList()
  const urlIds = [...new Set((sp.get('ids') ?? '').split(',').filter(Boolean))].slice(0, MAX)
  const ids = urlIds.length ? urlIds : stored          // havolada ids bo'lmasa, «taqqoslashga qo'shilgan» ro'yxat
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string>('')
  const dq = useDebounced(q, 250)
  const found = useAsync(() => search(dq, cat, 18), [dq, cat])
  const loaded = useAsync<Loaded | null>(async () => {
    if (!ids.length) return null
    const [cmp, fams] = await Promise.all([getCompare(ids), Promise.all(ids.map(getFamily))])
    return { cmp, fams }
  }, [ids.join(',')])

  const setIds = (next: string[]) => { setCompare(next); setSp(next.length ? { ids: next.join(',') } : {}) }
  const toggle = (id: string) => setIds(ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id].slice(-MAX))
  const swap = (from: string, to: string) => setIds(ids.map(x => x === from ? to : x))
  const quick = async (query: string) => {
    const r = await search(query, '', 1)
    const variants = r.items[0]?.variants ?? []
    setIds(variants.slice(0, 2).map(v => v.id))
  }

  const data = loaded.data
  const items = data?.cmp.items ?? []
  const win = data?.cmp.winners
  const cell = (key: 'price' | 'unit_price' | 'quality' | 'spread', i: CompareItem, body: React.ReactNode) => {
    const best = win?.[key] === i.product_id
    return <td key={i.product_id} className={best ? 'win' : undefined}>{body}{best && <small className="win-tag">★ {t('compare.best')}</small>}</td>
  }

  return <>
    <div className="page-heading"><span><Icon name="compare" size={24} /></span><h1>{t('compare.title')}</h1></div>
    <p id="compare-hint" className="muted">{t('compare.hint')}</p>

    <div className="cmp-search">
      <label className="sr-only" htmlFor="cmp-q">{t('compare.search')}</label>
      <input id="cmp-q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('compare.search')} autoComplete="off" />
      <div className="chips" role="group" aria-label={t('compare.search')}>
        {CATEGORIES.map(c => <button key={c || 'all'} className={cat === c ? 'on' : ''} aria-pressed={cat === c} onClick={() => setCat(c)}>
          {c ? t(`cat.${c}` as Key) : t('compare.all')}
        </button>)}
      </div>
    </div>

    {ids.length === 0 && <div className="cmp-examples"><small className="muted">{t('compare.examples')}:</small>
      {EXAMPLES.map(([query, label]) => <button key={query} className="btn" onClick={() => quick(query)}>{t(label as Key)}</button>)}
    </div>}

    <div className="chips" role="group" aria-labelledby="compare-hint">
      {found.data?.items.map(p => {
        const v = p.variants[0]
        const on = p.variants.find(x => ids.includes(x.id))
        return v && <button key={p.id} className={on ? 'on' : ''} aria-pressed={!!on} onClick={() => toggle(on ? on.id : v.id)}>
          {tr(p.name)}, {tr(v.pack)}
        </button>
      })}
    </div>
    {!found.loading && !found.error && found.data?.items.length === 0 && <p className="muted" role="status">{t('compare.none')}</p>}
    <State loading={found.loading && !found.data} error={found.error} onRetry={found.reload} />

    {ids.length > 0 && <div className="cmp-bar"><small className="muted" aria-live="polite">{t('compare.selected', { n: ids.length })}</small>
      <button className="btn" onClick={() => setIds([])}>{t('compare.clear')}</button></div>}
    <State loading={ids.length > 0 && loaded.loading} error={loaded.error} onRetry={loaded.reload} />

    {data && items.length > 0 && <>
      {items.length < 2 && <p className="muted" role="status">{t('compare.pickMore')}</p>}
      <div className="table-scroll cmp-wrap" tabIndex={0}>
        <table className="cmp-table">
          <thead><tr><td />
            {items.map((i, n) => {
              const fam = data.fams[n]
              return <th scope="col" key={i.product_id}>
                <button className="cmp-remove" aria-label={t('compare.remove', { name: tr(i.family.name) })} onClick={() => toggle(i.product_id)}>×</button>
                <Thumb src={i.family.image} className="sm" />
                <Link to={`/product/${i.product_id}`} className="cmp-title"><b>{tr(i.family.name)}</b></Link>
                <label className="sr-only" htmlFor={`pack-${i.product_id}`}>{t('compare.pack')}</label>
                <select id={`pack-${i.product_id}`} value={i.product_id} onChange={e => swap(i.product_id, e.target.value)}>
                  {(fam?.variants ?? []).map(v => <option key={v.id} value={v.id} disabled={v.id !== i.product_id && ids.includes(v.id)}>{tr(v.pack)}</option>)}
                </select>
              </th>
            })}
          </tr></thead>
          <tbody>
            <tr><th scope="row">{t('compare.row.price')}</th>{items.map(i => cell('price', i, <b>{money(i.min_price)}</b>))}</tr>
            <tr><th scope="row">{t('compare.row.unit')}</th>{items.map(i => cell('unit_price', i, i.unit_price ? <b>{money(i.unit_price.value)} / {unit(i.unit_price.unit)}</b> : '—'))}</tr>
            <tr><th scope="row">{t('compare.row.store')}</th>{items.map(i => <td key={i.product_id}>{i.cheapest_store.name}<small> · {tr(i.cheapest_store.city)}</small></td>)}</tr>
            <tr><th scope="row">{t('compare.row.stores')}</th>{items.map(i => <td key={i.product_id}>{i.offers_count}</td>)}</tr>
            <tr><th scope="row">{t('compare.row.spread')}</th>{items.map(i => cell('spread', i, `${i.spread_pct}%`))}</tr>
            <tr><th scope="row">{t('compare.row.quality')}</th>{items.map(i => cell('quality', i, `${i.family.quality_score} / 100`))}</tr>
            <tr><th scope="row">{t('compare.row.promo')}</th>{items.map(i => <td key={i.product_id}>{t('compare.promo', { real: i.verdicts.real, fake: i.verdicts.fake })}</td>)}</tr>
          </tbody>
        </table>
      </div>
      {items.length > 1 && !data.cmp.same_category && <p className="muted" role="note">{t('compare.notSameCat')}</p>}
      {items.length > 1 && data.cmp.same_category && !data.cmp.comparable_units && <p className="muted" role="note">{t('compare.notUnits')}</p>}
    </>}
  </>
}
