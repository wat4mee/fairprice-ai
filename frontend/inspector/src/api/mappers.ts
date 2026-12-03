import { displayUzbek } from '../../../shared/uzbek';
import type { InspectorBundle } from "./client";
import { resolveEntityName } from "./entities";
import {
  pickLocalized,
  type DemoOffer,
  type DemoProduct,
  type DemoViolation,
  type EvidenceRow,
  type InspectorCase,
  type LangCode,
} from "./types";

function asNumber(val: unknown): number | null {
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

function asString(val: unknown): string | null {
  return typeof val === "string" && val.trim() ? val : null;
}

function buildEvidenceRows(
  v: DemoViolation,
  offer: DemoOffer | undefined,
  windowDays: number,
): EvidenceRow[] {
  const ev = v.evidence || {};
  const rows: EvidenceRow[] = [];

  if (v.kind === "FAKE_DISCOUNT") {
    if (offer?.price != null) {
      rows.push({
        key: "promoPrice",
        labelKey: "promoPrice",
        valueType: "currency",
        numericValue: offer.price,
      });
    }
    const startAt = asString(ev.discount_started_at);
    if (startAt) {
      rows.push({
        key: "promoStartDate",
        labelKey: "promoStartDate",
        valueType: "date",
        dateValue: startAt,
      });
    }
    const claimed = asNumber(ev.claimed_old_price) ?? offer?.old_price ?? null;
    if (claimed != null) {
      rows.push({
        key: "claimedOldPrice",
        labelKey: "claimedOldPrice",
        valueType: "currency",
        numericValue: claimed,
      });
    }
    const min30 = asNumber(ev.pre_discount_min);
    if (min30 != null) {
      rows.push({
        key: "min30Days",
        labelKey: "min30Days",
        valueType: "currency",
        numericValue: min30,
      });
    }
    return rows;
  }

  if (v.kind === "NO_NOTICE_INCREASE" || v.kind === "NOTICE_TOO_LATE") {
    const oldP = asNumber(ev.old_price);
    const newP = asNumber(ev.new_price);
    const pct = asNumber(ev.increase_pct);
    const obsAt = asString(ev.observed_at);
    const leadH = asNumber(ev.lead_hours);
    if (oldP != null) {
      rows.push({ key: "oldPrice", labelKey: "oldPrice", valueType: "currency", numericValue: oldP });
    }
    if (newP != null) {
      rows.push({ key: "newPrice", labelKey: "newPrice", valueType: "currency", numericValue: newP });
    }
    if (pct != null) {
      rows.push({ key: "increasePct", labelKey: "increasePct", valueType: "percent", numericValue: pct });
    }
    if (obsAt) {
      rows.push({ key: "observedAt", labelKey: "observedAt", valueType: "date", dateValue: obsAt });
    }
    if (leadH != null) {
      rows.push({ key: "leadHours", labelKey: "leadHours", valueType: "hours", numericValue: leadH });
    }
    return rows;
  }

  if (v.kind === "PRICE_ANOMALY" || v.kind === "PRICE_GOUGING") {
    const price = asNumber(ev.price) ?? offer?.price ?? null;
    const median = asNumber(ev.median);
    const dev = asNumber(ev.deviation_pct);
    if (price != null) {
      rows.push({ key: "newPrice", labelKey: "newPrice", valueType: "currency", numericValue: price });
    }
    if (median != null) {
      rows.push({ key: "medianPrice", labelKey: "medianPrice", valueType: "currency", numericValue: median });
    }
    if (dev != null) {
      rows.push({ key: "deviationPct", labelKey: "deviationPct", valueType: "percent", numericValue: dev });
    }
    return rows;
  }

  if (v.kind === "SYNC_INCREASE") {
    const obsAt = asString(ev.from) || asString(ev.observed_at);
    if (obsAt) {
      rows.push({ key: "observedAt", labelKey: "observedAt", valueType: "date", dateValue: obsAt });
    }
    if (Array.isArray(ev.stores) && ev.stores.length > 0) {
      rows.push({
        key: "stores",
        labelKey: "stores",
        valueType: "text",
        textValue: ev.stores.map((s) => resolveEntityName(String(s), String(s))).join(", "),
      });
    }
    rows.push({
      key: "coverageDays",
      labelKey: "coverageDays",
      valueType: "count",
      numericValue: windowDays,
    });
    return rows;
  }

  if (v.kind === "NO_NOTICE_COMMISSION") {
    const oldRate = asNumber(ev.old);
    const newRate = asNumber(ev.new);
    const at = asString(ev.at);
    if (oldRate != null) {
      rows.push({ key: "oldPrice", labelKey: "oldPrice", valueType: "percent", numericValue: oldRate });
    }
    if (newRate != null) {
      rows.push({ key: "newPrice", labelKey: "newPrice", valueType: "percent", numericValue: newRate });
    }
    if (at) {
      rows.push({ key: "observedAt", labelKey: "observedAt", valueType: "date", dateValue: at });
    }
    return rows;
  }

  if (v.kind === "FAKE_SCARCITY") {
    const stock = asNumber(ev.stock);
    const carts = asNumber(ev.carts);
    const hours = asNumber(ev.hours);
    const points = asNumber(ev.points);
    if (stock != null) {
      rows.push({ key: "stockLeft", labelKey: "stockLeft", valueType: "text", textValue: String(Math.round(stock)) });
    }
    if (carts != null) {
      rows.push({ key: "inCarts", labelKey: "inCarts", valueType: "text", textValue: String(Math.round(carts)) });
    }
    if (hours != null) {
      rows.push({ key: "observationHours", labelKey: "observationHours", valueType: "hours", numericValue: hours });
    }
    if (points != null) {
      rows.push({ key: "snapshotsCount", labelKey: "snapshotsCount", valueType: "text", textValue: String(Math.round(points)) });
    }
    if (typeof ev.carts_frozen === "boolean") {
      rows.push({
        key: "cartsFrozen",
        labelKey: "cartsFrozen",
        valueType: "text",
        textValue: ev.carts_frozen ? "✓" : "—",
      });
    }
    return rows;
  }

  if (v.kind === "INSTALLMENT_MARKUP") {
    const cashPrice = asNumber(ev.price) ?? offer?.price ?? null;
    const monthly = asNumber(ev.monthly);
    const months = asNumber(ev.months);
    const total = asNumber(ev.total);
    const overpay = asNumber(ev.overpay);
    const overpayPct = asNumber(ev.overpay_pct);
    if (cashPrice != null) {
      rows.push({ key: "baseCashPrice", labelKey: "baseCashPrice", valueType: "currency", numericValue: cashPrice });
    }
    if (monthly != null) {
      rows.push({ key: "monthlyInstallment", labelKey: "monthlyInstallment", valueType: "currency", numericValue: monthly });
    }
    if (months != null) {
      rows.push({ key: "installmentMonths", labelKey: "installmentMonths", valueType: "text", textValue: String(Math.round(months)) });
    }
    if (total != null) {
      rows.push({ key: "installmentTotal", labelKey: "installmentTotal", valueType: "currency", numericValue: total });
    }
    if (overpay != null) {
      rows.push({ key: "installmentOverpay", labelKey: "installmentOverpay", valueType: "currency", numericValue: overpay });
    }
    if (overpayPct != null) {
      rows.push({ key: "installmentMarkupPct", labelKey: "installmentMarkupPct", valueType: "percent", numericValue: overpayPct });
    }
    return rows;
  }

  const forbidden = new Set(["ground_truth", "scenario", "truth", "expected_kinds", "answer_key"]);
  for (const [k, rawVal] of Object.entries(ev)) {
    if (forbidden.has(k.toLowerCase()) || k.toLowerCase().includes("ground_truth")) continue;
    if (typeof rawVal === "number") {
      rows.push({ key: k, rawLabel: k, valueType: "text", textValue: String(rawVal) });
    } else if (typeof rawVal === "string") {
      rows.push({ key: k, rawLabel: k, valueType: "text", textValue: rawVal });
    }
  }
  return rows.slice(0, 6);
}

export function buildInspectorCases(
  bundle: InspectorBundle,
  lang: LangCode = "uz",
): InspectorCase[] {
  const windowDays = bundle.meta.history_days || 30;
  const noticeMap = new Map(bundle.notices.map((n) => [n.id, n]));

  const productSummaryMap = new Map(bundle.products.map((p) => [p.id, p]));

  const mapped: InspectorCase[] = bundle.violations.map((v) => {
    const prod: DemoProduct | undefined = v.product_id
      ? bundle.productDetails[v.product_id] ?? productSummaryMap.get(v.product_id)
      : undefined;
    const hasLoadedDetail = Boolean(v.product_id && bundle.productDetails[v.product_id]);
    const ev = v.evidence || {};
    const evStores = Array.isArray(ev.stores) ? ev.stores.map(String) : [];

    let offer: DemoOffer | undefined = prod?.offers.find((o) => o.store_id === v.store_id);
    if (!offer && prod && evStores.length > 0) {
      offer = prod.offers.find((o) => o.store_id === evStores[0] || o.store_name === evStores[0]) ?? prod.offers[0];
    }

    const history = offer?.history ?? [];
    const noticeId = asString(ev.notice_id);
    const linkedNotice = noticeId ? noticeMap.get(noticeId) : undefined;
    let reviewDecision: "confirm" | "reject" | null = null;
    if (linkedNotice?.status === "APPROVED") reviewDecision = "confirm";
    if (linkedNotice?.status === "REJECTED") reviewDecision = "reject";

    const coverageDays =
      asNumber(offer?.verdict?.coverage?.days_observed) ??
      (history.length > 1 ? windowDays : null);

    const hasChartableData = history.length >= 2;
    const isInsufficient =
      offer?.verdict?.status === "INSUFFICIENT_DATA" ||
      (v.product_id != null && hasLoadedDetail && !hasChartableData);
    const severity = isInsufficient ? "INSUFFICIENT_DATA" : v.severity;

    const evidenceRows = buildEvidenceRows(v, offer, windowDays);
    if (severity === "INSUFFICIENT_DATA" && !evidenceRows.some((r) => r.key === "coverageDays")) {
      evidenceRows.push({
        key: "coverageDays",
        labelKey: "coverageDays",
        valueType: "count",
        numericValue: coverageDays ?? 0,
      });
    }

    const resolvedStoreName =
      v.store_id || v.store_name
        ? resolveEntityName(v.store_id, v.store_name, bundle.meta)
        : evStores.length > 0
          ? evStores.map((sid) => resolveEntityName(sid, sid, bundle.meta)).join(", ")
          : "—";

    const productNameI18n = v.product_name_i18n ?? prod?.name_i18n ?? null;
    const packI18n = v.product_id ? (v.pack_i18n ?? prod?.pack_i18n ?? null) : null;
    const localizedProductName = v.product_id
      ? pickLocalized(productNameI18n, v.product_name || prod?.name || resolvedStoreName, lang)
      : v.product_name || resolvedStoreName;
    const localizedPack = v.product_id
      ? pickLocalized(packI18n, prod?.pack ?? null, lang) || null
      : null;

    return {
      id: v.id,
      kind: v.kind,
      severity,
      productId: v.product_id,
      productName: localizedProductName,
      productNameI18n,
      pack: localizedPack,
      packI18n,
      brand: prod?.brand ?? null,
      storeId: v.store_id || offer?.store_id || "",
      storeName: displayUzbek(resolvedStoreName, lang),
      summary: displayUzbek(v.summary_uz, lang),
      history,
      currentPrice: offer?.price ?? asNumber(ev.new_price) ?? asNumber(ev.price),
      claimedOldPrice: asNumber(ev.claimed_old_price) ?? offer?.old_price ?? asNumber(ev.old_price),
      preDiscountMin: asNumber(ev.pre_discount_min),
      preDiscountMinAt: asString(ev.pre_discount_min_at),
      discountStartedAt: asString(ev.discount_started_at) ?? asString(ev.observed_at) ?? asString(ev.from),
      windowDays: asNumber(ev.window_days) ?? windowDays,
      termsLabel: "NAQD TO'LOV",
      coverageDays,
      coverageReason:
        offer?.verdict?.coverage?.D?.reason ??
        (severity === "INSUFFICIENT_DATA" ? "SHORT_HISTORY" : null),
      evidenceRows,
      legal: v.legal,
      noticeId,
      reviewDecision,
      pdfUrl: `/demo/violations/${encodeURIComponent(v.id)}/protocol.pdf`,
      source: v.source || bundle.meta.source || "demo",
    };
  });

  // Prioritize FAKE_DISCOUNT FACT first, then other FACTs, then SIGNALs
  mapped.sort((a, b) => {
    const score = (c: InspectorCase) =>
      c.kind === "FAKE_DISCOUNT" ? 0 : c.severity === "FACT" ? 1 : c.severity === "SIGNAL" ? 2 : 3;
    return score(a) - score(b);
  });

  return mapped;
}

export function createInsufficientDataDemoCase(source = "demo"): InspectorCase {
  return {
    id: "insufficient_preview",
    kind: "INSUFFICIENT_DATA",
    severity: "INSUFFICIENT_DATA",
    productId: null,
    productName: "Mahsulot #N/A",
    pack: null,
    storeId: "store_na",
    storeName: "—",
    summary: "30 kunlik narx tarixi yetarli emas",
    history: [],
    currentPrice: null,
    claimedOldPrice: null,
    preDiscountMin: null,
    preDiscountMinAt: null,
    discountStartedAt: null,
    windowDays: 30,
    termsLabel: "NAQD TO'LOV",
    coverageDays: 0,
    coverageReason: "TOO_FEW_OBSERVATIONS",
    evidenceRows: [
      {
        key: "coverageDays",
        labelKey: "coverageDays",
        valueType: "count",
        numericValue: 0,
      },
      {
        key: "reasonCode",
        labelKey: "reasonCode",
        valueType: "text",
        textValue: "TOO_FEW_OBSERVATIONS",
      },
    ],
    noticeId: null,
    reviewDecision: null,
    pdfUrl: null,
    source,
  };
}
