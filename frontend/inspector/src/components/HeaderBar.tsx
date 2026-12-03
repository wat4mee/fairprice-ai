import { type Lang, type TranslationDict } from "../i18n/translations";

interface HeaderBarProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  t: TranslationDict;
}

const LANG_OPTIONS: { code: Lang; shortLabel: string; fullLabel: string }[] = [
  { code: "uz", shortLabel: "UZ", fullLabel: "O‘zbekcha" },
  { code: "ru", shortLabel: "RU", fullLabel: "Русский" },
  { code: "en", shortLabel: "EN", fullLabel: "English" },
];

export function HeaderBar({ lang, onLangChange, t }: HeaderBarProps) {
  return (
    <>
      <div className="fp-demo-banner">
        <i className="fp-demo-dot" aria-hidden="true" />
        <span>{t.demoBadge}</span>
      </div>
      <header className="fp-top">
        <div className="fp-top-inner">
          <div className="fp-brand-group">
            <a
              href="/regulator/"
              className="fp-brand"
              aria-label={`FairPrice — ${t.kicker}`}
              onClick={(event) => {
                // Логотип ведёт на панель; если мы уже на ней — обновляем страницу.
                if (window.location.pathname.replace(/\/+$/, "") === "/regulator") {
                  event.preventDefault();
                  window.location.reload();
                }
              }}
            >
              <span className="fp-brand-name">FairPrice</span>
            </a>
            <span className="fp-kicker-label">{t.kicker}</span>
          </div>

          <div className="fp-header-nav">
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
          </div>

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
                lang={opt.code}
                aria-label={opt.fullLabel}
                title={opt.fullLabel}
                aria-pressed={lang === opt.code}
                data-lang={opt.code}
                onClick={() => onLangChange(opt.code)}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>
        </div>
      </header>
    </>
  );
}
