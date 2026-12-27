// SPDX-License-Identifier: MIT
import type { HelpSection } from '../data/help.ts';
import { PictureButton, type OpenPicture } from './PictureSets.tsx';
import { RichText } from './RichText.tsx';

interface Props {
  section: Extract<HelpSection, { kind: 'install' }>;
  onOpen: OpenPicture;
}

export function InstallSteps({ section, onOpen }: Props) {
  return (
    <>
      <dl className="need">
        {section.needs.map(({ t, b }) => (
          <div key={t}>
            <dt>{t}</dt>
            <dd>
              <RichText text={b} />
            </dd>
          </div>
        ))}
      </dl>
      <ol className="steps">
        {section.steps.map(({ t, b, special, pictures = [] }, i) => (
          <li key={t}>
            <div className="tx">
              <b>{i + 1}</b>
              <h3>{t}</h3>
              <p>
                <RichText text={b} />
              </p>
              {special && (
                <p>
                  <RichText text={special} />
                </p>
              )}
            </div>
            {pictures.length > 0 && (
              <div className={pictures.length > 1 ? 'pic many' : 'pic'}>
                {pictures.map((picture) => (
                  <figure key={picture.name}>
                    <PictureButton
                      shot={picture}
                      sizes="(max-width: 860px) calc(100vw - 84px), 330px"
                      onOpen={onOpen}
                    />
                    {picture.caption && <figcaption>{picture.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
