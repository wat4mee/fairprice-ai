import { useState } from 'react'
import { getDrivers } from '../api'
import { useI18n } from '../i18n'
import type { Key } from '../locales/uz'
import type { Store } from '../types'
import { State, useAsync } from './ui'

function Evidence({ product, store }: { product: string; store: Store }) {
  const { t, tr, money, lang } = useI18n()
  const result = useAsync(() => getDrivers(product, store.id), [product, store.id])
  const row = result.data
  return <>
    <State {...result} onRetry={result.reload} />
    {row && <>
      <p><b>{store.name}</b> · {t('ins.synthetic')}</p>
      {row.observed_at && <p>{new Date(row.observed_at).toLocaleString(lang, { timeZone: 'UTC' })} UTC · {money(row.old_price!)} → {money(row.new_price!)} (+{row.change_pct}%)</p>}
      <p>{tr(row.text)}</p>
      {row.status === 'observed' && <>
        <ul>{row.factors.map(f => <li key={f.code}>{t(`factor.${f.code}` as Key)} · {f.share_pct ? f.share_pct + '%' : t('drivers.marker')}</li>)}</ul>
        <p><b>{t('drivers.left')} · {row.unexplained_pct}%</b></p>
        <small>{t('drivers.caution')}</small>
      </>}
    </>}
  </>
}

export default function DriversPanel(props: { product: string; store: Store }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  return <details className="driver-panel" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>{t('drivers.title')}</summary>{open && <Evidence {...props} />}
  </details>
}
