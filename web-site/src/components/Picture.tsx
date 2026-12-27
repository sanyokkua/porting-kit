// SPDX-License-Identifier: MIT
import type { Pic } from '../data/types.ts';

interface Props {
  pic: Pic;
  alt: string;
  /** The width it is shown at, as in the `sizes` attribute. */
  sizes: string;
  /** For the main picture of the first screen: loaded at once instead of when it comes near. */
  priority?: boolean;
}

export function Picture({ pic, alt, sizes, priority = false }: Props) {
  const file = (width: number, type: string) =>
    `${import.meta.env.BASE_URL}img/${pic.base}-${String(width)}.${type}`;
  const set = (type: string) =>
    pic.widths.map((width) => `${file(width, type)} ${String(width)}w`).join(', ');
  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <img
        {...(priority ? { fetchPriority: 'high' } : { loading: 'lazy' })}
        width={pic.width}
        height={pic.height}
        sizes={sizes}
        srcSet={set('webp')}
        src={file(pic.width, 'webp')}
        alt={alt}
      />
    </picture>
  );
}
