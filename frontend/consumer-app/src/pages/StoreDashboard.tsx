import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AddProductAiModal, { type ModalDraftSubmission } from '../components/AddProductAiModal'
import {
  COMMISSION_EFFECTIVE_DATE,
  COMMISSION_NEXT_RATE,
  INITIAL_SHOWCASE_NOTIFICATIONS,
  INITIAL_SHOWCASE_PRODUCTS,
  SESSION_STORAGE_KEY,
  SHOWCASE_STORE_NAME,
  computeShowcaseMetrics,
  type ShowcaseNotification,
  type ShowcasePeriod,
  type ShowcaseProduct,
} from '../sellerShowcaseData'
import { useI18n } from '../i18n'

type DashboardTab = 'overview' | 'products' | 'sales' | 'commissions' | 'notifications'
type SalesFilter = 'all' | 'with_sales' | 'no_sales'

interface StoredSessionState {
  sessionProducts: ShowcaseProduct[]
  editedOverrides: Record<string, Partial<ShowcaseProduct>>
  readNoticeIds: string[]
}

function loadSessionState(): StoredSessionState {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return { sessionProducts: [], editedOverrides: {}, readNoticeIds: [] }
    const parsed = JSON.parse(raw) as Partial<StoredSessionState>
    return {
      sessionProducts: Array.isArray(parsed.sessionProducts) ? parsed.sessionProducts : [],
      editedOverrides: parsed.editedOverrides && typeof parsed.editedOverrides === 'object' ? parsed.editedOverrides : {},
      readNoticeIds: Array.isArray(parsed.readNoticeIds) ? parsed.readNoticeIds : [],
    }
  } catch {
    return { sessionProducts: [], editedOverrides: {}, readNoticeIds: [] }
  }
}

