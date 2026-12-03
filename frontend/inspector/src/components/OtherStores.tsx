import { useEffect, useMemo, useState } from "react";
import { fetchConsumerProductOffers } from "../api/client";
import type { ConsumerProductOffer, InspectorCase } from "../api/types";
import type { Lang, TranslationDict } from "../i18n/translations";
import { formatCurrency, formatPercent } from "../i18n/useI18n";

interface OtherStoresProps {
  selectedCase: InspectorCase;
  lang: Lang;
  t: TranslationDict;
}

type FetchStatus = "idle" | "loading" | "ready" | "error";

function formatSignedCurrency(delta: number, lang: Lang): string {
  const absFormatted = formatCurrency(Math.abs(delta), lang);
  if (delta > 0) return `+${absFormatted}`;
  if (delta < 0) return `-${absFormatted}`;
  return formatCurrency(0, lang);
}

function formatRating(offer: ConsumerProductOffer, lang: Lang): string {
  const raw =
    typeof offer.rating === "number" && Number.isFinite(offer.rating)
      ? offer.rating
      : typeof offer.store?.rating === "number" && Number.isFinite(offer.store.rating)
        ? offer.store.rating
        : null;
  if (raw == null) return "—";
  const fixed = raw.toFixed(1);
  return lang === "ru" ? fixed.replace(".", ",") : fixed;
}

function getPromoMeta(
  verdict: ConsumerProductOffer["promo_verdict"],
  t: TranslationDict,
): { label: string; cls: string } | null {
  if (verdict === "real") {
    return { label: t.otherStores.promoReal, cls: "fp-promo-pill--real" };
  }
  if (verdict === "suspicious") {
    return { label: t.otherStores.promoSuspicious, cls: "fp-promo-pill--suspicious" };
  }
  if (verdict === "fake") {
    return { label: t.otherStores.promoFake, cls: "fp-promo-pill--fake" };
  }
  return null;
}

