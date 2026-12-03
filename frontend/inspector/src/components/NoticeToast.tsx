import { isSyntheticBrandScenario, resolveEntityName } from "../api/entities";
import { pickLocalized, type DemoMeta, type DemoNotice, type DemoViolation } from "../api/types";
import { type Lang, type TranslationDict } from "../i18n/translations";
import { formatCurrency } from "../i18n/useI18n";

export type ActiveNoticeToast = (
  | { notice: DemoNotice; violation?: never }
  | { notice?: never; violation: DemoViolation }
) & { extraCount: number };

function formatRateValue(rate: number, lang: Lang): string {
  const formatted = Number.isInteger(rate) ? String(rate) : rate.toFixed(1).replace(/\.0$/, "");
  return `${lang === "en" ? formatted : formatted.replace(".", ",")}%`;
}

export function formatNoticeToastMessage(
  notice: DemoNotice,
  meta: DemoMeta | null,
  lang: Lang,
  t: TranslationDict,
  extraCount = 0,
): string {
  const store = resolveEntityName(notice.store_id, notice.store_name, meta) || notice.store_name || "—";
  let body = "";

  if (
    notice.kind === "COMMISSION" &&
    typeof notice.old === "number" &&
    Number.isFinite(notice.old) &&
    typeof notice.new === "number" &&
    Number.isFinite(notice.new)
  ) {
    body = `${t.notifications.prefix}: ${store} — ${t.notifications.commissionWord} ${formatRateValue(notice.old, lang)} → ${formatRateValue(notice.new, lang)}`;
  } else if (
    notice.kind === "PRICE" &&
    typeof notice.old === "number" &&
    Number.isFinite(notice.old) &&
    typeof notice.new === "number" &&
    Number.isFinite(notice.new)
  ) {
    const productName =
      notice.product_name_i18n || notice.product_name
        ? pickLocalized(notice.product_name_i18n, notice.product_name, lang)
        : "";
    body = `${t.notifications.prefix}: ${store}${productName ? ` (${productName})` : ""} — ${t.notifications.priceWord} ${formatCurrency(notice.old, lang)} → ${formatCurrency(notice.new, lang)}`;
  } else {
    const kindTitle = t.caseKinds[notice.kind]?.title;
    const detail =
      kindTitle ||
      (notice.summary_uz && !isSyntheticBrandScenario(notice.store_id)
        ? pickLocalized(undefined, notice.summary_uz, lang)
        : "") ||
      notice.reason ||
      "";
    body = detail ? `${t.notifications.prefix}: ${store} — ${detail}` : `${t.notifications.prefix}: ${store}`;
  }

  return extraCount > 0 ? `${body} (+${extraCount})` : body;
}

interface NoticeToastProps {
  toast: ActiveNoticeToast | null;
  meta: DemoMeta | null;
  lang: Lang;
  t: TranslationDict;
  onOpen: (toast: ActiveNoticeToast) => void;
  onDismiss: () => void;
}

export function NoticeToast({ toast, meta, lang, t, onOpen, onDismiss }: NoticeToastProps) {
  let message = "";
  if (toast?.notice) {
    message = formatNoticeToastMessage(toast.notice, meta, lang, t, toast.extraCount);
  } else if (toast?.violation) {
    const v = toast.violation;
    const store = resolveEntityName(v.store_id, v.store_name, meta) || v.store_name || "—";
    const label = t.caseKinds[v.kind]?.title;
    message = `${t.notifications.violationPrefix}: ${store}${label ? ` · ${label}` : ""}`;
    if (toast.extraCount > 0) message += ` (+${toast.extraCount})`;
  }

  return (
    <div className="fp-toast-region" aria-live="polite" aria-atomic="true">
      {toast && (
        <div className="fp-toast" role="status">
          <button type="button" className="fp-toast-btn" onClick={() => onOpen(toast)}>
            <span className="fp-toast-dot" aria-hidden="true" />
            <span>{message}</span>
          </button>
          <button
            type="button"
            className="fp-toast-close"
            aria-label={t.notifications.dismissLabel}
            onClick={onDismiss}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
