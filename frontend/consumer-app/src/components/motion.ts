import { useEffect, useState } from 'react'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

// Наблюдатель не меняет раскладку и отключается при reduced-motion; без JS всё видно.
export function usePageReveal(path: string) {
  const reduced = useReducedMotion()
  useEffect(() => {
    const root = document.getElementById('content')
    if (!root || reduced || !('IntersectionObserver' in window)) return
    const seen = new WeakSet<Element>()
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view')
        observer.unobserve(entry.target)
      }
    }), { rootMargin: '0px 0px -20px 0px', threshold: 0.06 })
    const scan = () => root.querySelectorAll('.grid > .card, .ins-grid > section, .cmp > article, .chart, .quality, .strip').forEach(el => {
      if (seen.has(el)) return
      seen.add(el); el.classList.add('reveal-ready'); observer.observe(el)
    })
    const mutation = new MutationObserver(scan)
    mutation.observe(root, { childList: true, subtree: true })
    const focus = (e: FocusEvent) => {
      const el = (e.target as HTMLElement).closest('.reveal-ready')
      if (el) { el.classList.add('in-view'); observer.unobserve(el) }
    }
    root.addEventListener('focusin', focus)
    scan()
    return () => {
      observer.disconnect(); mutation.disconnect(); root.removeEventListener('focusin', focus)
      root.querySelectorAll('.reveal-ready').forEach(el => el.classList.remove('reveal-ready', 'in-view'))
    }
  }, [path, reduced])
}

export function useCountUp(value: number | undefined) {
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (value == null || reduced) return
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / 600)
      setShown(Math.round(value * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, reduced])
  return value == null ? null : reduced ? value : shown
}
