// SPDX-License-Identifier: MIT
import type { ReactNode } from 'react';
import { useViewer } from '../lib/hooks.ts';
import { sharedPicture } from '../lib/shared.ts';
import { Picture } from './Picture.tsx';
import { Viewer } from './Viewer.tsx';

/** A picture from screenshots/_shared/. */
export interface SharedShot {
  name: string;
  alt: string;
  /** What the viewer says about it; the `alt` when there is nothing more to say. */
  caption?: string;
  /** The name of the picture that the viewer shows, when this one is only a part of it. */
  full?: string;
}

/** Opens the picture with this name. */
export type OpenPicture = (name: string, opener: HTMLElement) => void;

interface ButtonProps {
  shot: SharedShot;
  /** The width it is shown at, as in the `sizes` attribute. */
  sizes: string;
  onOpen: OpenPicture;
}

/** A picture that opens in full size. */
export function PictureButton({ shot, sizes, onOpen }: ButtonProps) {
  return (
    <button
      type="button"
      onClick={(event) => {
        onOpen(shot.name, event.currentTarget);
      }}
    >
      <Picture pic={sharedPicture(shot.name)} alt={shot.alt} sizes={sizes} />
    </button>
  );
}

interface SetsProps {
  /** Pictures of one set follow each other in the viewer. */
  sets: SharedShot[][];
  /** The name of the viewer. */
  label: string;
  children: (open: OpenPicture) => ReactNode;
}

/** The viewer of a page whose pictures belong to several sets. */
export function PictureSets({ sets, label, children }: SetsProps) {
  const viewer = useViewer();
  const all = sets.flat();
  const current = viewer.start === null ? undefined : all[viewer.start];
  const set = sets.find((shots) => current && shots.includes(current));
  // The history remembers the place among all pictures, the viewer counts within the set
  const first = set?.[0] ? all.indexOf(set[0]) : 0;
  return (
    <>
      {children((name, opener) => {
        viewer.open(
          all.findIndex((shot) => shot.name === name),
          opener,
        );
      })}
      {set && viewer.start !== null && (
        <Viewer
          pics={set.map(({ name, alt, caption, full = name }) => ({
            ...sharedPicture(full),
            // The alt text is the caption where there is none: it is not read twice
            ...(caption ? { caption, alt } : { caption: alt }),
          }))}
          start={viewer.start - first}
          onClose={viewer.close}
          onMove={(picture) => {
            viewer.move(first + picture);
          }}
          label={label}
        />
      )}
    </>
  );
}
