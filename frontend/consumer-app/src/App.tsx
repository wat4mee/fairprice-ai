import { Link, Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Results from './pages/Results'
import ProductPage from './pages/ProductPage'
import Compare from './pages/Compare'
import { useI18n } from './i18n'
import { ErrorBoundary, LangSwitch } from './components/ui'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { State } from './components/ui'

import { useCompareList } from './compareList'
import { useBasket } from './basketList'
import Assistant from './components/Assistant'
import type { AssistantContext } from './types'
import { usePageReveal } from './components/motion'
import DashboardIntro from './components/DashboardIntro'

const Basket = lazy(() => import('./pages/Basket'))
const Seller = lazy(() => import('./pages/Seller'))
const StoreDashboard = lazy(() => import('./pages/StoreDashboard'))
const Insights = lazy(() => import('./pages/Insights'))

function ScrollTop() {
  const { pathname } = useLocation()
  const previous = useRef(pathname)
  useEffect(() => {
    if (previous.current !== pathname) {
      document.getElementById('content')?.focus({ preventScroll: true })
      previous.current = pathname
    }
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  const { t } = useI18n()
  const compareCount = useCompareList().length
  const basketCount = useBasket().length
  const [context, setContext] = useState<AssistantContext>()
  const { pathname } = useLocation()
  usePageReveal(pathname)
  return (
    <>
      <DashboardIntro />
      <ScrollTop />
      <a href="#content" className="skip">{t('nav.skip')}</a>
      {/* Полоса на каждой странице: данные синтетические */}
      <div className="demo-banner"><i className="dot" aria-hidden />{t('demo.banner')}</div>
      <header className="top">
        <div className="wrap bar">
          <Link to="/" className="logo" aria-current={pathname === '/' ? 'page' : undefined}
            onClick={event => { if (pathname === '/') { event.preventDefault(); window.location.reload() } }}>FairPrice</Link>
          <nav aria-label={t('nav.main')}>
            <Link to="/insights" aria-current={pathname === '/insights' ? 'page' : undefined}>{t('ins.title')}</Link>
            <Link to="/compare" aria-current={pathname === '/compare' ? 'page' : undefined}>{t('nav.compare')}{compareCount > 0 && <span className="cmp-count" aria-label={t('compare.count', { n: compareCount })}>{compareCount}</span>}</Link>
            <Link to="/basket" aria-current={pathname === '/basket' ? 'page' : undefined}>{t('nav.basket')}{basketCount > 0 && <span className="cmp-count" aria-label={t('basket.count', { n: basketCount })}>{basketCount}</span>}</Link>
            <Link className="nav-seller" to="/seller" aria-current={pathname === '/seller' ? 'page' : undefined}>{t('nav.seller')}</Link>
            <Link className="btn nav-store-dashboard" to="/store-dashboard" aria-current={pathname === '/store-dashboard' ? 'page' : undefined}>{t('nav.storeDashboard')}</Link>
            <a className="btn pri nav-cta" href="/regulator/">{t('nav.inspector')}</a>
          </nav>
          <LangSwitch />
        </div>
      </header>
      <main key={pathname} className="wrap" id="content" tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<Results />} />
            <Route path="/product/:id" element={<ProductPage onSelection={setContext} />} />
            <Route path="/insights" element={<Suspense fallback={<State loading error={null} />}><Insights /></Suspense>} />
            <Route path="/seller" element={<Suspense fallback={<State loading error={null} />}><Seller /></Suspense>} />
            <Route path="/store-dashboard" element={<Suspense fallback={<State loading error={null} />}><StoreDashboard /></Suspense>} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/basket" element={<Suspense fallback={<State loading error={null} />}><Basket /></Suspense>} />
            <Route path="*" element={<div className="state"><p>{t('page.notfound')}</p><Link className="btn" to="/">{t('page.home')}</Link></div>} />
          </Routes>
        </ErrorBoundary>
      </main>
      {pathname !== '/seller' && pathname !== '/store-dashboard' && <Assistant context={context} />}
      <footer className="foot wrap"><small>{t('footer.note')}</small></footer>
    </>
  )
}