export function OtherStores({ selectedCase, lang, t }: OtherStoresProps) {
  const [status, setStatus] = useState<FetchStatus>(selectedCase.productId ? "loading" : "idle");
  const [offers, setOffers] = useState<ConsumerProductOffer[] | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const productId = selectedCase.productId;

  useEffect(() => {
    if (!productId) {
      setStatus("idle");
      setOffers(null);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setStatus("loading");
    setOffers(null);

    void fetchConsumerProductOffers(productId, controller.signal)
      .then((res) => {
        if (cancelled || controller.signal.aborted) return;
        setOffers(Array.isArray(res?.offers) ? res.offers : []);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (
          cancelled ||
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setStatus("error");
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [productId, retryTick]);

  const sortedOffers = useMemo(() => {
    if (!offers) return [];
    return [...offers].sort((a, b) => {
      const ap = Number.isFinite(a.price) ? a.price : Number.POSITIVE_INFINITY;
      const bp = Number.isFinite(b.price) ? b.price : Number.POSITIVE_INFINITY;
      if (ap !== bp) return ap - bp;
      return (a.store?.name || "").localeCompare(b.store?.name || "");
    });
  }, [offers]);

  const minPrice = useMemo(() => {
    let best: number | null = null;
    for (const o of sortedOffers) {
      if (Number.isFinite(o.price) && (best == null || o.price < best)) {
        best = o.price;
      }
    }
    return best;
  }, [sortedOffers]);

  const casePrice = useMemo(() => {
    if (selectedCase.currentPrice != null && Number.isFinite(selectedCase.currentPrice)) {
      return selectedCase.currentPrice;
    }
    const matching = sortedOffers.find((o) => o.store?.id === selectedCase.storeId);
    return matching && Number.isFinite(matching.price) ? matching.price : null;
  }, [selectedCase.currentPrice, selectedCase.storeId, sortedOffers]);

  return (
    <section className="fp-other-stores" aria-label={t.otherStores.sectionTag}>
      <div className="fp-section-bar fp-other-stores-bar">
        <div>
          <p className="fp-section-tag">{t.otherStores.sectionTag}</p>
          <h3 className="fp-other-stores-heading">{t.otherStores.heading}</h3>
        </div>
        {status === "ready" && sortedOffers.length > 0 && (
          <span className="fp-section-tag">
            {sortedOffers.length} {t.catalog.offersCountLabel}
          </span>
        )}
      </div>

      {!productId && (
        <p className="fp-other-stores-state" role="status">
          {t.otherStores.noProduct}
        </p>
      )}

      {productId && status === "loading" && (
        <p className="fp-other-stores-state" role="status">
          {t.otherStores.loading}
        </p>
      )}

      {productId && status === "error" && (
        <div className="fp-other-stores-state fp-other-stores-state--error" role="alert">
          <span>{t.otherStores.error}</span>
          <button
            type="button"
            className="fp-btn fp-btn-secondary fp-other-stores-retry"
            onClick={() => setRetryTick((n) => n + 1)}
          >
            {t.otherStores.retry}
          </button>
        </div>
      )}

      {productId && status === "ready" && sortedOffers.length === 0 && (
        <p className="fp-other-stores-state" role="status">
          {t.otherStores.empty}
        </p>
      )}

      {productId && status === "ready" && sortedOffers.length > 0 && (
        <div className="fp-other-stores-table-wrap">
          <table className="fp-table fp-other-stores-table">
            <thead>
              <tr>
                <th scope="col">{t.otherStores.storeCol}</th>
                <th scope="col" className="fp-num">
                  {t.otherStores.priceCol}
                </th>
                <th scope="col" className="fp-num">
                  {t.otherStores.diffCol}
                </th>
                <th scope="col">{t.otherStores.promoCol}</th>
                <th scope="col" className="fp-num">
                  {t.otherStores.ratingCol}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedOffers.map((offer) => {
                const isLowest =
                  minPrice != null && Number.isFinite(offer.price) && offer.price === minPrice;
                const isCaseStore = Boolean(
                  selectedCase.storeId && offer.store?.id === selectedCase.storeId,
                );
                const rowClasses = [
                  isCaseStore ? "fp-other-stores-row--current" : "",
                  isLowest ? "fp-other-stores-row--lowest" : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                const validDelta =
                  casePrice != null &&
                  Number.isFinite(casePrice) &&
                  casePrice > 0 &&
                  Number.isFinite(offer.price);
                const deltaUzs = validDelta ? Math.round(offer.price - casePrice) : null;
                const deltaPct = validDelta ? ((offer.price - casePrice) / casePrice) * 100 : null;
                const deltaCls =
                  deltaUzs == null
                    ? ""
                    : deltaUzs < 0
                      ? "fp-delta--lower"
                      : deltaUzs > 0
                        ? "fp-delta--higher"
                        : "fp-delta--zero";

                const promo = getPromoMeta(offer.promo_verdict, t);

                return (
                  <tr
                    key={offer.offer_id || offer.store?.id || offer.store?.name}
                    className={rowClasses || undefined}
                  >
                    <td>
                      <div className="fp-other-store-cell">
                        <span className="fp-other-store-name">{offer.store?.name || "—"}</span>
                        {(isCaseStore || isLowest) && (
                          <span className="fp-other-badges">
                            {isCaseStore && (
                              <span className="fp-other-badge fp-other-badge--current">
                                {t.otherStores.currentStoreBadge}
                              </span>
                            )}
                            {isLowest && (
                              <span className="fp-other-badge fp-other-badge--lowest">
                                {t.otherStores.lowestBadge}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="fp-num">{formatCurrency(offer.price, lang)}</td>
                    <td className={`fp-num ${deltaCls}`}>
                      {deltaUzs != null && deltaPct != null
                        ? `${formatSignedCurrency(deltaUzs, lang)} (${formatPercent(deltaPct, lang, true)})`
                        : "—"}
                    </td>
                    <td>
                      {promo ? (
                        <span className={`fp-promo-pill ${promo.cls}`}>{promo.label}</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="fp-num">{formatRating(offer, lang)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
