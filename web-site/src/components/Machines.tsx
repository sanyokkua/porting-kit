// SPDX-License-Identifier: MIT
import { useState } from 'react';
import { translation, type Machine } from '../data/how.ts';
import type { Platform } from '../data/types.ts';
import { PlatformIcon } from './PlatformBadge.tsx';

/** One step of a program on the machine one picks, and its way to the Mac. */
export function Machines({ machines }: { machines: Machine[] }) {
  const [platform, setPlatform] = useState<Platform>('Xbox');
  const machine = machines.find((m) => m.platform === platform);
  return (
    <>
      <div className="seg" role="group" aria-label="Machine">
        {machines.map((m) => (
          <button
            key={m.platform}
            type="button"
            aria-pressed={m.platform === platform}
            onClick={() => {
              setPlatform(m.platform);
            }}
          >
            <PlatformIcon platform={m.platform} />
            <span>{m.platform}</span>
          </button>
        ))}
      </div>
      {machine && (
        <ol className="chain">
          {translation(machine).map(({ label, code, text }) => (
            <li key={label}>
              <small>{label}</small>
              <code>{code}</code>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
