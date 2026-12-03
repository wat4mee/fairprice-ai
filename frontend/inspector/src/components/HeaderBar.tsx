import { useEffect, useRef } from 'react';
import { closeLanguageMenu, htmlLang, LANGUAGE_FLAG_SHAPES, LANGUAGE_OPTIONS, languageMenuKey, type FlagCode } from '../../../shared/uzbek';
import '../../../shared/language-menu.css';
import { type Lang, type TranslationDict } from "../i18n/translations";

function LanguageFlagIcon({ flag }: { flag: FlagCode }) {
  return (
    <span className="language-flag" data-flag={flag} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" focusable="false" aria-hidden="true">
        {LANGUAGE_FLAG_SHAPES[flag].map((shape, idx) =>
          shape.tag === 'circle' ? (
            <circle key={idx} cx={shape.cx} cy={shape.cy} r={shape.r} fill={shape.fill} />
          ) : (
            <path
              key={idx}
              d={shape.d}
              fill={shape.fill ?? 'none'}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
            />
          ),
        )}
      </svg>
    </span>
  );
}

interface HeaderBarProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  t: TranslationDict;
  unreadNoticesCount?: number;
  onOpenNotices?: () => void;
}

export function HeaderBar({
  lang,
  onLangChange,
  t,
  unreadNoticesCount = 0,
  onOpenNotices,
}: HeaderBarProps) {
  const menu = useRef<HTMLDetailsElement>(null);
  const active = LANGUAGE_OPTIONS.find(option => option.code === lang)!;
  const bellLabel =
    unreadNoticesCount > 0
      ? t.notifications.bellUnreadLabel.replace("{count}", String(unreadNoticesCount))
      : t.notifications.bellLabel;
  useEffect(() => {
    const close = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) closeLanguageMenu(menu.current, false) };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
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
            {onOpenNotices && (
              <button
                type="button"
                className="fp-notif-bell"
                aria-label={bellLabel}
                title={bellLabel}
                onClick={onOpenNotices}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                {unreadNoticesCount > 0 && (
                  <span className="fp-notif-badge" aria-hidden="true">
                    {unreadNoticesCount > 99 ? "99+" : unreadNoticesCount}
                  </span>
                )}
              </button>
            )}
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

          <details className="language-picker" ref={menu} onKeyDown={languageMenuKey}
            onBlur={event => { const to = event.relatedTarget as Node | null; if (to && !event.currentTarget.contains(to)) closeLanguageMenu(menu.current, false) }}>
            <summary aria-label={`${t.langGroupLabel}: ${active.label}`}><LanguageFlagIcon flag={active.flag} /><span>{active.label}</span>
              <svg className="language-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg></summary>
            <div className="language-options" role="group" aria-label={t.langGroupLabel}>{LANGUAGE_OPTIONS.map(option =>
              <button type="button" key={option.code} lang={htmlLang(option.code)} aria-label={option.name}
                aria-pressed={lang === option.code} onClick={() => { onLangChange(option.code); closeLanguageMenu(menu.current) }}>
                {option.label}<span aria-hidden="true">{lang === option.code ? '✓' : ''}</span>
              </button>)}</div>
          </details>
        </div>
      </header>
    </>
  );
}
