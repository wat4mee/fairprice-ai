import { Link, Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Results from './pages/Results'
import ProductPage from './pages/ProductPage'
import Compare from './pages/Compare'
import { DEMO_ID } from './format'
import { useI18n } from './i18n'
import { ErrorBoundary, LangSwitch } from './components/ui'
import { useEffect } from 'react'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => window.scrollTo(0, 0), [pathname])
  return null
}

export default function App() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  return (
    <>
      <ScrollTop />
      {/* Полоса на каждой странице: данные синтетические */}
      <div className="demo-banner"><i className="dot" aria-hidden />{t('demo.banner')}</div>
      <header className="top">
        <div className="wrap bar">
          <Link to="/" className="logo">FairPrice</Link>
          <nav aria-label="Main">
            <Link to="/compare" aria-current={pathname === '/compare' ? 'page' : undefined}>{t('nav.compare')}</Link>
            <Link to={`/product/${DEMO_ID}`} className="accent">{t('nav.demo')}</Link>
            <LangSwitch />
          </nav>
        </div>
      </header>
      <main className="wrap">
        <ErrorBoundary key={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<Results />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="*" element={<div className="state"><p>{t('page.notfound')}</p><Link className="btn" to="/">{t('page.home')}</Link></div>} />
          </Routes>
        </ErrorBoundary>
      </main>
      <footer className="foot wrap"><small>{t('footer.note')}</small></footer>
    </>
  )
}
