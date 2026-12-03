import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useCompareList } from '../compareList'
import { useBasket } from '../basketList'
import { useI18n } from '../i18n'
import Icon from './Icon'
import { LangSwitch } from './ui'
import './Header.css'

const COMPACT_QUERY = '(max-width: 1100px)'

export default function Header() {
  const { t } = useI18n()
  const { pathname, search } = useLocation()
  const compareCount = useCompareList().length
  const basketCount = useBasket().length
  const [compact, setCompact] = useState(() => window.matchMedia?.(COMPACT_QUERY).matches ?? false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [workspacesOpen, setWorkspacesOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const workspace = useRef<HTMLDivElement>(null)
  const workspaceButton = useRef<HTMLButtonElement>(null)
  const inWorkspace = pathname === '/seller' || pathname === '/store-dashboard'

  useEffect(() => {
    const query = window.matchMedia?.(COMPACT_QUERY)
    if (!query) return
    const resize = () => { setCompact(query.matches); setMenuOpen(false); setWorkspacesOpen(false) }
    query.addEventListener('change', resize)
    return () => query.removeEventListener('change', resize)
  }, [])

  useEffect(() => { setMenuOpen(false); setWorkspacesOpen(false) }, [pathname, search])

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setMenuOpen(false)
      if (!workspace.current?.contains(event.target as Node)) setWorkspacesOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  const links = [
    { to: '/', label: t('nav.home'), icon: 'home', active: pathname === '/' },
    { to: '/search', label: t('nav.catalog'), icon: 'grid', active: pathname === '/search' || pathname.startsWith('/product/') },
    { to: '/compare', label: t('nav.compare'), icon: 'compare', active: pathname === '/compare' },
    { to: '/insights', label: t('ins.title'), icon: 'chart', active: pathname === '/insights' },
  ] as const

  return <header className="site-header" ref={header}
    onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) {
        setMenuOpen(false)
        setWorkspacesOpen(false)
      }
    }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (workspacesOpen) {
        setWorkspacesOpen(false)
        workspaceButton.current?.focus()
      } else if (menuOpen) {
        setMenuOpen(false)
        menuButton.current?.focus()
      } else return
      event.preventDefault()
    }}>
    <div className="header-capsule">
      <div className="header-identity">
        <Link to="/" className="header-brand" aria-label={`FairPrice · ${t('nav.home')}`}
          onClick={event => { if (pathname === '/') { event.preventDefault(); window.location.reload() } }}>
          <span className="header-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none"><path d="M8 23V9h15M8 15h11" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /><path d="m17 23 3 3 6-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <span className="header-wordmark">Fair<span>Price</span><small>{t('home.evidence')}</small></span>
        </Link>
        <LangSwitch />
      </div>

      <button type="button" ref={menuButton} className="header-menu-toggle" hidden={!compact}
        aria-expanded={menuOpen} aria-controls="header-navigation" aria-label={t(menuOpen ? 'nav.closeMenu' : 'nav.openMenu')}
        onClick={() => { setMenuOpen(!menuOpen); setWorkspacesOpen(false) }}>
        <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
      </button>

      <div id="header-navigation" className="header-panel" hidden={compact && !menuOpen}>
        <nav className="header-main-nav" aria-label={t('nav.main')}>
          {links.map(link => <Link key={link.to} to={link.to} className="header-nav-link"
            aria-current={link.active ? (link.to === '/search' && pathname.startsWith('/product/') ? 'location' : 'page') : undefined}
            onClick={() => { setMenuOpen(false); setWorkspacesOpen(false) }}>
            <Icon name={link.icon} size={20} /><span>{link.label}</span>
            {link.to === '/compare' && compareCount > 0 && <span className="header-compare-count" aria-label={t('compare.count', { n: compareCount })}>{compareCount}</span>}
          </Link>)}
        </nav>

        <div className="header-actions">
          <Link to="/basket" className="header-quick-link" title={t('basket.title')}
            aria-label={`${t('basket.open')}${basketCount ? ` · ${t('basket.count', { n: basketCount })}` : ''}`}
            aria-current={pathname === '/basket' ? 'page' : undefined}>
            <Icon name="basket" size={21} /><span className="header-quick-label">{t('basket.title')}</span>
            {basketCount > 0 && <span className="header-basket-count" aria-hidden="true">{basketCount}</span>}
          </Link>
          <div className="header-workspace" ref={workspace}
            onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setWorkspacesOpen(false) }}>
            <button type="button" className="header-workspace-button" ref={workspaceButton}
              aria-expanded={workspacesOpen} aria-controls="header-workspaces" data-active={inWorkspace || undefined}
              onClick={() => setWorkspacesOpen(!workspacesOpen)}>
              <Icon name="store" size={19} /><span>{t('nav.workspaces')}</span><Icon name="chevron" size={16} />
            </button>
            <nav id="header-workspaces" className="header-workspace-panel" aria-label={t('nav.workspaces')} hidden={!workspacesOpen}>
              <p className="header-panel-caption">{t('nav.workspaceHint')}</p>
              <Link to="/seller" aria-current={pathname === '/seller' ? 'page' : undefined}>
                <span className="header-link-icon"><Icon name="upload" /></span>
                <span><strong>{t('nav.seller')}</strong><small>{t('nav.sellerHint')}</small></span><Icon name="arrow" size={16} />
              </Link>
              <Link to="/store-dashboard" aria-current={pathname === '/store-dashboard' ? 'page' : undefined}>
                <span className="header-link-icon"><Icon name="store" /></span>
                <span><strong>{t('nav.storeDashboard')}</strong><small>{t('nav.storeHint')}</small></span><Icon name="arrow" size={16} />
              </Link>
              <a href="/regulator/">
                <span className="header-link-icon"><Icon name="shield" /></span>
                <span><strong>{t('nav.inspector')}</strong><small>{t('nav.inspectorHint')}</small></span><Icon name="arrow" size={16} />
              </a>
            </nav>
          </div>
        </div>
      </div>
    </div>
  </header>
}
