import { useEffect, useState } from "react";
import { pickLocalized, type DemoMeta, type DemoProduct, type InspectorCase } from "../api/types";
import { resolveEntityName } from "../api/entities";
import { type Lang, type TranslationDict } from "../i18n/translations";
import { formatCurrency } from "../i18n/useI18n";
import { PriceHistoryChart } from "./PriceHistoryChart";

interface ProductCatalogViewProps {
  product: DemoProduct;
  meta: DemoMeta;
  linkedCases: InspectorCase[];
  loadingDetail: boolean;
  onSelectCase: (caseId: string) => void;
  onBackToCases: () => void;
  lang: Lang;
  t: TranslationDict;
}

export function ProductCatalogView({
  product,
  meta,
  linkedCases,
  loadingDetail,
  onSelectCase,
  onBackToCases,
  lang,
  t,
}: ProductCatalogViewProps) {
  const sortedOffers = [...product.offers].sort((a, b) => a.price - b.price);
  const [activeStoreId, setActiveStoreId] = useState<string>(sortedOffers[0]?.store_id ?? "");

  useEffect(() => {
    setActiveStoreId(sortedOffers[0]?.store_id ?? "");
  }, [product.id]);

  const activeOffer =
    sortedOffers.find((o) => o.store_id === activeStoreId) ?? sortedOffers[0];

  const locName = pickLocalized(product.name_i18n, product.name, lang);
  const locPack = pickLocalized(product.pack_i18n, product.pack, lang);
  const locCategory = pickLocalized(product.category_i18n, product.category, lang);

  const syntheticDossier: InspectorCase = {
    id: `catalog-${product.id}`,
    kind: "NORMAL",
    severity: "NORMAL",
    productId: product.id,
    productName: locName,
    pack: locPack || null,
    storeId: activeOffer?.store_id ?? "",
    storeName: activeOffer
      ? resolveEntityName(activeOffer.store_id, activeOffer.store_name, meta)
      : "—",
    summary: "",
    history: activeOffer?.history ?? [],
    currentPrice: activeOffer?.price ?? null,
    claimedOldPrice: null,
    preDiscountMin: null,
    preDiscountMinAt: null,
    discountStartedAt: null,
    windowDays: meta.history_days || 30,
    termsLabel: t.sections.chartPaymentTerm,
    coverageDays: activeOffer?.history?.length ? meta.history_days || 30 : null,
    coverageReason: null,
    evidenceRows: [],
    noticeId: null,
    reviewDecision: null,
    pdfUrl: null,
    source: product.source || meta.source || "demo",
  };

  const hasCases = linkedCases.length > 0;

  return (
    <article className="fp-panel-reveal" aria-labelledby="fp-catalog-heading">
      <section className="fp-case-header">
        <div className="fp-case-title-block">
          <p className="fp-eyebrow fp-eyebrow--normal">{t.catalog.eyebrow}</p>
          <h1 id="fp-catalog-heading" className="fp-case-title">
            {locName}
          </h1>
          <p className="fp-case-subtitle">
            {[locPack, locCategory, `${product.offers.length} ${t.catalog.offersCountLabel}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <aside
          className={`fp-status-box fp-status-box--${hasCases ? "signal" : "normal"}`}
          aria-label={t.statusLabels.boxTitle}
        >
          <p className="fp-status-label">{t.statusLabels.boxTitle}</p>
          <div className={`fp-status-value fp-status-value--${hasCases ? "signal" : "normal"}`}>
            <span className="fp-status-dot" aria-hidden="true" />
            <span>
              {hasCases
                ? `${linkedCases.length} ${t.queue.countLabel}`
                : t.catalog.noCasesBadge}
            </span>
          </div>
        </aside>
      </section>

      <div className="fp-workspace">
        <section className="fp-col-chart" aria-label={t.sections.chartTag}>
          <div className="fp-section-bar">
            <h2 className="fp-section-tag">
              {t.sections.chartTag} · {syntheticDossier.storeName}
            </h2>
            <span className="fp-section-tag">
              {meta.history_days || 30} {t.sections.chartMetaPrefix} · {t.sections.chartPaymentTerm}
            </span>
          </div>
          {loadingDetail && (!activeOffer?.history || activeOffer.history.length < 2) ? (
            <p className="fp-footer-note">{t.catalog.loadingDetail}</p>
          ) : (
            <PriceHistoryChart dossier={syntheticDossier} lang={lang} t={t} />
          )}
        </section>

        <aside className="fp-col-right" aria-label={t.catalog.offersHeading}>
          <div>
            <p className="fp-section-tag">{t.catalog.offersHeading}</p>
            <p className="fp-footer-note" style={{ marginBottom: "14px" }}>
              {hasCases ? t.catalog.relatedCasesHeading : t.catalog.noCasesDetail}
            </p>

            {hasCases && (
              <div className="fp-sender-list" style={{ marginBottom: "16px" }}>
                {linkedCases.map((c) => {
                  const km = t.caseKinds[c.kind] ?? { title: c.kind };
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className="fp-sender-item"
                      onClick={() => onSelectCase(c.id)}
                    >
                      <span className="fp-sender-name">
                        {km.title} — {c.storeName}
                      </span>
                      <span className="fp-sender-meta">
                        {c.id} · {t.statuses[c.severity] || c.severity}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="fp-table-wrap">
              <table className="fp-table">
                <thead>
                  <tr>
                    <th>{t.catalog.storeCol}</th>
                    <th className="num">{t.catalog.priceCol}</th>
                    <th className="num">{t.catalog.unitPriceCol}</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedOffers.map((o) => {
                    const sName = resolveEntityName(o.store_id, o.store_name, meta);
                    const isSelected = o.store_id === activeOffer?.store_id;
                    return (
                      <tr
                        key={o.store_id}
                        onClick={() => setActiveStoreId(o.store_id)}
                        className={isSelected ? "is-selected-row" : undefined}
                        style={{ cursor: "pointer" }}
                      >
                        <td>{sName}</td>
                        <td className="num">{formatCurrency(o.price, lang)}</td>
                        <td className="num">{formatCurrency(o.unit_price, lang)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="fp-decision-block">
            <a
              href={`/app/product/${encodeURIComponent(product.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="fp-pdf-link"
            >
              {t.catalog.openInConsumer}
            </a>
            <button
              type="button"
              className="fp-btn fp-btn-secondary"
              style={{ marginTop: "12px", width: "100%" }}
              onClick={onBackToCases}
            >
              {t.catalog.backToCases}
            </button>
          </div>
        </aside>
      </div>
    </article>
  );
}
