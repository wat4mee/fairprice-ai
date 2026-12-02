import { useEffect, useState } from 'react'
import type { Verdict } from '../types'

// Загрузка данных с состояниями loading/error
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let off = false
    setLoading(true); setError(null)
    fn().then((d) => !off && setData(d)).catch((e) => !off && setError(String(e.message || e))).finally(() => !off && setLoading(false))
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return { data, error, loading }
}

export function State({ loading, error, empty }: { loading: boolean; error: string | null; empty?: boolean }) {
  if (loading) return <p className="state"><span className="spin" /> Yuklanmoqda…</p>
  if (error) return <p className="state err">Xatolik: {error}. Server ishlayaptimi? Qayta urinib ko'ring.</p>
  if (empty) return <p className="state">Hech narsa topilmadi. Boshqa so'z bilan urinib ko'ring.</p>
  return null
}

const VERDICT: Record<Exclude<Verdict, 'none'>, { cls: string; icon: string; text: string }> = {
  real: { cls: 'real', icon: '✓', text: 'Haqiqiy chegirma: tekshirildi' },
  suspicious: { cls: 'susp', icon: '!', text: "Chegirmani o'zingiz tekshirib ko'ring" },
  fake: { cls: 'fake', icon: '✕', text: 'Shubhali chegirma: avval narx oshirilgan' },
}
export function VerdictBadge({ v }: { v: Verdict }) {
  if (v === 'none') return null
  const x = VERDICT[v]
  return <span className={`vb ${x.cls}`}><i>{x.icon}</i>{x.text}</span>
}
