import { Link, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Results from './pages/Results'
import ProductPage from './pages/ProductPage'
import Compare from './pages/Compare'
import { DEMO_ID } from './format'
import { DEMO_NOTE } from './api'

export default function App() {
  return (
    <>
      {/* Баннер на каждой странице: данные синтетические */}
      <div className="demo-banner">{DEMO_NOTE}</div>
      <header className="top">
        <Link to="/" className="logo">Fair<b>Price</b></Link>
        <nav>
          <Link to="/compare">Taqqoslash</Link>
          <Link to={`/product/${DEMO_ID}`} className="tour">Demo: shokolad →</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Results />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="*" element={<p className="state">Sahifa topilmadi. <Link to="/">Bosh sahifa</Link></p>} />
        </Routes>
      </main>
    </>
  )
}
