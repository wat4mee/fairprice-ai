import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReducedMotion } from './motion'
import type { HistorySeries } from '../types'
import { useI18n } from '../i18n'

export default function PriceChart({ s }: { s: HistorySeries }) {
  const { t, money, lang } = useI18n()
  const reduced = useReducedMotion()
  const scale = new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 })
  const date = new Intl.DateTimeFormat(lang, { month: '2-digit', day: '2-digit', timeZone: 'UTC' })
  const formatDay = (day: string) => date.format(new Date(day))
  const promoPeriods: { start: string; end: string }[] = []
  s.points.forEach((point, i) => {
    if (point.old_price == null) return
    if (i === 0 || s.points[i - 1].old_price == null) promoPeriods.push({ start: point.date, end: point.date })
    else promoPeriods[promoPeriods.length - 1].end = point.date
  })
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart accessibilityLayer title={t('product.history')} data={s.points} margin={{ top: 16, right: 14, left: 0, bottom: 3 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#dce9fb" />
          <XAxis dataKey="date" minTickGap={18} tick={{ fontSize: 12, fill: '#455870' }} tickFormatter={formatDay} />
          <YAxis domain={['auto', 'auto']} width={58} tick={{ fontSize: 12, fill: '#455870' }} tickFormatter={v => scale.format(v)} />
          <Tooltip isAnimationActive={!reduced} formatter={(value: number) => money(value)} labelFormatter={label => formatDay(String(label))} />
          {promoPeriods.map(({ start, end }) => <ReferenceArea key={start} className="promo-area" x1={start} x2={end} fill="#c7dfff" fillOpacity={.7} />)}
          <ReferenceLine y={s.min_30d} stroke="#284e83" strokeDasharray="2 4" />
          <Line isAnimationActive={!reduced} animationDuration={700} animationBegin={0} type="linear" dataKey="price" name={t('chart.price')} stroke="#2563eb" strokeWidth={2.5} dot={false} />
          <Line isAnimationActive={!reduced} animationDuration={700} animationBegin={0} type="stepAfter" dataKey="old_price" name={t('chart.old')} stroke="#56687f" strokeWidth={1.7} strokeDasharray="7 4" dot={{ r: 2 }} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
      <ul className="chart-key" aria-label={t('chart.legend')}>
        <li><i aria-hidden />{t('chart.price')}</li><li><i className="previous" aria-hidden />{t('chart.old')}</li>
        <li><i className="minimum" aria-hidden />{t('chart.min30')} · {money(s.min_30d)}</li>
        {promoPeriods.length > 0 && <li><i className="promo" aria-hidden />{t('chart.promo')}</li>}
      </ul>
      <details><summary>{t('ins.table')}</summary><div className="table-scroll" tabIndex={0}><table>
        <caption className="sr-only">{s.store.name} · {t('product.history')}</caption>
        <thead><tr><th scope="col">{t('ins.date')}</th><th scope="col">{t('chart.price')}</th><th scope="col">{t('chart.old')}</th></tr></thead>
        <tbody>{s.points.map(point => <tr key={point.date}><th scope="row"><time dateTime={point.date}>{formatDay(point.date)}</time></th><td>{money(point.price)}</td><td>{point.old_price == null ? '—' : money(point.old_price)}</td></tr>)}</tbody>
      </table></div></details>
    </div>
  )
}
