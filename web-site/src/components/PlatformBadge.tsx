// SPDX-License-Identifier: MIT
import type { ReactNode } from 'react';
import type { Platform } from '../data/types.ts';

// Small drawings of the machines, not logos
const DRAWINGS: Record<Platform, ReactNode> = {
  PlayStation: (
    <>
      <path d="M4 11h40v19H4z" fill="#c9ccd1" />
      <path d="M4 26h40v6H4z" fill="#9ca1a9" />
      <circle cx="24" cy="18.5" r="6.5" fill="#dfe1e5" stroke="#8b9098" />
      <circle cx="24" cy="18.5" r="1.7" fill="#8b9098" />
      <circle cx="10" cy="17" r="2" fill="#8b9098" />
      <circle cx="38" cy="17" r="2" fill="#8b9098" />
      <path d="M9 28h10M29 28h10" stroke="#6f747c" strokeWidth="2" />
    </>
  ),
  'PlayStation 2': (
    <>
      <path d="M3 14h42v8H3z" fill="#23262d" />
      <path d="M6 22h36v8H6z" fill="#14161b" />
      <path d="M8 17h16" stroke="#59606d" strokeWidth="2" />
      <path d="M34 17h7" stroke="#4b8dff" strokeWidth="2.5" />
      <path d="M10 26h5M18 26h5" stroke="#4a505b" strokeWidth="2" />
    </>
  ),
  PC: (
    <>
      <path d="M7 5h27v20H7z" fill="#d8cdb4" />
      <path d="M10 8h21v14H10z" fill="#27517a" />
      <path d="M10 22 24 8h7v3L20 22z" fill="#3d74a8" />
      <path d="M15 25h11v4H15z" fill="#b8ab8d" />
      <path d="M5 29h31v5H5z" fill="#d8cdb4" />
      <path d="M37 8h7v26h-7z" fill="#c8bb9d" />
      <path d="M39 12h3M39 15h3" stroke="#7d725a" strokeWidth="1.5" />
    </>
  ),
  Xbox: (
    <>
      <path d="M3 10h42v21H3z" fill="#1c1f1d" />
      <path d="m3 10 16 7v7L3 31M45 10l-16 7v7l16 7" fill="none" stroke="#3f4641" strokeWidth="3" />
      <circle cx="24" cy="20.5" r="5.5" fill="#5fc21b" />
      <circle cx="22.5" cy="19" r="2" fill="#b4f07c" />
    </>
  ),
  'Xbox 360': (
    <>
      <path d="M4 9q20 5 40 0v23q-20-5-40 0z" fill="#eef0ee" stroke="#b4bab4" />
      <path d="M8 16h22" stroke="#a5aca5" strokeWidth="2.5" />
      <circle cx="38" cy="20" r="4" fill="#fff" stroke="#7bc129" strokeWidth="2" />
      <path d="M8 25h12" stroke="#cdd2cd" strokeWidth="2" />
    </>
  ),
};

export function PlatformIcon({ platform }: { platform: Platform }) {
  return (
    <svg className="ico" viewBox="0 0 48 38" aria-hidden="true">
      {DRAWINGS[platform]}
    </svg>
  );
}

export function PlatformBadge({ platform }: { platform: Platform }) {
  return (
    <span className="pf">
      <PlatformIcon platform={platform} />
      {platform}
    </span>
  );
}
