import { useEffect, useRef, useState } from 'react'
import { pollSeller, type SellerStore } from '../../../shared/seller'
import { sellerApi } from '../api/seller'
import type { InspectorBundle } from '../api/client'
import { resolveEntityName } from '../api/entities'
import type { Lang, TranslationDict } from '../i18n/translations'
import SellerStoreChat from './SellerStoreChat'

export default function SellerStores({ bundle, lang, t }: { bundle: InspectorBundle; lang: Lang; t: TranslationDict }) {
  const [stores, setStores] = useState<SellerStore[]>([]), [failed, setFailed] = useState(false)
  const [selectedId, setSelectedId] = useState(''), [retry, setRetry] = useState(0)
  const trigger = useRef<HTMLButtonElement | null>(null)
  useEffect(() => pollSeller(signal => sellerApi.stores(signal), data => { setStores(data); setFailed(false) }, () => setFailed(true)), [retry])
  const { meta, products, violations } = bundle
  const offerCount: Record<string, number> = {}, violCount: Record<string, number> = {}
  products.forEach(product => product.offers.forEach(offer => { offerCount[offer.store_id] = (offerCount[offer.store_id] ?? 0) + 1 }))
  violations.forEach(violation => { violCount[violation.store_id] = (violCount[violation.store_id] ?? 0) + 1 })
  const portal = new Map(stores.map(store => [store.store_id, store]))
  const rows = new Map(meta.stores.map(store => [store.id, { id: store.id, name: resolveEntityName(store.id, store.name, meta), factor: store.factor }]))
  stores.forEach(store => rows.set(store.store_id, { id: store.store_id, name: store.store_name, factor: rows.get(store.store_id)?.factor }))
  const selected = portal.get(selectedId)
  function close() { setSelectedId(''); trigger.current?.focus() }
  return <section className="fp-tab-section fp-panel-reveal" aria-labelledby="fp-stores-title">
    <p className="fp-eyebrow fp-eyebrow--normal">{t.stores.eyebrow}</p><h1 id="fp-stores-title" className="fp-case-title">{t.stores.title}</h1>
    <p className="fp-case-subtitle">{t.stores.subtitle}</p>
    {failed && <div className="fp-seller-alert" role="status"><p>{t.seller.unavailable}</p><button className="fp-seller-button" onClick={() => setRetry(n => n + 1)}>{t.seller.retry}</button></div>}
    <p className="fp-seller-note" id="fp-seller-table-hint">{t.seller.tableHint}</p>
    <div className="fp-table-wrap" tabIndex={0} role="region" aria-label={t.seller.table} aria-describedby="fp-seller-table-hint">
      <table className="fp-table fp-seller-table"><thead><tr>
        <th scope="col">{t.stores.storeCol}</th><th scope="col" className="num">{t.stores.offersCol}</th>
        <th scope="col" className="num">{t.stores.violationsCol}</th><th scope="col" className="num">{t.stores.factorCol}</th>
        <th scope="col" className="num">{t.seller.commission}</th><th scope="col">{t.seller.chat}</th>
      </tr></thead><tbody>{[...rows.values()].map(store => {
        const seller = portal.get(store.id)
        return <tr key={store.id}><th scope="row">{store.name}{seller && <span className="fp-seller-tag">{t.seller.portal}</span>}</th>
          <td className="num">{seller?.offers ?? offerCount[store.id] ?? 0}</td><td className="num">{violCount[store.id] ?? 0}</td>
          <td className="num">{store.factor != null ? `${store.factor.toFixed(2)}×` : '—'}</td>
          <td className="num">{seller ? `${seller.commission_pct}%` : '—'}</td>
          <td>{seller ? <button className="fp-seller-button" aria-pressed={selectedId === store.id} aria-label={`${t.seller.openChat}: ${store.name}`}
            onClick={event => { trigger.current = event.currentTarget; setSelectedId(store.id) }}>{t.seller.openChat}</button> : '—'}</td>
        </tr>
      })}</tbody></table>
    </div>
    {selected && <SellerStoreChat key={selected.store_id} store={selected} t={t.seller} lang={lang} onClose={close} />}
  </section>
}
