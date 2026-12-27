// SPDX-License-Identifier: MIT
import { useEffect, useRef, type SubmitEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { toParams } from '../lib/filter.ts';
import { useFilter } from '../lib/hooks.ts';

interface Props {
  placeholder?: string;
  /** Tells this search from another one on the same page, for screen readers. */
  area?: string;
}

/** Filters the list of this page while typing; Enter opens the overview with the text. */
export function SearchField({ placeholder = 'Search', area }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const { filter, setFilter } = useFilter();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // The field keeps its own text, because the address follows a moment later. It takes over a
  // change made elsewhere (Clear, Back, the other search field) while nobody types in it.
  useEffect(() => {
    const field = input.current;
    if (field && field !== document.activeElement) field.value = filter.q;
  }, [filter.q]);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const field = input.current;
    if (!field) return;
    field.blur(); // also closes the keyboard of a phone
    if (pathname !== '/') {
      const search = toParams({ ...filter, q: field.value }).toString();
      void navigate({ pathname: '/', search });
    }
  };

  return (
    <form role="search" aria-label={area} onSubmit={submit}>
      <label className="q">
        <span className="vh">Search games</span>
        <input
          ref={input}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder={placeholder}
          defaultValue={filter.q}
          onChange={(event) => {
            setFilter({ ...filter, q: event.target.value });
          }}
        />
      </label>
    </form>
  );
}
