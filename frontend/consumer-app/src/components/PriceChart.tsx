import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReducedMotion } from './motion'
import type { HistorySeries } from '../types'
import { useI18n } from '../i18n'

// График 30 дней: цена, линия «минимум за 30 дней», зона акции (с первого дня old_price)
export default function PriceChart({ s }: { s: HistorySeries }) {
  const { t, money } = useI18n()
  const reduced = useReducedMotion()
  const data = s.points.map((p) => ({ ...p, d: p.date.slice(5) }))
  const promo = data.find((p) => p.old_price != null)
  const last = data[data.length - 1]
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart accessibilityLayer data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="d" interval={6} tick={{ fontSize: 11, fill: '#455870' }} />
          <YAxis domain={['auto', 'auto']} width={52} tick={{ fontSize: 11, fill: '#455870' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
          <Tooltip formatter={(v: number) => money(v)} labelFormatter={(l) => t('chart.date', { d: String(l) })} />
          {promo && <ReferenceArea className="promo-area" x1={promo.d} x2={last.d} fill="#fde68a" fillOpacity={0.35} label={{ value: t('chart.promo'), fontSize: 11, position: 'insideTop' }} />}
          <ReferenceLine y={s.min_30d} stroke="#16a34a" strokeDasharray="5 4" label={{ value: t('chart.min30'), fontSize: 11, fill: '#126241', position: 'insideBottomRight' }} />
          <Line isAnimationActive={!reduced} animationDuration={700} animationBegin={0} type="monotone" dataKey="price" name={t('chart.price')} stroke="#2563eb" strokeWidth={2} dot={false} />
          <Line isAnimationActive={!reduced} animationDuration={700} animationBegin={0} type="stepAfter" dataKey="old_price" name={t('chart.old')} stroke="#dc2626" strokeWidth={1.5} strokeDasharray="4 3" dot={{ r: 3 }} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
      <p className="muted">{t('chart.legend')}</p>
    </div>
  )
}
