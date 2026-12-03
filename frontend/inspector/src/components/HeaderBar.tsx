import { type Lang, type TranslationDict } from "../i18n/translations";

interface HeaderBarProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  t: TranslationDict;
}

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "uz", label: "O‘zbekcha" },
  { code: "ru", label: "Русский" },
  { code: "en", label: "English" },
];

export function HeaderBar({ lang, onLangChange, t }: HeaderBarProps) {
  return (
    <header className="fp-header">
      <div className="fp-brand-group">
        <a
          href="/regulator/"
          className="fp-brand"
          aria-label={`Fair Price — ${t.kicker}`}
          onClick={(event) => {
            // Логотип ведёт на панель; если мы уже на ней — обновляем страницу.
            if (window.location.pathname.replace(/\/+$/, "") === "/regulator") {
              event.preventDefault();
              window.location.reload();
            }
          }}
        >
          {/* Original minimal chamfered price tag mark with two equal fairness lines */}
          <svg
            className="fp-brand-mark"
            width="28"
            height="22"
            viewBox="0 0 28 22"
            aria-hidden="true"
          >
            <path
              d="M6.5 1.5H25.5C26.05 1.5 26.5 1.95 26.5 2.5V19.5C26.5 20.05 26.05 20.5 25.5 20.5H6.5L1.5 11L6.5 1.5Z"
              fill="none"
              stroke="var(--fp-green)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="7.5" cy="11" r="1.6" fill="var(--fp-green)" />
            <line
              x1="12.5"
              y1="8.2"
              x2="21.5"
              y2="8.2"
              stroke="var(--fp-green)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="12.5"
              y1="13.8"
              x2="21.5"
              y2="13.8"
              stroke="var(--fp-green)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span className="fp-brand-name">FairPrice</span>
        </a>
        <span className="fp-kicker-label">{t.kicker}</span>
      </div>

      <div className="fp-header-right">
        <div
          className="fp-lang-switch"
          role="group"
          aria-label={t.langGroupLabel}
        >
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              className="fp-lang-btn"
              aria-pressed={lang === opt.code}
              data-lang={opt.code}
              onClick={() => onLangChange(opt.code)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <a
          href="/app/"
          className="fp-storefront-link"
          onClick={() => {
            try {
              window.localStorage.setItem("lang", lang);
            } catch {
              // Ignore restricted storage
            }
          }}
        >
          <span>{t.toStorefront}</span>
          <svg
            className="fp-storefront-arrow"
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3.5 8h9" />
            <path d="m8.5 3.5 4.5 4.5-4.5 4.5" />
          </svg>
        </a>

        <span className="fp-origin-note">{t.demoBadge}</span>
      </div>
    </header>
  );
}
