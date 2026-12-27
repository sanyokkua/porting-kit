// SPDX-License-Identifier: MIT
import type { Part, Text } from '../data/types.ts';
import { PAGES } from '../site.ts';
import { PageLink } from './PageLink.tsx';

function Piece({ part }: { part: Part }) {
  if (typeof part === 'string') return part;
  if ('b' in part) return <b>{part.b}</b>;
  if ('k' in part) return <kbd>{part.k}</kbd>;
  if ('c' in part) return <code>{part.c}</code>;
  return (
    <PageLink to={`/${PAGES.install}/`} hash={part.hash}>
      {part.a}
    </PageLink>
  );
}

/** A text of the content files with its bold words, keys, code and links. */
export function RichText({ text }: { text: Text }) {
  if (typeof text === 'string') return text;
  return text.map((part, i) => <Piece key={i} part={part} />);
}
