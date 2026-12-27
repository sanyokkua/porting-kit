// SPDX-License-Identifier: MIT
import { Link, useLocation, type LinkProps } from 'react-router';

type Props = Omit<LinkProps, 'to'> & { to: string; hash?: string };

/** A link to another page of the site. It takes the filter along, so "Games" can bring it back. */
export function PageLink({ to, hash = '', ...rest }: Props) {
  const { search } = useLocation();
  return <Link to={{ pathname: to, search, hash }} {...rest} />;
}
