import { useEffect, useMemo, useRef, useState } from 'react';
import { useUi } from '../lib/ui/UiContext';

const CARET_SVG = (
  <svg className="vw-select-caret" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CHECK_SVG = (
  <svg className="vw-select-option-check" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function normalize(text) {
  return (text || '').toString().toLowerCase();
}

export default function SelectMenu({
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  searchable = true,
  disabled = false,
  id,
}) {
  const { t, tf } = useUi();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const searchRef = useRef(null);

  const selected = options.find((option) => String(option.value) === String(value));

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const needle = normalize(query.trim());
    return options.filter((option) => (
      normalize(option.label).includes(needle)
      || normalize(option.hint).includes(needle)
    ));
  }, [options, query]);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  useEffect(() => {
    if (open && searchable && searchRef.current) searchRef.current.focus();
  }, [open, searchable]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const node = listRef.current.querySelector('[data-active="true"]');
    if (node) node.scrollIntoView({ block: 'nearest' });
  }, [highlight, open, filtered.length]);

  const openMenu = () => {
    setQuery('');
    setHighlight(Math.max(0, options.findIndex(
      (option) => String(option.value) === String(value),
    )));
    setOpen(true);
  };

  const commit = (option) => {
    onChange(String(option.value));
    setOpen(false);
  };

  const onKeyDown = (event) => {
    if (disabled) return;
    if (!open) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlight((h) => Math.min(h + 1, filtered.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const option = filtered[highlight];
      if (option) commit(option);
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div className="vw-select-menu" ref={rootRef}>
      <button
        type="button"
        id={id}
        className={`vw-select vw-select-trigger${open ? ' is-open' : ''}`}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={`vw-select-value${selected ? '' : ' is-placeholder'}`}>
          {selected ? (
            <>
              {selected.color && <span className="vw-select-dot" style={{ background: selected.color }} />}
              {t(selected.label)}
            </>
          ) : (
            placeholder
          )}
        </span>
        {CARET_SVG}
      </button>

      {open && (
        <div className="vw-select-pop" role="listbox" aria-label={t(placeholder)}>
          {searchable && options.length > 7 && (
            <input
              ref={searchRef}
              className="vw-select-search"
              type="text"
              placeholder={t('Search...')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlight(0);
              }}
            />
          )}
          <div className="vw-select-list" ref={listRef}>
            {filtered.length === 0 && (
              <div className="vw-select-empty">{t('No matches')}</div>
            )}
            {filtered.map((option, index) => {
              const isSelected = String(option.value) === String(value);
              return (
                <button
                  key={String(option.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-active={index === highlight || undefined}
                  className={`vw-select-option${isSelected ? ' is-selected' : ''}${index === highlight ? ' is-highlighted' : ''}`}
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => commit(option)}
                >
                  {option.color && <span className="vw-select-dot" style={{ background: option.color }} />}
                  <span className="vw-select-option-main">
                    <span className="vw-select-option-label">{t(option.label)}</span>
                    {option.hint && <span className="vw-select-option-hint">{option.hint}</span>}
                  </span>
                  {isSelected && CHECK_SVG}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
