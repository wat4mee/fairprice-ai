import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { HistorySeries } from '../types'
import { som } from '../format'

// График 60 дней: цена, линия «30 kunlik minimum», зона аксии (с первого дня old_price)
export default function PriceChart({ s }: { s: HistorySeries }) {
  const data = s.points.map((p) => ({ ...p, d: p.date.slice(5) }))
  const promo = data.find((p) => p.old_price != null)
  const last = data[data.length - 1]
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="d" interval={9} tick={{ fontSize: 11 }} />
          <YAxis domain={['auto', 'auto']} width={52} tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
          <Tooltip formatter={(v: number) => som(v)} labelFormatter={(l) => `Sana: ${l}`} />
          {promo && <ReferenceArea x1={promo.d} x2={last.d} fill="#fde68a" fillOpacity={0.35} label={{ value: 'Aksiya', fontSize: 11, position: 'insideTop' }} />}
          <ReferenceLine y={s.min_30d} stroke="#16a34a" strokeDasharray="5 4" label={{ value: '30 kunlik minimum', fontSize: 11, fill: '#16a34a', position: 'insideBottomRight' }} />
          <Line type="monotone" dataKey="price" name="Narx" stroke="#2563eb" strokeWidth={2} dot={false} />
          <Line type="stepAfter" dataKey="old_price" name="Chizilgan narx" stroke="#dc2626" strokeWidth={1.5} strokeDasharray="4 3" dot={false} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
      <p className="muted">Ko'k — haqiqiy narx. Qizil punktir — do'kon ko'rsatgan eski narx. Sariq zona — aksiya davri.</p>
    </div>
  )
}
