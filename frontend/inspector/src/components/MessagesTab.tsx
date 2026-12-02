import { useEffect, useMemo, useState } from "react";
import { isSyntheticBrandScenario, resolveEntityName } from "../api/entities";
import { pickLocalized, type DemoMeta, type DemoNotice, type InspectorCase } from "../api/types";
import { type Lang, type TranslationDict } from "../i18n/translations";
import { formatCurrency, formatTashkentDateTime } from "../i18n/useI18n";

export type NoticeDeadlineStatus = "ON_TIME" | "LATE" | "UNKNOWN" | "NO_DEADLINE";

export interface NoticeDeadlineEvaluation {
  status: NoticeDeadlineStatus;
  deadlineMs: number | null;
}

const MIN_48H_MS = 48 * 3600 * 1000;

/** Formats remaining milliseconds before deadline as `DD d HH:MM:SS` or `HH:MM:SS`, clamping at `00:00:00`. */
export function formatDeadlineCountdown(remainingMs: number, dayShort: string): string {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return "00:00:00";
  }
  const totalSec = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (days > 0) {
    return dayShort === "d" ? `${days}d ${hh}:${mm}:${ss}` : `${days} ${dayShort} ${hh}:${mm}:${ss}`;
  }
  return `${hh}:${mm}:${ss}`;
}

/**
 * Evaluates notice compliance against the 48-hour deadline (`effective_at - 48h`).
 * Exact 48:00 before effective_at (`submitted_at <= deadline`) is ON_TIME; later is LATE.
 * Missing or invalid timestamps never accuse: invalid effective_at -> NO_DEADLINE; missing submitted_at -> UNKNOWN.
 */
export function evaluateNoticeDeadline(
  submittedAt: string | null | undefined,
  effectiveAt: string | null | undefined,
): NoticeDeadlineEvaluation {
  if (!effectiveAt) {
    return { status: "NO_DEADLINE", deadlineMs: null };
  }
  const effMs = Date.parse(effectiveAt);
  if (!Number.isFinite(effMs)) {
    return { status: "NO_DEADLINE", deadlineMs: null };
  }
  const deadlineMs = effMs - MIN_48H_MS;
  if (!submittedAt) {
    return { status: "UNKNOWN", deadlineMs };
  }
  const subMs = Date.parse(submittedAt);
  if (!Number.isFinite(subMs) || subMs > effMs) {
    return { status: "UNKNOWN", deadlineMs };
  }
  return {
    status: subMs <= deadlineMs ? "ON_TIME" : "LATE",
    deadlineMs,
  };
}

interface MessagesTabProps {
  meta: DemoMeta;
  notices: DemoNotice[];
  cases: InspectorCase[];
  selectedSenderId: string | null;
  highlightedNoticeId: string | null;
  readNoticeIds: ReadonlySet<string>;
  onSelectSender: (senderId: string) => void;
  onMarkRead: (noticeId: string) => void;
  onRefresh: () => Promise<void>;
  refreshing: boolean;
  onReviewNotice: (noticeId: string, decision: "confirm" | "reject") => Promise<void>;
  reviewingNoticeId: string | null;
  onJumpToCase: (caseId: string) => void;
  onJumpToTab: (tab: "commissions" | "stores") => void;
  lang: Lang;
  t: TranslationDict;
}

export function isNoticeUnread(n: DemoNotice, readIds: ReadonlySet<string>): boolean {
  if (readIds.has(n.id)) return false;
  if (typeof n.unread === "boolean") return n.unread;
  return n.status === "PENDING" || n.status === "SUSPICIOUS";
}

