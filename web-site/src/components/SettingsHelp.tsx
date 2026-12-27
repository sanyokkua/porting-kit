// SPDX-License-Identifier: MIT
import { Fragment } from 'react';
import type { HelpSection } from '../data/help.ts';
import { DataTable } from './DataTable.tsx';
import { PictureButton, type OpenPicture } from './PictureSets.tsx';
import { RichText } from './RichText.tsx';

interface Props {
  section: Extract<HelpSection, { kind: 'settings' }>;
  onOpen: OpenPicture;
}

/** How to open the settings menu, what is in it, and its keys. */
export function SettingsHelp({ section, onOpen }: Props) {
  return (
    <>
      <div className="press">
        {section.open.map(({ keys, where }) => (
          <Fragment key={where}>
            <p className="kk">
              <RichText text={keys} />
            </p>
            <p>{where}</p>
          </Fragment>
        ))}
      </div>
      {section.note && <p className="nt">{section.note}</p>}
      <div className="sec">
        {section.pictures.map(({ name, alt, t, b }) => (
          <div key={name}>
            <PictureButton
              shot={{ name, alt }}
              sizes="(max-width: 860px) calc(100vw - 36px), 540px"
              onOpen={onOpen}
            />
            <h3>{t}</h3>
            <p>
              <RichText text={b} />
            </p>
          </div>
        ))}
      </div>
      <DataTable
        labelledBy={section.id}
        head={section.table.head}
        rows={section.table.rows.map((cells) => ({ key: cells.join(), cells }))}
      />
    </>
  );
}
