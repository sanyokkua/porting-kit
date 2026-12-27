// SPDX-License-Identifier: MIT
import type { HelpSection } from '../data/help.ts';
import { sharedPicture } from '../lib/shared.ts';
import { Picture } from './Picture.tsx';
import { RichText } from './RichText.tsx';

type RemoveSection = Extract<HelpSection, { kind: 'remove' }>;

export function RemoveSteps({ section: { steps, note, picture } }: { section: RemoveSection }) {
  return (
    <div className="del">
      <div>
        <ol>
          {steps.map((step, i) => (
            <li key={i}>
              <RichText text={step} />
            </li>
          ))}
        </ol>
        {note && <p className="nt">{note}</p>}
      </div>
      <Picture
        pic={sharedPicture(picture.name)}
        alt={picture.alt}
        sizes="(max-width: 860px) calc(100vw - 90px), 500px"
      />
    </div>
  );
}
