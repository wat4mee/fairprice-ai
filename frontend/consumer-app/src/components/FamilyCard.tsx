import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import type { SearchItem } from '../types'
import { Thumb } from './ui'
import Icon from './Icon'
import { toggleCompare, useCompareList } from '../compareList'

// Карточка семьи товаров (название + бренд, внутри — фасовки): общая для главной и результатов поиска
export default function FamilyCard({ p }: { p: SearchItem }) {
  const { t, tr, money } = useI18n()
  const list = useCompareList()
  const picked = p.variants.find(v => list.includes(v.id))
  return (
    <div className="fam-wrap">
    <Link to={`/product/${p.id}`} className="card fam">
      <div className="card-media"><Thumb src={p.image} alt="" /><span className="card-arrow"><Icon name="arrow" size={17} /></span></div>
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
    <button type="button" className={`fam-compare${picked ? ' on' : ''}`} aria-pressed={!!picked}
      onClick={() => toggleCompare((picked ?? p.variants[0]).id)}>{picked ? `✓ ${t('compare.added')}` : `+ ${t('compare.add')}`}</button>
    </div>
  )
}
