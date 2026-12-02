import { useEffect, useState, type CSSProperties } from 'react'
import { useLocation } from 'react-router-dom'
import { useReducedMotion } from './motion'

const DURATION_MS = 900

export default function DashboardIntro() {
  const { pathname } = useLocation()
  const reduced = useReducedMotion()
  // Проверяем только начальный маршрут: переход на главную внутри SPA не повторяет заставку.
  const [visible, setVisible] = useState(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    return pathname === '/' && navigation?.type === 'reload' && !reduced
  })

  useEffect(() => {
    if (!visible) return
    if (pathname !== '/' || reduced) {
      setVisible(false)
      return
    }
    const dismiss = () => setVisible(false)
    // Таймер страхует animationend; ввод и фокус немедленно открывают страницу.
    const timer = window.setTimeout(dismiss, DURATION_MS)
    window.addEventListener('keydown', dismiss)
    window.addEventListener('pointerdown', dismiss)
    window.addEventListener('focusin', dismiss)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', dismiss)
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('focusin', dismiss)
    }
  }, [visible, pathname, reduced])

  if (!visible || pathname !== '/' || reduced) return null
  return <div className="dashboard-intro" aria-hidden="true"
    style={{ '--intro-duration': `${DURATION_MS}ms` } as CSSProperties}
    onAnimationEnd={event => {
      if (event.target === event.currentTarget) setVisible(false)
    }}>
    <div className="dashboard-intro-halo" />
    <div className="dashboard-intro-brand">
      <span className="dashboard-intro-wordmark">FairPrice<i /></span>
      <span className="dashboard-intro-trace" />
    </div>
  </div>
}
