import type { EvidenceRow, InspectorCase } from "../api/types";
import { type Lang, type TranslationDict } from "../i18n/translations";
import { formatCurrency, formatPercent, formatShortDate } from "../i18n/useI18n";
import { OtherStores } from "./OtherStores";
import { PriceHistoryChart } from "./PriceHistoryChart";
import { LegalBasis } from "./LegalBasis";

interface CaseDossierProps {
  selectedCase: InspectorCase;
  onDecision: (caseItem: InspectorCase, decision: "confirm" | "reject") => void;
  submittingId: string | null;
  feedbackMsg: string | null;
  lang: Lang;
  t: TranslationDict;
}

function formatEvidenceValue(row: EvidenceRow, lang: Lang, t: TranslationDict): string {
  switch (row.valueType) {
    case "currency":
      return formatCurrency(row.numericValue, lang);
    case "date":
    case "datetime":
      return formatShortDate(row.dateValue, lang);
    case "percent":
      return formatPercent(row.numericValue, lang, true);
    case "hours":
      return row.numericValue != null ? `${Math.round(row.numericValue)} h` : "—";
    case "count":
      return row.numericValue != null
        ? `${Math.round(row.numericValue)} ${t.sections.chartMetaPrefix.toLowerCase()}`
        : "—";
    default:
      return row.textValue || "—";
  }
}