export default function StoreDashboard() {
  const { t, lang, money } = useI18n()
  const [tab, setTab] = useState<DashboardTab>('overview')
  const [period, setPeriod] = useState<ShowcasePeriod>('30d')
  const [salesFilter, setSalesFilter] = useState<SalesFilter>('all')
  const [sessionState, setSessionState] = useState<StoredSessionState>(loadSessionState)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<ShowcaseProduct | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [activeBucketIdx, setActiveBucketIdx] = useState<number | null>(null)
  const addBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    try {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionState))
    } catch {
      // Ignore unavailable storage
    }
  }, [sessionState])

  const products = useMemo<ShowcaseProduct[]>(() => {
    const base = INITIAL_SHOWCASE_PRODUCTS.map((p) => {
      const ov = sessionState.editedOverrides[p.id]
      return ov ? { ...p, ...ov } : p
    })
    return [...sessionState.sessionProducts, ...base]
  }, [sessionState])

  const metrics = useMemo(
    () => computeShowcaseMetrics(products, period, lang),
    [products, period, lang],
  )

  const filteredRows = useMemo(() => {
    if (salesFilter === 'with_sales') return metrics.rows.filter((r) => r.sold > 0)
    if (salesFilter === 'no_sales') return metrics.rows.filter((r) => r.sold === 0)
    return metrics.rows
  }, [metrics.rows, salesFilter])

  const notifications = useMemo<ShowcaseNotification[]>(
    () =>
      INITIAL_SHOWCASE_NOTIFICATIONS.map((n) => ({
        ...n,
        read: sessionState.readNoticeIds.includes(n.id),
      })),
    [sessionState.readNoticeIds],
  )
  const unreadCount = notifications.filter((n) => !n.read).length

  const hasSessionChanges =
    sessionState.sessionProducts.length > 0 ||
    Object.keys(sessionState.editedOverrides).length > 0 ||
    sessionState.readNoticeIds.length > 0

  const handleModalSubmit = (sub: ModalDraftSubmission) => {
    setSessionState((prev) => {
      const existingSession = prev.sessionProducts.find((p) => p.id === sub.id)
      if (sub.id && existingSession) {
        const updated = prev.sessionProducts.map((p) =>
          p.id === sub.id
            ? {
                ...p,
                name: { uz: sub.name, ru: sub.name, en: sub.name },
                pack: { uz: sub.pack, ru: sub.pack, en: sub.pack },
                category: sub.category,
                price: sub.price,
                stock: sub.stock,
                previewImageUrl: sub.previewImageUrl ?? p.previewImageUrl,
                status: sub.mode,
              }
            : p,
        )
        return { ...prev, sessionProducts: updated }
      }
      const nextProduct: ShowcaseProduct = {
        id: sub.id || `session_${Date.now()}`,
        name: { uz: sub.name, ru: sub.name, en: sub.name },
        pack: { uz: sub.pack, ru: sub.pack, en: sub.pack },
        category: sub.category,
        price: sub.price,
        stock: sub.stock,
        salesBuckets: [0, 0, 0, 0, 0, 0],
        status: sub.mode,
        sessionOnly: true,
        previewImageUrl: sub.previewImageUrl,
      }
      return {
        ...prev,
        sessionProducts: [nextProduct, ...prev.sessionProducts],
      }
    })
    setModalOpen(false)
    setEditingProduct(null)
    setToast(sub.mode === 'draft' ? t('sd.ai.draftSavedToast') : t('sd.ai.publishedToast'))
  }

  const publishDraftNow = (productId: string) => {
    setSessionState((prev) => ({
      ...prev,
      sessionProducts: prev.sessionProducts.map((p) =>
        p.id === productId ? { ...p, status: 'published_session' } : p,
      ),
    }))
    setToast(t('sd.ai.publishedToast'))
  }

  const resetSession = () => {
    setSessionState({ sessionProducts: [], editedOverrides: {}, readNoticeIds: [] })
    setToast(null)
  }

  const maxBucketRevenue = Math.max(...metrics.series.map((b) => b.revenue), 1)
  const chartW = 540
  const chartH = 176
  const padL = 34
  const padR = 34
  const padT = 18
  const padB = 34
  const plotW = chartW - padL - padR
  const plotH = chartH - padT - padB
  const points = metrics.series.map((b, idx) => {
    const x =
      metrics.series.length > 1
        ? padL + (idx / (metrics.series.length - 1)) * plotW
        : padL + plotW / 2
    const y = padT + plotH - (b.revenue / maxBucketRevenue) * plotH
    return { ...b, idx, x, y }
  })
  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const areaPoints = points.length
    ? `${points[0].x.toFixed(1)},${padT + plotH} ${polylinePoints} ${points[points.length - 1].x.toFixed(1)},${padT + plotH}`
    : ''
  const selectedPoint =
    activeBucketIdx != null && points[activeBucketIdx]
      ? points[activeBucketIdx]
      : points[points.length - 1]

  const navItems: { id: DashboardTab; labelKey: string; badge?: number }[] = [
    { id: 'overview', labelKey: 'sd.nav.overview' },
    { id: 'products', labelKey: 'sd.nav.products' },
    { id: 'sales', labelKey: 'sd.nav.sales' },
    { id: 'commissions', labelKey: 'sd.nav.commissions' },
    { id: 'notifications', labelKey: 'sd.nav.notifications', badge: unreadCount },
  ]

  const renderProductTable = (rowsToShow = filteredRows, showFilter = true) => (
    <section className="sd-card" aria-labelledby="sd-products-heading">
      <div className="sd-card-head">
        <div>
          <h2 id="sd-products-heading">{t('sd.table.title')}</h2>
          <p className="sd-muted">{t('sd.table.subtitle', { total: rowsToShow.length })}</p>
        </div>
        {showFilter && (
          <div className="sd-filter-group" role="group" aria-label={t('sd.table.title')}>
            {(
              [
                ['all', 'sd.filter.all'],
                ['with_sales', 'sd.filter.withSales'],
                ['no_sales', 'sd.filter.noSales'],
              ] as const
            ).map(([key, labelKey]) => (
              <button
                key={key}
                type="button"
                className={`sd-filter-btn ${salesFilter === key ? 'is-active' : ''}`}
                aria-pressed={salesFilter === key}
                onClick={() => setSalesFilter(key)}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>
        )}
      </div>

      {rowsToShow.length === 0 ? (
        <p className="sd-empty">{t('sd.table.empty')}</p>
      ) : (
        <div className="sd-table-wrap">
          <table className="sd-table">
            <thead>
              <tr>
                <th>{t('sd.col.product')}</th>
                <th className="num">{t('sd.col.price')}</th>
                <th className="num">{t('sd.col.sold')}</th>
                <th className="num">{t('sd.col.turnover')}</th>
                <th>{t('sd.col.status')}</th>
                <th>{t('sd.col.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rowsToShow.map(({ product, sold, revenue }) => (
                <tr key={product.id}>
                  <td>
                    <div className="sd-prod-cell">
                      {product.previewImageUrl && (
                        <img
                          src={product.previewImageUrl}
                          alt=""
                          className="sd-table-thumb"
                        />
                      )}
                      <div>
                        <strong className="sd-prod-title">{product.name[lang]}</strong>
                        <span className="sd-prod-meta">
                          {product.pack[lang]} · {t(`cat.${product.category}`)} · {product.stock}{' '}
                          {t('sd.kpi.unitsSuffix')}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="num">{money(product.price)}</td>
                  <td className="num">
                    {sold} {t('sd.kpi.unitsSuffix')}
                  </td>
                  <td className="num">{money(revenue)}</td>
                  <td>
                    <span className={`sd-status sd-status--${product.status}`}>
                      {t(`sd.status.${product.status}`)}
                    </span>
                  </td>
                  <td>
                    {product.sessionOnly ? (
                      <div className="sd-row-actions">
                        <button
                          type="button"
                          className="sd-row-btn"
                          onClick={() => {
                            setEditingProduct(product)
                            setModalOpen(true)
                          }}
                        >
                          {t('sd.action.edit')}
                        </button>
                        {product.status === 'draft' && (
                          <button
                            type="button"
                            className="sd-row-btn sd-row-btn--accent"
                            onClick={() => publishDraftNow(product.id)}
                          >
                            {t('sd.action.publish')}
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="sd-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )

  return (
    <div className="sd-shell">
      <aside className="sd-sidebar" aria-label={t('sd.nav.label')}>
        <div className="sd-store-card">
          <span className="sd-eyebrow">{t('sd.brandEyebrow')}</span>
          <strong className="sd-store-name">{SHOWCASE_STORE_NAME}</strong>
          <span className="sd-store-badge">{t('sd.showcaseBadge')}</span>
        </div>

        <nav className="sd-side-nav" aria-label={t('sd.nav.label')}>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sd-side-btn ${tab === item.id ? 'is-active' : ''}`}
              aria-current={tab === item.id ? 'page' : undefined}
              onClick={() => setTab(item.id)}
            >
              <span>{t(item.labelKey as never)}</span>
              {item.badge != null && item.badge > 0 && (
                <span className="sd-badge-count">{item.badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sd-side-links">
          <Link className="sd-side-link" to="/">
            ← {t('sd.backToStorefront')}
          </Link>
          <Link className="sd-side-link" to="/seller">
            {t('sd.toCsvImport')}
          </Link>
        </div>
      </aside>

      <div className="sd-main">
        <div className="sd-topbar">
          <div>
            <h1 className="sd-h1">{t('sd.title')}</h1>
            <p className="sd-session-line">{t('sd.sessionNotice')}</p>
          </div>
          <div className="sd-topbar-controls">
            <div className="sd-period-group" role="group" aria-label={t('sd.period.label')}>
              {(['30d', '15d', '10d'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`sd-period-btn ${period === p ? 'is-active' : ''}`}
                  aria-pressed={period === p}
                  onClick={() => setPeriod(p)}
                >
                  {t(`sd.period.${p}`)}
                </button>
              ))}
            </div>
            <button
              ref={addBtnRef}
              type="button"
              className="sd-btn-primary"
              onClick={() => {
                setEditingProduct(null)
                setModalOpen(true)
              }}
            >
              + {t('sd.addAiCta')}
            </button>
          </div>
        </div>

        {toast && (
          <div className="sd-toast" role="status">
            <span>{toast}</span>
            {hasSessionChanges && (
              <button type="button" className="sd-toast-reset" onClick={resetSession}>
                {t('sd.resetSession')}
              </button>
            )}
          </div>
        )}

        {tab === 'overview' && (
          <>
            <div className="sd-kpi-grid">
              <div className="sd-kpi-card">
                <span className="sd-kpi-label">{t('sd.kpi.turnover')}</span>
                <strong className="sd-kpi-value">{money(metrics.turnover)}</strong>
              </div>
              <div className="sd-kpi-card">
                <span className="sd-kpi-label">{t('sd.kpi.units')}</span>
                <strong className="sd-kpi-value">
                  {metrics.unitsSold} {t('sd.kpi.unitsSuffix')}
                </strong>
              </div>
              <div className="sd-kpi-card">
                <span className="sd-kpi-label">{t('sd.kpi.commission')}</span>
                <strong className="sd-kpi-value">{money(metrics.commission)}</strong>
              </div>
              <div className="sd-kpi-card sd-kpi-card--net">
                <span className="sd-kpi-label">{t('sd.kpi.afterCommission')}</span>
                <strong className="sd-kpi-value">{money(metrics.afterCommission)}</strong>
                <small className="sd-kpi-sub">{t('sd.kpi.afterNote')}</small>
              </div>
            </div>

            <div className="sd-analytics-grid">
              <section className="sd-card sd-chart-card" aria-label={t('sd.chart.ariaLabel')}>
                <div className="sd-card-head">
                  <div>
                    <h2>{t('sd.chart.title')}</h2>
                    <p className="sd-muted">{t('sd.chart.subtitle')}</p>
                  </div>
                  {selectedPoint && (
                    <span className="sd-chart-readout">
                      {t('sd.chart.readout', {
                        label: selectedPoint.label,
                        revenue: money(selectedPoint.revenue),
                        units: selectedPoint.units,
                      })}
                    </span>
                  )}
                </div>

                <svg
                  className="sd-chart-svg"
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  role="img"
                  aria-label={t('sd.chart.ariaLabel')}
                >
                  {[0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = padT + plotH - frac * plotH
                    return (
                      <line
                        key={frac}
                        x1={padL}
                        x2={chartW - padR}
                        y1={y}
                        y2={y}
                        stroke="#e5edf9"
                        strokeDasharray="3 4"
                      />
                    )
                  })}
                  {areaPoints && <polygon points={areaPoints} fill="rgba(37, 99, 235, 0.08)" />}
                  {polylinePoints && (
                    <polyline
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={polylinePoints}
                    />
                  )}
                  {points.map((pt) => (
                    <g key={pt.idx}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={selectedPoint?.idx === pt.idx ? 5.5 : 4}
                        fill={selectedPoint?.idx === pt.idx ? '#0b1b33' : '#2563eb'}
                        stroke="#ffffff"
                        strokeWidth="2"
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={() => setActiveBucketIdx(pt.idx)}
                        onClick={() => setActiveBucketIdx(pt.idx)}
                      />
                      <text
                        x={pt.x}
                        y={chartH - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fill="#5b6b82"
                      >
                        {pt.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </section>

              <section className="sd-card sd-comm-tile">
                <span className="sd-eyebrow">{t('sd.commTile.eyebrow')}</span>
                <div className="sd-comm-rate">
                  <span>8%</span>
                  <span aria-hidden="true">→</span>
                  <strong>{Math.round(COMMISSION_NEXT_RATE * 100)}%</strong>
                </div>
                <p className="sd-comm-line">{t('sd.commTile.current', { rate: 8 })}</p>
                <p className="sd-comm-line">
                  {t('sd.commTile.effective', { date: COMMISSION_EFFECTIVE_DATE[lang] })}
                </p>
                <p className="sd-muted">{t('sd.commTile.note')}</p>
                <button
                  type="button"
                  className="sd-link-btn"
                  onClick={() => setTab('commissions')}
                >
                  {t('sd.commTile.openTab')} →
                </button>
              </section>
            </div>

            {renderProductTable(filteredRows, true)}
          </>
        )}

        {tab === 'products' && renderProductTable(filteredRows, true)}

        {tab === 'sales' && (
          <section className="sd-card">
            <div className="sd-card-head">
              <div>
                <h2>{t('sd.sales.title')}</h2>
                <p className="sd-muted">{t('sd.sales.subtitle')}</p>
              </div>
            </div>
            <div className="sd-table-wrap">
              <table className="sd-table">
                <thead>
                  <tr>
                    <th>{t('sd.period.label')}</th>
                    <th className="num">{t('sd.kpi.units')}</th>
                    <th className="num">{t('sd.kpi.turnover')}</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.series.map((b) => (
                    <tr key={b.label}>
                      <td>{b.label}</td>
                      <td className="num">
                        {b.units} {t('sd.kpi.unitsSuffix')}
                      </td>
                      <td className="num">{money(b.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'commissions' && (
          <section className="sd-card">
            <div className="sd-card-head">
              <div>
                <h2>{t('sd.commissions.title')}</h2>
                <p className="sd-muted">{t('sd.commissions.subtitle')}</p>
              </div>
            </div>
            <div className="sd-kpi-grid sd-kpi-grid--two">
              <div className="sd-kpi-card">
                <span className="sd-kpi-label">{t('sd.kpi.commission')}</span>
                <strong className="sd-kpi-value">{money(metrics.commission)}</strong>
              </div>
              <div className="sd-kpi-card">
                <span className="sd-kpi-label">{t('sd.kpi.afterCommission')}</span>
                <strong className="sd-kpi-value">{money(metrics.afterCommission)}</strong>
              </div>
            </div>
          </section>
        )}

        {tab === 'notifications' && (
          <section className="sd-card">
            <div className="sd-card-head">
              <div>
                <h2>{t('sd.notifications.title')}</h2>
              </div>
            </div>
            <ul className="sd-notice-list">
              {notifications.map((n) => (
                <li key={n.id} className={`sd-notice-item ${n.read ? 'is-read' : ''}`}>
                  <div className="sd-notice-top">
                    <span className="sd-muted">{n.date[lang]}</span>
                    {n.read ? (
                      <span className="sd-status sd-status--active">{t('sd.notifications.readBadge')}</span>
                    ) : (
                      <button
                        type="button"
                        className="sd-row-btn"
                        onClick={() =>
                          setSessionState((prev) => ({
                            ...prev,
                            readNoticeIds: [...prev.readNoticeIds, n.id],
                          }))
                        }
                      >
                        {t('sd.notifications.markRead')}
                      </button>
                    )}
                  </div>
                  <strong>{n.title[lang]}</strong>
                  <p className="sd-muted">{n.body[lang]}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <AddProductAiModal
        open={modalOpen}
        products={products}
        editingProduct={editingProduct}
        triggerRef={addBtnRef}
        onClose={() => {
          setModalOpen(false)
          setEditingProduct(null)
        }}
        onSubmit={handleModalSubmit}
      />
    </div>
  )
}
