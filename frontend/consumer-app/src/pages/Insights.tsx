import { Link } from 'react-router-dom'
import { useId } from 'react'
import { getInsights, getUnitStats } from '../api'
import { State, useAsync } from '../components/ui'
import { useI18n } from '../i18n'
import type { Key } from '../locales/uz'
import type { InsightsData, Section } from '../types'
import Icon from '../components/Icon'

const categories = ['food', 'electronics', 'medicine'] as const
const colors = ['#2864c3', '#496478', '#518aa9']

function Trend({ data }: { data: InsightsData['trend'] }) {
  const { t } = useI18n()
  const label = useId()
  if (!data.length) return null
  const values = data.flatMap(d => categories.map(c => d[c]))
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values)
  const y = (v: number) => 105 - 90 * (v - lo) / (hi - lo || 1)
  return <>
    <svg viewBox="0 0 400 132" role="img" aria-labelledby={label}>
      <title id={label}>{t('ins.trend')}</title>
      {[lo, hi].map((v, i) => <g key={i}><line x1="44" x2="388" y1={y(v)} y2={y(v)} stroke="#dce9fb" /><text x="0" y={y(v)+3}>{v.toFixed(1)}%</text></g>)}
      {categories.map((c, n) => <polyline key={c} fill="none" stroke={colors[n]} strokeWidth="2.4" strokeDasharray={['', '6 3', '2 3'][n]}
        points={data.map((d,i) => `${44+344*i/Math.max(1,data.length-1)},${y(d[c])}`).join(' ')} />)}
      <text x="44" y="127">{data[0].date}</text><text x="388" y="127" textAnchor="end">{data[data.length-1].date}</text>
    </svg>
    <div className="trend-key">{categories.map((c, i) => <span key={c} style={{borderColor: colors[i]}}>{t(`cat.${c}`)}</span>)}</div>
    <details><summary>{t('ins.table')}</summary><div className="table-scroll" tabIndex={0}><table><thead><tr><th scope="col">{t('ins.date')}</th>{categories.map(c => <th scope="col" key={c}>{t(`cat.${c}`)}</th>)}</tr></thead><tbody>
      {data.map(d => <tr key={d.date}><th scope="row">{d.date}</th>{categories.map(c => <td key={c}>{d[c]}%</td>)}</tr>)}
    </tbody></table></div></details>
  </>
}

function Bars({ items, suffix = '' }: { items: {label: string; value: number}[]; suffix?: string }) {
  const max = Math.max(...items.map(r => r.value), 1)
  return <ul className="bars">{items.map(r => <li key={r.label}>
    <span>{r.label}</span><b>{r.value}{suffix}</b><i aria-hidden style={{width: `${100*r.value/max}%`}} />
  </li>)}</ul>
}