export function CaseDossier({
  selectedCase,
  onDecision,
  submittingId,
  feedbackMsg,
  lang,
  t,
}: CaseDossierProps) {
  const kindMeta = t.caseKinds[selectedCase.kind] ?? {
    eyebrow: `TEKSHIRUV / ${selectedCase.kind}`,
    title: selectedCase.kind,
  };

  const severityMod =
    selectedCase.severity === "FACT"
      ? "fact"
      : selectedCase.severity === "SIGNAL"
        ? "signal"
        : selectedCase.severity === "INSUFFICIENT_DATA"
          ? "insufficient"
          : "normal";

  const statusText =
    selectedCase.severity === "FACT"
      ? t.statusLabels.factDetail
      : selectedCase.severity === "SIGNAL"
        ? t.statusLabels.signalDetail
        : selectedCase.severity === "INSUFFICIENT_DATA"
          ? t.statusLabels.insufficientDetail
          : t.statusLabels.normalDetail;

  const subtitleParts = [selectedCase.productName, selectedCase.pack, selectedCase.storeName].filter(
    Boolean,
  );
  const busy = submittingId === selectedCase.id;

  return (
    <article key={selectedCase.id} className="fp-panel-reveal">
      <section className="fp-case-header" aria-labelledby="fp-case-heading">
        <div className="fp-case-title-block">
          <p className={`fp-eyebrow fp-eyebrow--${severityMod}`}>{kindMeta.eyebrow}</p>
          <h1 id="fp-case-heading" className="fp-case-title">
            {kindMeta.title}
          </h1>
          <p className="fp-case-subtitle">{subtitleParts.join(" · ")}</p>
        </div>

        <aside
          className={`fp-status-box fp-status-box--${severityMod}`}
          aria-label={t.statusLabels.boxTitle}
        >
          <p className="fp-status-label">{t.statusLabels.boxTitle}</p>
          <div className={`fp-status-value fp-status-value--${severityMod}`}>
            <span className="fp-status-dot" aria-hidden="true" />
            <span>{statusText}</span>
          </div>
        </aside>
      </section>

      <div className="fp-workspace">
        <section className="fp-col-chart" aria-label={t.sections.chartTag}>
          <div className="fp-section-bar">
            <h2 className="fp-section-tag">{t.sections.chartTag}</h2>
            <span className="fp-section-tag">
              {selectedCase.windowDays} {t.sections.chartMetaPrefix} · {t.sections.chartPaymentTerm}
            </span>
          </div>
          <PriceHistoryChart dossier={selectedCase} lang={lang} t={t} />
          <OtherStores selectedCase={selectedCase} lang={lang} t={t} />
        </section>

        <aside className="fp-col-right" aria-label={t.sections.evidenceTag}>
          <div>
            <p className="fp-section-tag">{t.sections.evidenceTag}</p>
            <h2 className="fp-evidence-heading">{t.sections.evidenceHeading}</h2>
            <dl className="fp-kv-list">
              {selectedCase.evidenceRows.map((row) => {
                const label =
                  row.labelKey && row.labelKey in t.evidenceLabels
                    ? t.evidenceLabels[row.labelKey as keyof typeof t.evidenceLabels]
                    : row.rawLabel || row.key;
                return (
                  <div key={row.key} className="fp-kv-row">
                    <dt className="fp-kv-key">{label}</dt>
                    <dd className="fp-kv-val">{formatEvidenceValue(row, lang, t)}</dd>
                  </div>
                );
              })}
            </dl>
          </div>

          <LegalBasis entries={selectedCase.legal} severity={selectedCase.severity} lang={lang} />

          <div className="fp-decision-block">
            <p className="fp-section-tag">{t.sections.decisionTag}</p>
            <div className="fp-actions-row">
              <button
                type="button"
                disabled={busy}
                className={`fp-btn fp-btn-primary ${
                  selectedCase.reviewDecision === "confirm" ? "fp-btn-active-confirm" : ""
                }`}
                aria-pressed={selectedCase.reviewDecision === "confirm"}
                onClick={() => onDecision(selectedCase, "confirm")}
              >
                {busy ? t.actions.submitting : t.actions.confirm}
              </button>
              <button
                type="button"
                disabled={busy}
                className={`fp-btn fp-btn-secondary ${
                  selectedCase.reviewDecision === "reject" ? "fp-btn-active-reject" : ""
                }`}
                aria-pressed={selectedCase.reviewDecision === "reject"}
                onClick={() => onDecision(selectedCase, "reject")}
              >
                {busy ? t.actions.submitting : t.actions.reject}
              </button>
            </div>

            {selectedCase.pdfUrl ? (
              <a
                href={selectedCase.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="fp-pdf-link"
              >
                {t.actions.pdfLink}
              </a>
            ) : (
              <p className="fp-decision-feedback">{t.actions.pdfUnavailable}</p>
            )}

            <p className="fp-decision-feedback" aria-live="polite">
              {feedbackMsg}
            </p>
          </div>
        </aside>
      </div>
    </article>
  );
}

interface CaseQueueProps {
  cases: InspectorCase[];
  selectedCaseId: string;
  filter: "ALL" | "FACT" | "SIGNAL" | "INSUFFICIENT_DATA";
  onFilterChange: (f: "ALL" | "FACT" | "SIGNAL" | "INSUFFICIENT_DATA") => void;
  onSelectCase: (id: string) => void;
  t: TranslationDict;
}

export function CaseQueue({
  cases,
  selectedCaseId,
  filter,
  onFilterChange,
  onSelectCase,
  t,
}: CaseQueueProps) {
  const filteredCases = cases.filter((c) => (filter === "ALL" ? true : c.severity === filter));

  return (
    <section className="fp-below-sheet" aria-label={t.queue.title}>
      <div className="fp-queue-header">
        <h2 className="fp-queue-title">
          {t.queue.title} ({filteredCases.length} {t.queue.countLabel})
        </h2>
        <div className="fp-filter-bar" role="group" aria-label={t.queue.title}>
          {(
            [
              ["ALL", t.queue.all],
              ["FACT", t.queue.fact],
              ["SIGNAL", t.queue.signal],
              ["INSUFFICIENT_DATA", t.queue.insufficient],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              className="fp-filter-btn"
              aria-pressed={filter === code}
              onClick={() => onFilterChange(code)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filteredCases.length === 0 ? (
        <p className="fp-footer-note">{t.queue.emptyFiltered}</p>
      ) : (
        <div className="fp-queue-list">
          {filteredCases.map((item) => {
            const itemMeta = t.caseKinds[item.kind] ?? { title: item.kind };
            const isCurrent = item.id === selectedCaseId;
            const sevMod =
              item.severity === "FACT"
                ? "fact"
                : item.severity === "SIGNAL"
                  ? "signal"
                  : item.severity === "INSUFFICIENT_DATA"
                    ? "insufficient"
                    : "normal";
            return (
              <button
                key={item.id}
                type="button"
                className="fp-queue-item"
                aria-current={isCurrent ? "true" : undefined}
                onClick={() => onSelectCase(item.id)}
              >
                <div className="fp-queue-item-top">
                  <span className={`fp-severity-pill fp-severity-pill--${sevMod}`}>
                    <span className="fp-status-dot" aria-hidden="true" />
                    {item.severity === "INSUFFICIENT_DATA"
                      ? t.queue.insufficient
                      : t.statuses[item.severity] || item.severity}
                  </span>
                  <span className="fp-queue-store">{item.storeName}</span>
                </div>
                <div className="fp-queue-item-title">{itemMeta.title}</div>
                <div className="fp-queue-item-sub">
                  {[item.productName, item.pack].filter(Boolean).join(" · ")}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
