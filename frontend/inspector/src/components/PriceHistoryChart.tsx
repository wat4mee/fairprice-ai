import { useMemo, useState, type KeyboardEvent } from "react";
import type { InspectorCase } from "../api/types";
import { type Lang, type TranslationDict } from "../i18n/translations";
import { formatCurrency, formatShortDate } from "../i18n/useI18n";

interface PriceHistoryChartProps {
  dossier: InspectorCase;
  lang: Lang;
  t: TranslationDict;
}

const VB_W = 832;
const VB_H = 290;
const PLOT_X = 0;
const PLOT_Y = 0;
const PLOT_W = 820;
const PLOT_H = 279;
const GRID_RIGHT = 831;
const PAD_TOP = 79; // matches dashed high line y=491 (491-412=79) in A3
const PAD_BOTTOM = 41; // matches min price line y=650 (691-650=41) in A3

export function PriceHistoryChart({ dossier, lang, t }: PriceHistoryChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const history = dossier.history;

  const geometry = useMemo(() => {
    if (history.length < 2 || dossier.severity === "INSUFFICIENT_DATA") {
      return null;
    }

    const values = history.map((pt) => pt.price);
    if (dossier.claimedOldPrice != null) values.push(dossier.claimedOldPrice);
    if (dossier.preDiscountMin != null) values.push(dossier.preDiscountMin);

    let minVal = Math.min(...values);
    let maxVal = Math.max(...values);
    if (maxVal === minVal) {
      minVal = Math.max(0, minVal - 1000);
      maxVal = maxVal + 1000;
    }

    const usableH = PLOT_H - PAD_TOP - PAD_BOTTOM;
    const toY = (price: number) =>
      PLOT_Y + PLOT_H - PAD_BOTTOM - ((price - minVal) / (maxVal - minVal)) * usableH;

    const stepW = PLOT_W / Math.max(1, history.length - 1);
    const points = history.map((pt, idx) => ({
      idx,
      ts: pt.ts,
      price: pt.price,
      x: PLOT_X + idx * stepW,
      y: toY(pt.price),
    }));

    let pathD = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 1; i < points.length; i += 1) {
      pathD += `H${points[i].x.toFixed(1)}V${points[i].y.toFixed(1)}`;
    }

    // Locate min marker matching API preDiscountMin (or earliest min in pre-discount series)
    let minPoint = points[0];
    if (dossier.preDiscountMin != null) {
      const exactMin = points.find((p) => p.price <= dossier.preDiscountMin!);
      if (exactMin) minPoint = exactMin;
    } else {
      for (const p of points.slice(0, -1)) {
        if (p.price < minPoint.price) minPoint = p;
      }
    }

    const lastPoint = points[points.length - 1];
    const claimedOldY =
      dossier.claimedOldPrice != null ? toY(dossier.claimedOldPrice) : null;
    const minLineY =
      dossier.preDiscountMin != null ? toY(dossier.preDiscountMin) : toY(minPoint.price);

    return {
      points,
      pathD,
      minPoint,
      lastPoint,
      claimedOldY,
      minLineY,
    };
  }, [dossier.claimedOldPrice, dossier.preDiscountMin, dossier.severity, history]);

  if (dossier.severity === "INSUFFICIENT_DATA") {
    return (
      <div className="fp-chart-wrap">
        <div className="fp-chart-empty" role="status">
          <p className="fp-chart-empty-title">{t.chart.insufficientTitle}</p>
          <p className="fp-chart-empty-text">{t.chart.insufficientBody}</p>
        </div>
      </div>
    );
  }

  if (!geometry) {
    return (
      <div className="fp-chart-wrap">
        <div className="fp-chart-empty" role="status">
          <p className="fp-chart-empty-text">{t.chart.emptyBody}</p>
        </div>
      </div>
    );
  }

  const { points, pathD, minPoint, lastPoint, claimedOldY, minLineY } = geometry;
  const activePoint = activeIdx != null ? points[activeIdx] ?? null : null;
  const startDate = formatShortDate(history[0].ts, lang);
  const endDate = formatShortDate(history[history.length - 1].ts, lang);
  const promoColor = dossier.severity === "SIGNAL" ? "#92400e" : "#991b1b";

  // Callout placement mirroring A3 SVG near the latest point without colliding with lines
  const calloutW = Math.max(152, Math.min(206, t.chart.promoStarted.length * 9.5 + 24));
  const calloutX = Math.max(24, PLOT_W - calloutW - 18);
  const calloutY = lastPoint.y > 145 ? 128 : 48;

  const handleSvgKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveIdx((prev) =>
        prev == null ? points.length - 1 : Math.max(0, prev - 1),
      );
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveIdx((prev) =>
        prev == null ? 0 : Math.min(points.length - 1, prev + 1),
      );
    } else if (e.key === "Escape") {
      setActiveIdx(null);
    }
  };

  return (
    <div className="fp-chart-wrap">
      <svg
        className="fp-chart-svg"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        role="img"
        aria-label={`${t.sections.chartTag}: ${startDate} — ${endDate}`}
        tabIndex={0}
        onKeyDown={handleSvgKeyDown}
        onMouseLeave={() => setActiveIdx(null)}
      >
        {/* Cool analytical plot backdrop */}
        <rect x={PLOT_X} y={PLOT_Y} width={PLOT_W} height={PLOT_H} rx={6} fill="#f8fbfd" />

        {/* Subtle period caption inside plot */}
        <text
          x={16}
          y={24}
          fill="#475569"
          fontFamily="var(--fp-font-mono)"
          fontSize="12"
          fontWeight="700"
        >
          {t.chart.beforePromo}
        </text>

        {/* Horizontal hairline gridlines */}
        {[59, 111, 162, 213, 263].map((gy) => (
          <line
            key={gy}
            x1={0}
            y1={gy}
            x2={GRID_RIGHT}
            y2={gy}
            stroke="#e2e8f0"
            strokeWidth="1"
          />
        ))}

        {/* Claimed old price dashed reference */}
        {claimedOldY != null && (
          <>
            <line
              x1={0}
              y1={claimedOldY}
              x2={PLOT_W}
              y2={claimedOldY}
              stroke="#991b1b"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />
            <text
              x={8}
              y={Math.max(42, claimedOldY - 19)}
              fill="#991b1b"
              fontFamily="var(--fp-font-sans)"
              fontSize="13"
              fontWeight="700"
            >
              {t.chart.claimedOld}
            </text>
          </>
        )}

        {/* Historical minimum dashed reference */}
        <line
          x1={0}
          y1={minLineY}
          x2={PLOT_W}
          y2={minLineY}
          stroke="#0e7490"
          strokeWidth="1.4"
          strokeDasharray="4 5"
        />
        <text
          x={14}
          y={Math.min(PLOT_H - 12, minLineY + 22)}
          fill="#0e7490"
          fontFamily="var(--fp-font-sans)"
          fontSize="13"
          fontWeight="700"
        >
          {t.chart.historyMin}
        </text>

        {/* Vertical dashed anchor at latest point */}
        <line
          x1={lastPoint.x}
          y1={0}
          x2={lastPoint.x}
          y2={PLOT_H}
          stroke="#64748b"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {/* Step price trajectory */}
        <path
          d={pathD}
          fill="none"
          stroke="#0f172a"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Min observation teal dot */}
        <circle cx={minPoint.x} cy={minPoint.y} r="5.5" fill="#0e7490" />

        {/* Current / promo dot */}
        <circle cx={lastPoint.x} cy={lastPoint.y} r="6.5" fill={promoColor} />

        {/* Callout badge + connector */}
        <line
          x1={lastPoint.x - 6}
          y1={lastPoint.y - 4}
          x2={calloutX + calloutW - 8}
          y2={calloutY + 17}
          stroke={promoColor}
          strokeWidth="1.2"
        />
        <rect
          x={calloutX}
          y={calloutY}
          width={calloutW}
          height={33}
          rx={6}
          fill="#ffffff"
          stroke="#cbd5e1"
          strokeWidth="1"
        />
        <text
          x={calloutX + 10}
          y={calloutY + 22}
          fill={promoColor}
          fontFamily="var(--fp-font-sans)"
          fontSize="14"
          fontWeight="700"
        >
          {dossier.kind === "FAKE_DISCOUNT" ? t.chart.promoStarted : t.chart.promoStartedDate}
        </text>

        {/* Active hover/keyboard highlight */}
        {activePoint && (
          <g>
            <line
              x1={activePoint.x}
              y1={0}
              x2={activePoint.x}
              y2={PLOT_H}
              stroke="#0e7490"
              strokeWidth="1.2"
              strokeDasharray="2 3"
            />
            <circle
              className="fp-chart-point-ring"
              cx={activePoint.x}
              cy={activePoint.y}
              r="8.5"
              fill="none"
              stroke="#0e7490"
              strokeWidth="2"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="4.2"
              fill="#0e7490"
            />
          </g>
        )}

        {/* Interactive invisible hit strips */}
        {points.map((pt, idx) => {
          const stripW = PLOT_W / points.length;
          return (
            <rect
              key={pt.ts}
              className="fp-chart-point-hit"
              x={Math.max(0, pt.x - stripW / 2)}
              y={0}
              width={stripW}
              height={PLOT_H}
              fill="transparent"
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
            />
          );
        })}
      </svg>

      <div className="fp-chart-axis-row">
        <span>{startDate}</span>
        <span>{endDate}</span>
      </div>

      <div className="fp-chart-readout" aria-live="polite">
        {activePoint ? (
          <>
            <span>
              {t.chart.selectedPoint}:{" "}
              <strong>{formatShortDate(activePoint.ts, lang)}</strong>
            </span>
            <strong>{formatCurrency(activePoint.price, lang)}</strong>
          </>
        ) : (
          <span className="fp-sr-only">{t.chart.hoverPrompt}</span>
        )}
      </div>
    </div>
  );
}
