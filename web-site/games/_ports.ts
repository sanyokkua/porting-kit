// SPDX-License-Identifier: MIT
import type { Port } from '../src/data/types.ts';

/** The installers. One port can install several games. */
export const PORTS: Port[] = [
  {
    id: 'nfs-classics-pc',
    repo: 'nfs-classics-pc-recompile',
  },
  {
    id: 'nfs-classics-ps1',
    repo: 'nfs-classics-ps1-recompile',
  },
  { id: 'nfs-hp2', repo: 'nfs-hp2-ps2-port' },
  { id: 'nfsu', repo: 'nfsu-xbox-port' },
  { id: 'nfsu2', repo: 'nfsu2-xbox-port' },
  { id: 'hp1', repo: 'hp1-xbox-port' },
  { id: 'hpcos', repo: 'hpcos-xbox-port' },
  { id: 'hp3-poa', repo: 'hp3-poa-xbox-port' },
  { id: 'hp4-gof', repo: 'hp4-gof-xbox-port' },
  { id: 'hp5-ootp', repo: 'hp5-ootp-x360-port' },
  { id: 'hp6-hbp', repo: 'hp6-hbp-x360-port' },
  { id: 'hp7-dh-part1', repo: 'hp7-dh-part1-x360-port' },
  { id: 'hp7-dh-part2', repo: 'hp7-dh-part2-x360-port' },
  {
    id: 'flatout',
    repo: 'flatout-xbox-port',
  },
  { id: 'futurama', repo: 'futurama-xbox-port' },
  { id: 'nfs-most-wanted', repo: 'nfs-most-wanted-xbox360-port' },
  { id: 'nfs-carbon', repo: 'nfs-carbon-xbox360-port' },
  { id: 'nfs-prostreet', repo: 'nfs-prostreet-xbox360-port' },
  { id: 'nfs-undercover', repo: 'nfs-undercover-xbox360-port' },
  { id: 'kung-fu-panda', repo: 'kung-fu-panda-xbox360-port' },
  { id: 'mirrors-edge', repo: 'mirrors-edge-xbox360-port' },
];
