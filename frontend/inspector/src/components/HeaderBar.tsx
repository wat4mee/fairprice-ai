import { useEffect, useRef } from 'react';
import { closeLanguageMenu, htmlLang, LANGUAGE_OPTIONS, languageMenuKey } from '../../../shared/uzbek';
import '../../../shared/language-menu.css';
import { type Lang, type TranslationDict } from "../i18n/translations";

interface HeaderBarProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  t: TranslationDict;
}

export function HeaderBar({ lang, onLangChange, t }: HeaderBarProps) {
  const menu = useRef<HTMLDetailsElement>(null);
  const active = LANGUAGE_OPTIONS.find(option => option.code === lang)!;
  useEffect(() => {
    const close = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) closeLanguageMenu(menu.current, false) };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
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
        <details className="language-picker" ref={menu} onKeyDown={languageMenuKey}
          onBlur={event => { const to = event.relatedTarget as Node | null; if (to && !event.currentTarget.contains(to)) closeLanguageMenu(menu.current, false) }}>
          <summary aria-label={`${t.langGroupLabel}: ${active.label}`}><span className="language-flag" aria-hidden="true">{active.flag}</span><span>{active.label}</span>
            <svg className="language-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg></summary>
          <div className="language-options" role="group" aria-label={t.langGroupLabel}>{LANGUAGE_OPTIONS.map(option =>
            <button type="button" key={option.code} lang={htmlLang(option.code)} aria-label={option.name}
              aria-pressed={lang === option.code} onClick={() => { onLangChange(option.code); closeLanguageMenu(menu.current) }}>
              {option.label}<span aria-hidden="true">{lang === option.code ? '✓' : ''}</span>
            </button>)}</div>
        </details>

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
