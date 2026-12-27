// SPDX-License-Identifier: MIT
import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type TouchEvent,
} from 'react';
import type { Pic } from '../data/types.ts';
import { Picture } from './Picture.tsx';

/** `alt` is what is to see, where the caption does not say it. */
export type ViewerPic = Pic & { caption: string; alt?: string };

interface Props {
  pics: ViewerPic[];
  /** The place in `pics` of the first one to show. */
  start: number;
  /** Called once, when the visitor closes it. Not called when the page takes it away. */
  onClose: () => void;
  /** Called with the place of the picture after each step to another one. */
  onMove?: (picture: number) => void;
  /** The name of the dialog. */
  label?: string;
}

const STEPS: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };

/** Pictures in full size over the page. It is open for as long as it is drawn. */
export function Viewer({ pics, start, onClose, onMove, label = 'Pictures' }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(start % pics.length);
  const closed = useEffectEvent(onClose);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const opener = document.activeElement;
    const place = window.scrollY;
    // The event comes later: by then React may have opened the dialog again (strict mode)
    const report = () => {
      if (element.open) return;
      // Firefox puts a page that may scroll again at the top for a moment, and the step back
      // would keep that place
      if (window.scrollY === 0) window.scrollTo(0, place);
      closed();
    };
    element.addEventListener('close', report);
    element.showModal();
    return () => {
      element.removeEventListener('close', report);
      // Gives the focus back, which taking the element away would not do
      element.close();
      // The step back to an address with a section takes the focus away again in Firefox
      if (document.activeElement === document.body && opener instanceof HTMLElement) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  const shown = pics[index];
  if (!shown) return null;
  const many = pics.length > 1;
  const place = String(index + 1);
  const go = (step: number) => {
    const next = (index + step + pics.length) % pics.length;
    setIndex(next);
    onMove?.(next);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (step === undefined) return;
    event.preventDefault();
    // A key held down would change the address too often for Safari (100 times in 30 seconds)
    if (!event.repeat) go(step);
  };

  // The dialog has no padding, so only the area around it has the dialog itself as target.
  // Safari has no closedby="any". The second click of a double click on a picture closes nothing.
  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    const outside = event.target === event.currentTarget && pressedOutside.current;
    if (outside && event.detail < 2) event.currentTarget.close();
  };

  // A pinch is no swipe, and in an enlarged picture one finger moves the picture
  const onTouchStart = ({ touches }: TouchEvent) => {
    const finger = touches[0];
    const enlarged = (window.visualViewport?.scale ?? 1) > 1.01;
    touch.current =
      finger && touches.length === 1 && !enlarged ? { x: finger.clientX, y: finger.clientY } : null;
  };
  const onTouchEnd = ({ changedTouches }: TouchEvent) => {
    const finger = changedTouches[0];
    if (!touch.current || !finger) return;
    const x = finger.clientX - touch.current.x;
    const y = finger.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) go(-Math.sign(x));
  };

  const box = {
    '--width': `${String(shown.width)}px`,
    '--ratio': shown.width / shown.height,
  } as CSSProperties;
  return (
    <dialog
      ref={dialog}
      className="viewer"
      aria-label={label}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={onClick}
    >
      <div className="shot" style={box} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <Picture
          key={shown.base}
          pic={shown}
          alt={shown.alt ?? ''}
          sizes={`min(${String(shown.width)}px, 96vw, 1440px)`}
          priority
        />
        {/* Read at each step. A picture has a text of its own only when it says more */}
        <p aria-live="polite" aria-atomic="true">
          {many && <span className="vh">{`Picture ${place} of ${String(pics.length)}. `}</span>}
          {shown.caption}
        </p>
      </div>
      <div className="vb">
        {many && (
          <button
            type="button"
            onClick={() => {
              go(-1);
            }}
          >
            Previous
          </button>
        )}
        <span aria-hidden="true">{many && `${place} / ${String(pics.length)}`}</span>
        {many && (
          <button
            type="button"
            onClick={() => {
              go(1);
            }}
          >
            Next
          </button>
        )}
        <button type="button" className="x" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
    </dialog>
  );
}
