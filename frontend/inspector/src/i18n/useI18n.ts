import { baseLang, htmlLang, isUiLang, normalizeLang } from '../../../shared/uzbek';
import { useCallback, useEffect, useState } from "react";
import { TRANSLATIONS, type Lang, type TranslationDict } from "./translations";

export const LANG_STORAGE_KEY = "fairprice.inspector.lang";

const UZ_MONTHS = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];

const RU_MONTHS_GEN = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

const EN_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function isSupportedLang(value: string | null | undefined): value is Lang {
  return isUiLang(value);
}

export function resolveInitialLang(): Lang {
  if (typeof window !== "undefined") {
    const paramLang = new URLSearchParams(window.location.search).get("lang");
    if (isSupportedLang(paramLang)) {
      return normalizeLang(paramLang) as Lang;
    }
    try {
      const stored = window.localStorage.getItem("lang") || window.localStorage.getItem(LANG_STORAGE_KEY);
      if (isSupportedLang(stored)) {
        return normalizeLang(stored) as Lang;
      }
    } catch {
      // Ignore storage access errors in restricted frames
    }
  }
  return "uz-new" as Lang;
}

export function formatCurrency(amount: number | null | undefined, lang: Lang): string {
  if (amount == null || Number.isNaN(amount)) return "—";
  const rounded = Math.round(amount);
  if (lang === "en") {
    return `${rounded.toLocaleString("en-US")} UZS`;
  }
  const spaced = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${spaced} ${TRANSLATIONS[lang].currencyUnit}`;
}

export function formatShortDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const day = d.getUTCDate();
  const monthIdx = d.getUTCMonth();
  if (baseLang(lang) === "uz") {
    return `${day}-${UZ_MONTHS[monthIdx]}`;
  }
  if (lang === "ru") {
    return `${day} ${RU_MONTHS_GEN[monthIdx]}`;
  }
  return `${EN_MONTHS_SHORT[monthIdx]} ${day}`;
}

export function formatDateTimeUtc(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const datePart = formatShortDate(iso, lang);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${datePart}, ${hh}:${mm} UTC`;
}

const TASHKENT_OFFSET_MS = 5 * 3600 * 1000;
const TASHKENT_TZ_LABEL: Record<Lang, string> = {
  uz: "Toshkent",
  "uz-new": "Toşkent",
  ru: "Ташкент",
  en: "Tashkent",
};

/** Formats an epoch ms or ISO timestamp in fixed Asia/Tashkent (UTC+5). */
export function formatTashkentDateTime(
  value: number | string | null | undefined,
  lang: Lang,
): string {
  if (value == null || value === "") return "—";
  const ms = typeof value === "number" ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return "—";
  const shifted = new Date(ms + TASHKENT_OFFSET_MS);
  const day = shifted.getUTCDate();
  const monthIdx = shifted.getUTCMonth();
  const datePart =
    baseLang(lang) === "uz"
      ? `${day}-${UZ_MONTHS[monthIdx]}`
      : lang === "ru"
        ? `${day} ${RU_MONTHS_GEN[monthIdx]}`
        : `${EN_MONTHS_SHORT[monthIdx]} ${day}`;
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${datePart}, ${hh}:${mm} (${TASHKENT_TZ_LABEL[lang]})`;
}

export function formatPercent(value: number | null | undefined, lang: Lang, signed = true): string {
  if (value == null || Number.isNaN(value)) return "—";
  const prefix = signed && value > 0 ? "+" : "";
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(1);
  if (lang === "ru") {
    return `${prefix}${formatted.replace(".", ",")}%`;
  }
  return `${prefix}${formatted}%`;
}

export function useI18n(): {
  lang: Lang;
  t: TranslationDict;
  setLang: (next: Lang) => void;
} {
  const [lang, setLangState] = useState<Lang>(resolveInitialLang);

  const setLang = useCallback((requested: Lang) => {
    const next = normalizeLang(requested) as Lang;
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
      window.localStorage.setItem("lang", next);
    } catch {
      // Ignore storage failures
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", next);
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang);
    document.title = TRANSLATIONS[lang].appTitle;
  }, [lang]);

  return { lang, t: TRANSLATIONS[lang], setLang };
}
