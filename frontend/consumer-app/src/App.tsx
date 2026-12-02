import { Link, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Results from './pages/Results'
import ProductPage from './pages/ProductPage'
import Compare from './pages/Compare'
import { DEMO_ID } from './format'
import { useI18n } from './i18n'
import { LangSwitch } from './components/ui'

export default function App() {
  const { t } = useI18n()
  return (
    <>
      {/* Баннер на каждой странице: данные синтетические */}
      <div className="demo-banner">{t('demo.banner')}</div>
      <header className="top">
        <Link to="/" className="logo">Fair<b>Price</b></Link>
        <nav>
          <Link to="/compare">{t('nav.compare')}</Link>
          <Link to={`/product/${DEMO_ID}`} className="tour">{t('nav.demo')}</Link>
          <LangSwitch />
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Results />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="*" element={<p className="state">{t('page.notfound')} <Link to="/">{t('page.home')}</Link></p>} />
        </Routes>
      </main>
    </>
  )
}