export default function Insights() {
  const { t, tr, lang } = useI18n()
  const state = useAsync(getInsights, [])
  const units = useAsync(getUnitStats, []).data
  const d = state.data
  if (!d) return <><h1>{t('ins.title')}</h1><State {...state} onRetry={state.reload} /></>
  const note = (section: Section) => <p className="chart-note">{tr(d.narratives[section].text)}</p>
  const ai = Object.values(d.narratives).filter(r => r.sources[lang] === 'gemini').length
  return <>
    <div className="page-heading"><span><Icon name="chart" size={24} /></span><h1>{t('ins.title')}</h1></div><p className="source-line">{t(ai === 0 ? 'ins.template' : ai === Object.keys(d.narratives).length ? 'ins.ai' : 'ins.mixed')}</p>
    <div className="ins-grid">
      <section><h2>{t('ins.price_index')}</h2>
        <Bars items={d.price_index.map(r => ({label: `${t(`cat.${r.category}` as Key)} · ${t(`shop.${r.type}` as Key)}`, value:r.index}))} />
        {note('price_index')}</section>
      <section><h2>{t('ins.trend')}</h2><Trend data={d.trend} />{note('trend')}</section>
      <section><h2>{t('ins.store_risk')}</h2><Bars items={d.store_risk.slice(0,5).map(r => ({label:r.name,value:r.share_pct}))} suffix="%" />
        {note('store_risk')}<details><summary>{t('ins.table')}</summary><div className="table-scroll" tabIndex={0}><table><thead><tr>{['rank','store','signals','offers','share'].map(k => <th scope="col" key={k}>{t(`ins.${k}` as Key)}</th>)}</tr></thead>
          <tbody>{d.store_risk.map(r => <tr key={r.store_id}><td>{r.rank}</td><th scope="row">{r.name}</th><td>{r.signals}</td><td>{r.offers}</td><td>{r.share_pct}%</td></tr>)}</tbody></table></div></details></section>
      <section><h2>{t('ins.kinds')}</h2><Bars items={d.kinds.map(r => ({label:t(`kind.${r.code}` as Key),value:r.count}))} />{note('kinds')}</section>
      <section><h2>{t('ins.commissions')}</h2><div className="table-scroll" tabIndex={0}><table><thead><tr><th scope="col">{t('ins.store')}</th><th scope="col">{t('ins.first')}</th><th scope="col">{t('ins.last')}</th></tr></thead>
        <tbody>{d.commissions.map(r => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.history[0].rate}%</td><td>{r.history[r.history.length-1].rate}%</td></tr>)}</tbody></table></div>{note('commissions')}</section>
      <section><h2>{t('drivers.title')}</h2><p>{t('drivers.summary', {n:d.drivers_summary.observed})}</p>
        <ul className="driver-links">{d.drivers_summary.examples.map(r => {
          const [pid,sid] = r.offer_id.split('|')
          return <li key={r.offer_id}><Link to={`/product/${pid}?store=${sid}`}>{tr(r.product)} · {tr(r.pack)} · {r.store} (+{r.change_pct}%)</Link></li>
        })}</ul>
        <small>{t('drivers.caution')}</small></section>
    </div>
    {units && <section className="quality"><h2>{t('units.title')}</h2>
      <Bars items={(['kg', 'L', 'dona', 'pack'] as const).map(u => ({label: t(`units.${u}` as Key), value: units.units[u]}))} />
      <p className="chart-note">{t('units.note', {n: units.ai.classified, m: units.ai.rejected + units.ai.missing})}</p>
      <details><summary>{t('ins.table')}</summary><div className="table-scroll" tabIndex={0}><table><thead><tr><th scope="col">{t('ins.method')}</th>{(['kg', 'L', 'dona', 'pack'] as const).map(u => <th scope="col" key={u}>{t(`units.${u}` as Key)}</th>)}</tr></thead>
        <tbody>{Object.entries(units.by_category).map(([c, v]) => <tr key={c}><th scope="row">{t(`cat.${c}` as Key)}</th>{(['kg', 'L', 'dona', 'pack'] as const).map(u => <td key={u}>{v[u]}</td>)}</tr>)}</tbody></table></div></details>
      <small>{t('units.examples')}: {(['kg', 'L', 'dona', 'pack'] as const).map(u => `${t(`units.${u}` as Key)}: ${units.examples[u].slice(0, 3).map(x => tr(x)).join(', ')}`).join(' · ')}</small>
    </section>}
    {d.matching && <section className="quality"><h2>{t('ins.quality')}</h2><p>{t('ins.eval', {n:d.matching.examples,g:d.matching.groups})}</p><div className="table-scroll" tabIndex={0}>
      <table><thead><tr><th scope="col">{t('ins.method')}</th><th scope="col">{t('ins.precision')}</th><th scope="col">{t('ins.recall')}</th><th scope="col">F1</th><th scope="col">{t('ins.coverage')}</th></tr></thead><tbody>
        {d.matching.metrics.map(r => <tr key={r.method}><th scope="row">{r.method}</th>{r.status === 'measured' ? [r.precision,r.recall,r.f1,r.coverage].map((v,i) => <td key={i}>{v?.toFixed(3)}</td>) : <td colSpan={4}>{t('ins.unmeasured')}</td>}</tr>)}
      </tbody></table></div></section>}
  </>
}
