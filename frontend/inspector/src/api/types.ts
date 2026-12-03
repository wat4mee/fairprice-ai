import { baseLang, displayUzbek, type UiLang } from '../../../shared/uzbek';
export type LangCode = UiLang;

export interface LocalizedText {
  uz: string;
  ru: string;
  en: string;
}

export function pickLocalized(
  i18n: Partial<LocalizedText> | null | undefined,
  fallback: string | null | undefined,
  lang: LangCode,
): string {
  const fromLang = i18n?.[baseLang(lang)];
  if (typeof fromLang === "string" && fromLang.trim()) {
    return displayUzbek(fromLang, lang);
  }
  const fromUz = i18n?.uz;
  if (typeof fromUz === "string" && fromUz.trim()) {
    return displayUzbek(fromUz, lang);
  }
  return displayUzbek(fallback || "", lang);
}

export type Severity = "FACT" | "SIGNAL" | "INSUFFICIENT_DATA" | "NORMAL";

export type ViolationKind =
  | "FAKE_DISCOUNT"
  | "NO_NOTICE_INCREASE"
  | "NOTICE_TOO_LATE"
  | "NO_NOTICE_COMMISSION"
  | "SYNC_INCREASE"
  | "PRICE_ANOMALY"
  | "PRICE_GOUGING"
  | "FAKE_SCARCITY"
  | "INSTALLMENT_MARKUP"
  | string;

export interface DemoStore {
  id: string;
  name: string;
  factor?: number;
}

export interface DemoMeta {
  source: string;
  now: string;
  history_days: number;
  stores: DemoStore[];
  marketplaces: { id: string; name: string }[];
  note?: string;
}

export interface HistoryPoint {
  ts: string;
  price: number;
}

export interface DemoOffer {
  store_id: string;
  store_name: string;
  price: number;
  old_price: number | null;
  unit_price: number;
  unit: string;
  badge: string;
  flags: string[];
  verdict: {
    status: string;
    reasons?: unknown[];
    coverage?: {
      days_observed?: number;
      days_required?: number;
      snapshots?: number;
      D?: {
        status?: string;
        reason?: string | null;
      };
    } | null;
    shown_discount_pct?: number;
  };
  history?: HistoryPoint[];
}

export interface DemoProduct {
  id: string;
  name: string;
  pack: string;
  unit: string;
  qty: number;
  base?: number;
  base_price?: number;
  category: string;
  brand?: string;
  name_i18n?: LocalizedText;
  pack_i18n?: LocalizedText;
  category_i18n?: LocalizedText;
  image?: string;
  source?: string;
  offers: DemoOffer[];
}

export interface LegalBasisEntry {
  act: string;
  act_no: string | null;
  date: string | null;
  lex_url: string;
  article: string | null;
  quote_uz: string | null;
  definition_uz: string;
  status: "fact_basis" | "signal_basis" | "proposal";
  act_i18n?: LocalizedText;
  definition_i18n?: LocalizedText;
  source_location?: string;
  source_version?: string;
}

export interface DemoViolation {
  id: string;
  kind: ViolationKind;
  severity: "FACT" | "SIGNAL";
  store_id: string;
  store_name: string;
  product_id: string | null;
  product_name: string | null;
  product_name_i18n?: LocalizedText;
  pack_i18n?: LocalizedText;
  summary_uz: string;
  evidence: Record<string, unknown>;
  legal?: LegalBasisEntry[];
  recommendation?: {
    action: "approve" | "review" | "reject" | string;
    text: string;
  };
  source?: string;
}

export interface DemoNotice {
  id: string;
  kind: "PRICE" | "COMMISSION" | string;
  store_id: string;
  store_name: string;
  sender_type?: "marketplace" | "seller" | string;
  synthetic_scenario?: boolean;
  category?: string | null;
  category_i18n?: LocalizedText;
  product_id: string | null;
  product_name: string | null;
  product_name_i18n?: LocalizedText;
  old: number;
  new: number;
  unit: string;
  reason: string;
  summary_uz?: string;
  submitted_at: string;
  effective_at: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPICIOUS" | string;
  hours_left: number | null;
  lead_hours?: number | null;
  unread?: boolean;
  recommendation?: {
    action: string;
    text: string;
  };
  source?: string;
}

export type ConsumerPromoVerdict = "real" | "suspicious" | "fake" | "none" | string;

export interface ConsumerProductOffer {
  offer_id: string;
  store: {
    id: string;
    name: string;
    type?: string;
    rating?: number | null;
  };
  price: number;
  old_price?: number | null;
  shown_discount_pct?: number | null;
  promo_verdict?: ConsumerPromoVerdict | null;
  rating?: number | null;
  badges?: string[];
}

export interface ConsumerProductOffersResponse {
  note?: string;
  product?: {
    id: string;
    unit?: string;
    qty?: number;
  };
  offers: ConsumerProductOffer[];
}

export interface DemoCommissionsResponse {
  source: string;
  marketplaces: { id: string; name: string }[];
  history: Record<string, { at: string; rate: number }[]>;
  notices: DemoNotice[];
}

export interface DemoIndex {
  score: number;
  offers: number;
  clean_offers: number;
  formula: string;
  source?: string;
}

export interface EvidenceRow {
  key: string;
  labelKey?: string;
  rawLabel?: string;
  valueType: "currency" | "date" | "datetime" | "percent" | "hours" | "count" | "text";
  numericValue?: number;
  textValue?: string;
  dateValue?: string;
}

export interface InspectorCase {
  id: string;
  kind: ViolationKind;
  severity: Severity;
  productId: string | null;
  productName: string;
  productNameI18n?: LocalizedText | null;
  pack: string | null;
  packI18n?: LocalizedText | null;
  brand?: string | null;
  storeId: string;
  storeName: string;
  summary: string;
  history: HistoryPoint[];
  currentPrice: number | null;
  claimedOldPrice: number | null;
  preDiscountMin: number | null;
  preDiscountMinAt: string | null;
  discountStartedAt: string | null;
  windowDays: number;
  termsLabel: string;
  coverageDays: number | null;
  coverageReason: string | null;
  evidenceRows: EvidenceRow[];
  legal?: LegalBasisEntry[];
  noticeId: string | null;
  reviewDecision: "confirm" | "reject" | null;
  pdfUrl: string | null;
  source: string;
}
