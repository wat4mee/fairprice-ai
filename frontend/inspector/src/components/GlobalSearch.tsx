import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { TranslationDict } from "../i18n/translations";
import { searchWorkspace, type SearchResult } from "../search";

interface GlobalSearchProps {
  items: SearchResult[];
  onSelectResult: (item: SearchResult) => void;
  t: TranslationDict;
}

export function GlobalSearch({ items, onSelectResult, t }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const matches = useMemo(() => searchWorkspace(items, query, 8), [items, query]);
  const hasQuery = query.trim().length > 0;

  useEffect(() => {
    setActiveIdx(matches.length > 0 ? 0 : -1);
  }, [matches.length, query]);

  useEffect(() => {
    const onDocPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onGlobalSlash = (e: globalThis.KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("mousedown", onDocPointer);
    window.addEventListener("keydown", onGlobalSlash);
    return () => {
      document.removeEventListener("mousedown", onDocPointer);
      window.removeEventListener("keydown", onGlobalSlash);
    };
  }, []);

  const choose = (item: SearchResult) => {
    setOpen(false);
    setQuery("");
    onSelectResult(item);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      if (matches.length > 0) {
        setActiveIdx((prev) => (prev + 1) % matches.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (matches.length > 0) {
        setActiveIdx((prev) => (prev <= 0 ? matches.length - 1 : prev - 1));
      }
    } else if (e.key === "Enter" && open && activeIdx >= 0 && matches[activeIdx]) {
      e.preventDefault();
      choose(matches[activeIdx]);
    } else if (e.key === "Escape") {
      setOpen(false);
      if (query) setQuery("");
    }
  };

  const showDropdown = open && hasQuery;

  return (
    <div className="fp-search" ref={rootRef}>
      <div className="fp-search-input-wrap">
        <svg
          className="fp-search-icon"
          width="14"
          height="14"
          viewBox="0 0 16 16"
          aria-hidden="true"
        >
          <circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <line x1="11" y1="11" x2="14.5" y2="14.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          className="fp-search-input"
          value={query}
          placeholder={t.search.placeholder}
          aria-label={t.search.ariaLabel}
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={
            showDropdown && activeIdx >= 0 && matches[activeIdx]
              ? `${listboxId}-opt-${activeIdx}`
              : undefined
          }
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
        {hasQuery && (
          <button
            type="button"
            className="fp-search-clear"
            aria-label={t.search.clearLabel}
            onClick={() => {
              setQuery("");
              setOpen(false);
              inputRef.current?.focus();
            }}
          >
            ×
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="fp-search-popover"
          aria-label={t.search.ariaLabel}
        >
          {matches.length === 0 ? (
            <div className="fp-search-empty" role="status">
              {t.search.noResults}
            </div>
          ) : (
            matches.map((item, idx) => (
              <button
                key={item.id}
                id={`${listboxId}-opt-${idx}`}
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                className={`fp-search-option ${idx === activeIdx ? "is-active" : ""}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => choose(item)}
              >
                <span className="fp-search-opt-badge">{item.badge}</span>
                <span className="fp-search-opt-title">{item.title}</span>
                <span className="fp-search-opt-sub">{item.subtitle}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
