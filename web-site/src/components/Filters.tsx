// SPDX-License-Identifier: MIT
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent } from 'react';
import type { Platform } from '../data/types.ts';
import { counts, toggle, type FilterKey } from '../lib/filter.ts';
import { useFilter } from '../lib/hooks.ts';
import { PlatformIcon } from './PlatformBadge.tsx';

const LABEL: Record<FilterKey, string> = {
  platform: 'Platform',
  series: 'Series',
  genre: 'Genre',
  year: 'Year',
  status: 'Status',
};
const MENUS = ['series', 'genre', 'year', 'status'] as const;

/** The choices of one kind, each with the number of games it would show. */
function Choices({ kind }: { kind: FilterKey }) {
  const { filter, setFilter } = useFilter();
  const chosen = filter[kind].map(String);
  return (
    <div
      className={`fc fc-${kind}${kind === 'platform' ? ' pn' : ''}`}
      role="group"
      aria-label={LABEL[kind]}
    >
      {[...counts(filter, kind)].map(([value, n]) => (
        <button
          key={value}
          type="button"
          className={n === 0 ? 'zero' : undefined}
          aria-pressed={chosen.includes(value)}
          // The years are a bar chart, their number is the height of the bar
          aria-label={
            kind === 'year' ? `${value}, ${String(n)} ${n === 1 ? 'game' : 'games'}` : undefined
          }
          style={{ '--n': n } as CSSProperties}
          onClick={() => {
            setFilter(toggle(filter, kind, value));
          }}
        >
          {kind === 'platform' && <PlatformIcon platform={value as Platform} />}
          <span>{value}</span>
          <em>{n}</em>
        </button>
      ))}
    </div>
  );
}

/** The filter menus. One is open at a time; the panel hangs from the row, not from its button. */
function Menus() {
  const { filter } = useFilter();
  const [open, setOpen] = useState<FilterKey | null>(null);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open === null) return;
    row.current?.querySelector('.fc')?.scrollIntoView({ block: 'nearest' });

    const onClick = ({ target }: MouseEvent) => {
      if (target instanceof Node && !row.current?.contains(target)) setOpen(null);
    };
    const onKey = ({ key }: KeyboardEvent) => {
      if (key !== 'Escape') return;
      setOpen(null);
      row.current?.querySelector<HTMLElement>('[aria-expanded=true]')?.focus();
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // An open panel would hide what Tab reaches next. In Safari a click on a button focuses the
  // main element around it, which Tab cannot reach; that is no reason to close.
  const onBlur = ({ relatedTarget: next }: FocusEvent) => {
    if (next instanceof HTMLElement && next.tabIndex >= 0 && !row.current?.contains(next)) {
      setOpen(null);
    }
  };

  return (
    <div className="dds" ref={row} onBlur={onBlur}>
      {MENUS.map((kind) => {
        const chosen = filter[kind];
        const what = chosen.length > 1 ? chosen.length : chosen[0];
        return (
          <div className="dd" key={kind}>
            <button
              type="button"
              className="pn"
              aria-expanded={open === kind}
              onClick={() => {
                setOpen(open === kind ? null : kind);
              }}
            >
              <span>
                {LABEL[kind]}
                {what !== undefined && `: ${String(what)}`}
              </span>
            </button>
            {open === kind && <Choices kind={kind} />}
          </div>
        );
      })}
    </div>
  );
}

export function Filters() {
  return (
    <div className="bar1">
      <Choices kind="platform" />
      <Menus />
    </div>
  );
}
