// SPDX-License-Identifier: MIT
import { AllChecksums, DiscTable } from '../components/DiscTables.tsx';
import { InstallSteps } from '../components/InstallSteps.tsx';
import { PageLink } from '../components/PageLink.tsx';
import { PictureSets, type OpenPicture, type SharedShot } from '../components/PictureSets.tsx';
import { RemoveSteps } from '../components/RemoveSteps.tsx';
import { RichText } from '../components/RichText.tsx';
import { SettingsHelp } from '../components/SettingsHelp.tsx';
import { Terms } from '../components/Terms.tsx';
import { HELP, HELP_INTRO, type HelpSection } from '../data/help.ts';
import { usePageTitle } from '../lib/hooks.ts';
import { PAGES } from '../site.ts';

/** The pictures of one step follow each other, and those of the settings menu. */
const SETS: SharedShot[][] = HELP.flatMap((section) => {
  if (section.kind === 'install') {
    return section.steps.flatMap(({ pictures }) => (pictures ? [pictures] : []));
  }
  if (section.kind === 'settings') {
    return [
      section.pictures.map(({ name, alt, t, b }) => ({
        name,
        alt,
        caption: typeof b === 'string' ? `${t}: ${b}` : t,
      })),
    ];
  }
  return [];
});

export function Help() {
  usePageTitle('Install and help');
  return (
    <div className="pg">
      <div className="ph">
        <h1>{HELP_INTRO.t}</h1>
        <p>
          <RichText text={HELP_INTRO.b} />
        </p>
        <nav className="jump" aria-label="On this page">
          {HELP.map(
            ({ id, menu }) =>
              menu && (
                <PageLink key={id} to={`/${PAGES.install}/`} hash={`#${id}`}>
                  {menu}
                </PageLink>
              ),
          )}
        </nav>
      </div>
      <PictureSets sets={SETS} label="Pictures of the installer and the settings menu">
        {(open) =>
          HELP.map((section) => (
            <section key={section.id}>
              {section.kind === 'checksums' ? (
                <AllChecksums section={section} />
              ) : (
                <>
                  <h2 id={section.id}>{section.title}</h2>
                  {section.lead && <p className="ld">{section.lead}</p>}
                  <Content section={section} onOpen={open} />
                </>
              )}
            </section>
          ))
        }
      </PictureSets>
    </div>
  );
}

function Content({ section, onOpen }: { section: HelpSection; onOpen: OpenPicture }) {
  switch (section.kind) {
    case 'install':
      return <InstallSteps section={section} onOpen={onOpen} />;
    case 'terms':
      return (
        <>
          <Terms terms={section.terms} />
          {section.note && <p className="nt">{section.note}</p>}
        </>
      );
    case 'settings':
      return <SettingsHelp section={section} onOpen={onOpen} />;
    case 'remove':
      return <RemoveSteps section={section} />;
    case 'questions':
      return (
        <div className="faq">
          {section.terms.map(({ t, b }) => (
            <div key={t}>
              <h3>{t}</h3>
              <p>
                <RichText text={b} />
              </p>
            </div>
          ))}
        </div>
      );
    case 'discs':
      return <DiscTable section={section} />;
    default:
      return null;
  }
}
