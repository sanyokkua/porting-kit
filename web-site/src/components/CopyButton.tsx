// SPDX-License-Identifier: MIT
import { useEffect, useRef, useState } from 'react';

const WORDS = {
  ready: { button: 'Copy', spoken: '' },
  copied: { button: 'Copied', spoken: 'Copied' },
  selected: { button: 'Selected, press ⌘C', spoken: 'Selected, press Command C to copy' },
};

/** Selects the element next to the button that shows exactly this text. */
function select(button: HTMLElement, text: string) {
  const near = button.parentElement?.querySelectorAll('span, code') ?? [];
  const shown = [...near].find((element) => element.textContent === text);
  if (shown) getSelection()?.selectAllChildren(shown);
}

/**
 * Copies `text`, which a `<span>` or `<code>` in the same parent has to show: when the browser
 * does not allow copying, that text is selected instead. `label` is the button's full name.
 */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<keyof typeof WORDS>('ready');
  const [clicks, setClicks] = useState(0);

  useEffect(() => {
    if (state === 'ready') return;
    const timer = setTimeout(() => {
      setState('ready');
    }, 2200);
    return () => {
      clearTimeout(timer);
    };
  }, [state, clicks]);

  const say = (result: 'copied' | 'selected') => {
    setState(result);
    setClicks((n) => n + 1);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      say('copied');
    } catch {
      if (button.current) select(button.current, text);
      say('selected');
    }
  };

  const { button: shown, spoken } = WORDS[state];
  return (
    <>
      <button
        ref={button}
        type="button"
        className="btn o"
        aria-label={state === 'ready' ? label : `${shown}. ${label}`}
        onClick={() => void copy()}
      >
        {shown}
      </button>
      <span className="vh" role="status">
        {/* A new element for each click, so that the same words are said again */}
        {spoken && <span key={clicks}>{spoken}</span>}
      </span>
    </>
  );
}
