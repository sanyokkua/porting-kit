// SPDX-License-Identifier: MIT
import type { Text } from '../data/types.ts';
import { RichText } from './RichText.tsx';

interface Props {
  terms: { t: string; b: Text }[];
  /** For whole sentences: on phones they stand below their word instead of next to it. */
  long?: boolean;
}

/** Words on the left, what they mean on the right. */
export function Terms({ terms, long = false }: Props) {
  return (
    <dl className={long ? 'swap words' : 'swap'}>
      {terms.map(({ t, b }) => (
        <div key={t}>
          <dt>{t}</dt>
          <dd>
            <RichText text={b} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