export function MessagesTab({
  meta,
  notices,
  cases,
  selectedSenderId,
  highlightedNoticeId,
  readNoticeIds,
  onSelectSender,
  onMarkRead,
  onRefresh,
  refreshing,
  onReviewNotice,
  reviewingNoticeId,
  onJumpToCase,
  onJumpToTab,
  lang,
  t,
}: MessagesTabProps) {
  const senders = useMemo(() => {
    const groups = new Map<
      string,
      {
        id: string;
        name: string;
        senderType: "marketplace" | "seller";
        syntheticScenario: boolean;
        items: DemoNotice[];
        unreadCount: number;
        latestTs: string;
      }
    >();

    for (const n of notices) {
      const id = n.store_id;
      const existing = groups.get(id);
      const unread = isNoticeUnread(n, readNoticeIds) ? 1 : 0;
      const sType =
        n.sender_type === "marketplace" || n.kind === "COMMISSION"
          ? "marketplace"
          : "seller";
      const synthetic = isSyntheticBrandScenario(id, n.synthetic_scenario);
      if (!existing) {
        groups.set(id, {
          id,
          name: resolveEntityName(id, n.store_name, meta),
          senderType: sType,
          syntheticScenario: synthetic,
          items: [n],
          unreadCount: unread,
          latestTs: n.submitted_at,
        });
      } else {
        existing.items.push(n);
        existing.unreadCount += unread;
        if (n.submitted_at > existing.latestTs) {
          existing.latestTs = n.submitted_at;
        }
      }
    }

    const list = Array.from(groups.values());
    list.sort((a, b) => {
      if (a.syntheticScenario !== b.syntheticScenario) return a.syntheticScenario ? -1 : 1;
      if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
      return b.latestTs.localeCompare(a.latestTs);
    });
    return list;
  }, [meta, notices, readNoticeIds]);

  const activeSender = useMemo(() => {
    if (senders.length === 0) return null;
    if (selectedSenderId) {
      const found = senders.find((s) => s.id === selectedSenderId);
      if (found) return found;
    }
    return senders[0];
  }, [senders, selectedSenderId]);

  const threadNotices = useMemo(() => {
    if (!activeSender) return [];
    return [...activeSender.items].sort((a, b) =>
      b.submitted_at.localeCompare(a.submitted_at),
    );
  }, [activeSender]);

  const threadDeadlines = useMemo(
    () => threadNotices.map((n) => evaluateNoticeDeadline(n.submitted_at, n.effective_at)),
    [threadNotices],
  );

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const senderResetKey = activeSender?.id ?? "";
  const threadNoticeCount = threadNotices.length;

  useEffect(() => {
    setNowMs(Date.now());
  }, [senderResetKey, threadNoticeCount]);

  useEffect(() => {
    const syncNow = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        setNowMs(Date.now());
      }
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", syncNow);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("focus", syncNow);
    }
    return () => {
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", syncNow);
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", syncNow);
      }
    };
  }, []);

  const hasActiveCountdown = threadDeadlines.some(
    (dl) => dl.deadlineMs != null && dl.deadlineMs > nowMs,
  );

  useEffect(() => {
    if (!hasActiveCountdown || typeof window === "undefined") {
      return;
    }
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [hasActiveCountdown]);

  const findLinkedCaseId = (notice: DemoNotice): string | null => {
    const byNotice = cases.find((c) => c.noticeId === notice.id);
    if (byNotice) return byNotice.id;
    const byOffer = cases.find(
      (c) =>
        c.storeId === notice.store_id &&
        (notice.product_id ? c.productId === notice.product_id : c.kind === "NO_NOTICE_COMMISSION"),
    );
    return byOffer?.id ?? null;
  };

  return (
    <section className="fp-tab-section fp-panel-reveal" aria-labelledby="fp-messages-title">
      <div className="fp-inbox-head">
        <div>
          <p className="fp-eyebrow fp-eyebrow--normal">{t.messages.eyebrow}</p>
          <h1 id="fp-messages-title" className="fp-case-title">
            {t.messages.title}
          </h1>
          <p className="fp-case-subtitle">{t.messages.subtitle}</p>
        </div>

        <button
          type="button"
          className="fp-btn fp-btn-secondary"
          disabled={refreshing}
          onClick={() => void onRefresh()}
        >
          {refreshing ? t.messages.refreshing : t.messages.refreshBtn}
        </button>
      </div>

      <div className="fp-inbox-banner" role="note">
        <span>{t.messages.oneWayNotice}</span>
        <span>{t.messages.ruleDisclaimer}</span>
      </div>

      {!activeSender ? (
        <div className="fp-state-panel">
          <p>{t.messages.emptyThread}</p>
        </div>
      ) : (
        <div className="fp-inbox-grid">
          <aside className="fp-inbox-senders" aria-label={t.messages.sendersHeading}>
            <p className="fp-section-tag" style={{ marginBottom: "12px" }}>
              {t.messages.sendersHeading}
            </p>
            <div className="fp-sender-list">
              {senders.map((sender) => {
                const isSelected = sender.id === activeSender.id;
                return (
                  <button
                    key={sender.id}
                    type="button"
                    className={`fp-sender-item ${isSelected ? "is-selected" : ""}`}
                    aria-current={isSelected ? "true" : undefined}
                    onClick={() => onSelectSender(sender.id)}
                  >
                    <div className="fp-sender-row">
                      <span className="fp-sender-name">{sender.name}</span>
                      {sender.unreadCount > 0 && (
                        <span className="fp-unread-pill">{sender.unreadCount}</span>
                      )}
                    </div>
                    <div className="fp-sender-meta">
                      <span>
                        {sender.senderType === "marketplace"
                          ? t.messages.senderMarketplace
                          : t.messages.senderSeller}
                      </span>
                      <span>· {sender.items.length}</span>
                    </div>
                    {sender.syntheticScenario && (
                      <div className="fp-synthetic-tag">{t.messages.syntheticBrandBadge}</div>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="fp-inbox-thread">
            <div className="fp-thread-header">
              <div>
                <h2 className="fp-evidence-heading" style={{ margin: "0 0 4px" }}>
                  {activeSender.name}
                </h2>
                <p className="fp-footer-note">
                  {activeSender.senderType === "marketplace"
                    ? t.messages.senderMarketplace
                    : t.messages.senderSeller}
                  {activeSender.syntheticScenario
                    ? ` · ${t.messages.syntheticBrandBadge}`
                    : ""}
                </p>
              </div>
            </div>

            {threadNotices.map((n, index) => {
              const dl = threadDeadlines[index];
              const unread = isNoticeUnread(n, readNoticeIds);
              const isHighlighted = highlightedNoticeId === n.id;
              const linkedCaseId = findLinkedCaseId(n);
              const canReview = n.status === "PENDING" || n.status === "SUSPICIOUS";

              const oldDisplay =
                n.kind === "COMMISSION" ? `${n.old}%` : formatCurrency(n.old, lang);
              const newDisplay =
                n.kind === "COMMISSION" ? `${n.new}%` : formatCurrency(n.new, lang);

              const deadlineStatusText =
                dl.status === "ON_TIME"
                  ? t.messages.deadlineOnTime
                  : dl.status === "LATE"
                    ? t.messages.deadlineLate
                    : dl.status === "UNKNOWN"
                      ? t.messages.deadlineUnknownStatus
                      : null;

              const deadlineStatusClass =
                dl.status === "ON_TIME"
                  ? "fp-dl--ontime"
                  : dl.status === "LATE"
                    ? "fp-dl--late"
                    : "fp-dl--muted";

              const deadlineMs = dl.deadlineMs;
              const remainingMs = deadlineMs != null ? deadlineMs - nowMs : 0;
              const isCountdownActive = deadlineMs != null && remainingMs > 0;
              const isAwaitingPending =
                dl.status === "UNKNOWN" &&
                n.status === "PENDING" &&
                !String(n.submitted_at || "").trim();
              const isExpiredAwaiting = deadlineMs != null && !isCountdownActive && isAwaitingPending;
              const countdownText =
                deadlineMs != null
                  ? formatDeadlineCountdown(remainingMs, t.messages.deadlineDayShort)
                  : null;
              const countdownLabel = isExpiredAwaiting
                ? t.messages.deadlineExpiredLabel
                : t.messages.deadlineCountdownLabel;
              const countdownStateClass = isCountdownActive
                ? "is-active"
                : isExpiredAwaiting
                  ? "is-expired"
                  : "is-stopped";

              return (
                <article
                  key={n.id}
                  id={`notice-${n.id}`}
                  className={`fp-notice-card ${unread ? "is-unread" : ""} ${
                    isHighlighted ? "is-highlighted" : ""
                  }`}
                >
                  <div className="fp-notice-top">
                    <div className="fp-notice-id-group">
                      <span className="fp-section-tag">{n.id}</span>
                      <span className="fp-notice-kind">
                        {n.kind === "COMMISSION"
                          ? t.messages.noticeKindCommission
                          : t.messages.noticeKindPrice}
                      </span>
                      {unread && <span className="fp-unread-pill">{t.messages.unreadLabel}</span>}
                    </div>
                    <span className={`fp-notice-status fp-notice-status--${n.status.toLowerCase()}`}>
                      {t.noticeStatuses[n.status] || n.status}
                    </span>
                  </div>

                  {/* Compact editorial A3 Deadline card */}
                  <div className={`fp-deadline-card ${deadlineStatusClass}`}>
                    <div className="fp-deadline-head">
                      <span className="fp-deadline-title">
                        {t.messages.deadlineTitle}
                        {deadlineMs != null ? ` · ${t.messages.deadlineRuleHint}` : ""}
                      </span>
                      {deadlineStatusText && (
                        <span className="fp-deadline-status">{deadlineStatusText}</span>
                      )}
                    </div>
                    <div className="fp-deadline-body">
                      <div className="fp-deadline-value fp-num">
                        {deadlineMs != null
                          ? formatTashkentDateTime(deadlineMs, lang)
                          : t.messages.deadlineMissing}
                      </div>
                      {countdownText && (
                        <div
                          className={`fp-deadline-countdown ${countdownStateClass}`}
                          aria-live="off"
                        >
                          <span className="fp-deadline-countdown-label">{countdownLabel}</span>
                          <time className="fp-deadline-countdown-value fp-num">
                            {countdownText}
                          </time>
                        </div>
                      )}
                    </div>
                    {dl.status === "UNKNOWN" && (
                      <p className="fp-deadline-hint">{t.messages.deadlineUnknownHint}</p>
                    )}
                  </div>

                  <dl className="fp-notice-grid">
                    <div>
                      <dt>{t.messages.categoryLabel}</dt>
                      <dd>{pickLocalized(n.category_i18n, n.category || "Umumiy toifa", lang)}</dd>
                    </div>
                    <div>
                      <dt>{t.messages.changeLabel}</dt>
                      <dd className="fp-num">
                        {n.product_name
                          ? `${pickLocalized(n.product_name_i18n, n.product_name, lang)}: `
                          : ""}
                        {oldDisplay} → {newDisplay}
                      </dd>
                    </div>
                    <div>
                      <dt>{t.messages.submittedAtLabel}</dt>
                      <dd className="fp-num">{formatTashkentDateTime(n.submitted_at, lang)}</dd>
                    </div>
                    <div>
                      <dt>{t.messages.effectiveAtLabel}</dt>
                      <dd className="fp-num">{formatTashkentDateTime(n.effective_at, lang)}</dd>
                    </div>
                  </dl>

                  <p className="fp-notice-reason">
                    <strong>{t.messages.reasonLabel}:</strong> {n.reason}
                  </p>

                  <div className="fp-notice-actions">
                    {canReview && (
                      <>
                        <button
                          type="button"
                          className="fp-btn fp-btn-primary fp-btn-compact"
                          disabled={reviewingNoticeId === n.id}
                          onClick={() => void onReviewNotice(n.id, "confirm")}
                        >
                          {t.actions.confirm}
                        </button>
                        <button
                          type="button"
                          className="fp-btn fp-btn-secondary fp-btn-compact"
                          disabled={reviewingNoticeId === n.id}
                          onClick={() => void onReviewNotice(n.id, "reject")}
                        >
                          {t.actions.reject}
                        </button>
                      </>
                    )}
                    {unread && (
                      <button
                        type="button"
                        className="fp-filter-btn"
                        onClick={() => onMarkRead(n.id)}
                      >
                        {t.messages.markRead}
                      </button>
                    )}
                    {linkedCaseId ? (
                      <button
                        type="button"
                        className="fp-pdf-link fp-link-btn"
                        onClick={() => onJumpToCase(linkedCaseId)}
                      >
                        {t.messages.openCase}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="fp-pdf-link fp-link-btn"
                        onClick={() =>
                          onJumpToTab(n.kind === "COMMISSION" ? "commissions" : "stores")
                        }
                      >
                        {n.kind === "COMMISSION"
                          ? t.messages.openCommissions
                          : t.messages.openStores}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
