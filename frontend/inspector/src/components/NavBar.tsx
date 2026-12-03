import { type KeyboardEvent, type ReactNode } from "react";
import { type NavTab, type TranslationDict } from "../i18n/translations";

interface NavBarProps {
  activeTab: NavTab;
  unreadMessagesCount: number;
  onTabChange: (tab: NavTab) => void;
  t: TranslationDict;
  rightSlot?: ReactNode;
}

const TAB_ORDER: NavTab[] = [
  "overview",
  "cases",
  "messages",
  "commissions",
  "stores",
  "ai_quality",
];

export function NavBar({
  activeTab,
  unreadMessagesCount,
  onTabChange,
  t,
  rightSlot,
}: NavBarProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = TAB_ORDER[(idx + 1) % TAB_ORDER.length];
      onTabChange(next);
      document.getElementById(`fp-tab-${next}`)?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length];
      onTabChange(prev);
      document.getElementById(`fp-tab-${prev}`)?.focus();
    }
  };

  return (
    <div className="fp-nav-shell">
      <nav className="fp-nav" aria-label={t.navLabel} role="tablist">
        {TAB_ORDER.map((tab, idx) => {
          const selected = activeTab === tab;
          return (
            <button
              key={tab}
              id={`fp-tab-${tab}`}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              className="fp-nav-tab"
              onClick={() => onTabChange(tab)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              <span>{t.tabs[tab]}</span>
              {tab === "messages" && unreadMessagesCount > 0 && (
                <span className="fp-nav-unread" aria-label={`${unreadMessagesCount}`}>
                  {unreadMessagesCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      {rightSlot}
    </div>
  );
}
