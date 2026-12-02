import { Link } from 'react-router-dom'
import { getOffers } from '../api'
import { useI18n } from '../i18n'
import type { Deal } from '../types'
import { Thumb, useAsync } from './ui'
import Icon from './Icon'

export default function PricePreview({ deal }: { deal: Deal }) {
  const { t, tr, money } = useI18n()
  const state = useAsync(() => getOffers(deal.product.id), [deal.product.id])
  const offers = state.data?.offers.slice(0, 3) ?? (state.error ? [{offer_id: deal.offer_id, store: deal.store, price: deal.price}] : [])
  const max = Math.max(...offers.map(o => o.price), 1)
  return <div className="price-stage">
    <div className="stage-orbit orbit-one" aria-hidden /><div className="stage-orbit orbit-two" aria-hidden />
    <div className="preview-badge"><Icon name="shield" size={17} />{t('home.evidence')}</div>
    <Link className="price-preview" to={`/product/${deal.product.id}`}>
      <div className="preview-top"><span className="eyebrow">{t('home.preview')}</span><span className="preview-arrow"><Icon name="arrow" /></span></div>
      <div className="preview-product"><Thumb src={deal.family.image} priority /><div><strong>{tr(deal.family.name)}</strong><small>{tr(deal.product.pack)}</small></div></div>
      <div className="preview-offers">
        {state.loading ? <div className="preview-loading shimmer" aria-hidden /> : offers.map((o, i) => <div className="preview-offer" key={o.offer_id}>
          <div><span>{o.store.name}</span><b>{money(o.price)}</b></div>
          <span className="preview-track" aria-hidden><i style={{ width: `${100 * o.price / max}%`, animationDelay: `${i * 90}ms` }} /></span>
        </div>)}
      </div>
      <div className="preview-bottom"><span className="badge b-ok"><i className="dot" />{t('deal.checked', { pct: deal.discount_pct })}</span><small>{t('home.previewHint')}</small></div>
    </Link>
    <div className="preview-foot"><Icon name="chart" size={16} /><span>{t('home.previewFoot')}</span></div>
  </div>
}
