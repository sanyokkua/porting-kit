// SPDX-License-Identifier: MIT
import { Fragment } from 'react';
import { Machines } from '../components/Machines.tsx';
import { PageLink } from '../components/PageLink.tsx';
import { PictureButton, PictureSets, type OpenPicture } from '../components/PictureSets.tsx';
import { Terms } from '../components/Terms.tsx';
import { HOW, HOW_INTRO, type HowSection } from '../data/how.ts';
import { usePageTitle } from '../lib/hooks.ts';

type Kind<K extends HowSection['kind']> = Extract<HowSection, { kind: K }>;

const SETS = HOW.flatMap((section) => (section.kind === 'steps' ? [[section.picture]] : []));

export function How() {
  usePageTitle('How it works');
  return (
    <div className="pg">
      <div className="ph">
        <h1>{HOW_INTRO.t}</h1>
        <p>{HOW_INTRO.b}</p>
      </div>
      <PictureSets sets={SETS} label="Picture of the installer">
        {(open) =>
          HOW.map((section) => (
            <section key={section.id} className={section.kind === 'links' ? 'cta' : undefined}>
              <h2 id={section.id}>{section.title}</h2>
              {section.lead && <p className="ld">{section.lead}</p>}
              <Content section={section} onOpen={open} />
              {section.note && <p className="nt">{section.note}</p>}
            </section>
          ))
        }
      </PictureSets>
    </div>
  );
}

function Content({ section, onOpen }: { section: HowSection; onOpen: OpenPicture }) {
  switch (section.kind) {
    case 'machines':
      return <Machines machines={section.machines} />;
    case 'compare':
      return <Compare section={section} />;
    case 'steps':
      return <Steps section={section} onOpen={onOpen} />;
    case 'terms':
      return <Terms terms={section.terms} long={section.id === 'words'} />;
    case 'cards':
      return (
        <div className="own">
          {section.terms.map(({ t, b }) => (
            <div key={t}>
              <h3>{t}</h3>
              <p>{b}</p>
            </div>
          ))}
        </div>
      );
    case 'links':
      return section.links.map(({ text, to }, i) => (
        <PageLink key={to} className={i === 0 ? 'btn' : 'btn o'} to={to}>
          {text}
        </PageLink>
      ));
  }
}

/** The bars show when each one translates and when it plays. */
function Compare({ section: { emulator, ports, legend } }: { section: Kind<'compare'> }) {
  return (
    <>
      <div className="vs">
        <div>
          <h3>{emulator.t}</h3>
          <div className="bar em" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <Fragment key={i}>
                <i />
                <b />
              </Fragment>
            ))}
          </div>
          <p>{emulator.b}</p>
        </div>
        <div>
          <h3>{ports.t}</h3>
          <div className="bar our" aria-hidden="true">
            <i />
            <b />
          </div>
          <p>{ports.b}</p>
        </div>
      </div>
      <p className="key">
        <span>
          <i />
          {legend.translating}
        </span>
        <span>
          <b />
          {legend.playing}
        </span>
      </p>
    </>
  );
}

function Steps({ section, onOpen }: { section: Kind<'steps'>; onOpen: OpenPicture }) {
  const { steps, picture } = section;
  return (
    <div className="split">
      <ol className="ins">
        {steps.map(({ t, b }, i) => (
          <li key={t}>
            <b>{i + 1}</b>
            <div>
              <h3>{t}</h3>
              <p>{b}</p>
            </div>
          </li>
        ))}
      </ol>
      <figure>
        <PictureButton
          shot={{ name: picture.name, alt: picture.alt }}
          sizes="(max-width: 860px) calc(100vw - 36px), 450px"
          onOpen={onOpen}
        />
        <figcaption>{picture.caption}</figcaption>
      </figure>
    </div>
  );
}
