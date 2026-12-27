// SPDX-License-Identifier: MIT
import type { Check, Platform, Sum } from '../data/types.ts';
import { bytes } from '../lib/format.ts';
import { CopyButton } from './CopyButton.tsx';

interface RowProps {
  sum: Sum;
  name: string;
  note: string;
  /** What else one has to know about the file. */
  warning?: string | undefined;
}

function Row({ sum, name, note, warning }: RowProps) {
  return (
    <div>
      <dt>
        {name}
        <small>{note}</small>
        {warning && <em>{warning}</em>}
      </dt>
      <dd>
        {sum.kind}: <span>{sum.value}</span>{' '}
        <CopyButton
          text={sum.value}
          label={`Copy the checksum of ${name === 'Disc image' ? 'the disc image' : name}`}
        />
      </dd>
    </div>
  );
}

const Command = ({ kind }: { kind: Sum['kind'] }) => (
  <b>{kind === 'SHA-256' ? 'shasum -a 256' : 'shasum'}</b>
);

interface Props {
  check: Check;
  platform: Platform;
  /** Whether there is an installer that checks the disc. */
  released: boolean;
}

/** The files we tested with, and how to compare them. */
export function Checksums({ check, platform, released }: Props) {
  const { image, programs } = check;
  const [program] = programs;
  // A PC game is on the Mac as a folder of files; the others are compared from a disc image
  const isPc = platform === 'PC';
  return (
    <section>
      <h2>Check your disc</h2>
      <p className="ld">
        A checksum is a fingerprint of a file.{' '}
        {released
          ? 'You don’t have to compare it: the installer checks the disc for you and tells you if it is another edition.'
          : 'There is no installer yet. When there is one, it will check the disc for you and tell you if it is another edition.'}
      </p>
      <dl className="ck">
        {image && (
          <Row
            sum={image}
            name="Disc image"
            warning={image.note}
            note={`The whole file we tested with: ${image.file}, ${bytes(image.bytes)}`}
          />
        )}
        {programs.map((sum, i) => (
          <Row
            key={sum.file}
            sum={sum}
            name={sum.file}
            note={
              i > 0
                ? 'Also accepted'
                : `The game’s main program${isPc ? '' : ', inside the disc image'}`
            }
          />
        ))}
      </dl>
      {image && (
        <p className="cmp">
          To compare the disc image, open Terminal, type <Command kind={image.kind} /> and a space,
          drag your disc image onto the window and press Return. A different result does not mean
          your disc is wrong: copies of the same disc can be stored in different ways.
          {/\(Track \d+\)/.test(image.file) &&
            ' This disc has several tracks, each in a file of its own; the checksum is for the file named above.'}
        </p>
      )}
      {program && (
        <p className="cmp">
          {isPc
            ? 'To compare the game’s main program, use the file from your installed copy'
            : 'The game’s main program is inside your disc image, so you need the file itself to compare it'}
          : open Terminal, type <Command kind={program.kind} /> and a space, drag the file onto the
          window and press Return.
          {!image && ' We don’t have a checksum of the whole disc image yet.'}
        </p>
      )}
    </section>
  );
}
