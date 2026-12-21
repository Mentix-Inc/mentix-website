import type { ShowcaseSpace } from './types';
import pbmc from './spaces/e04dc1dd-7645-5d3d-bdc8-6f17940cd688.json';
import seaad from './spaces/3534de35-2b62-5306-827a-1f2d82bdf6f4.json';
import proteome from './spaces/8b7b3fb7-41de-51a5-a8d2-bb8d29d50038.json';
import kinases from './spaces/4e9a7def-17c5-5e11-9fb6-772e48730dc8.json';
import alzheimers from './spaces/5c33b667-d4ba-5a82-aad5-34e027f2d8a4.json';
import mathlib from './spaces/afc4ec06-c808-534c-9d29-f054bd3309a0.json';
import sp500 from './spaces/c308f79a-ede3-52fc-b6b0-30c391760836.json';

/**
 * The seven featured spaces from the live Mantis front page, with their
 * public preview payloads (points, cluster colours and labels) fetched
 * read-only from mantis.csail.mit.edu on 2026-12-20.
 */
export const showcaseSpaces = [pbmc, seaad, proteome, kinases, alzheimers, mathlib, sp500] as unknown as ShowcaseSpace[];

export const leadSpace = showcaseSpaces[0];

/** Sum of the declared record counts across the seven featured Spaces. */
export const totalMappedRecords = showcaseSpaces.reduce((sum, s) => sum + s.points, 0);

/** Public Mantis sign-in link that opens a Space. */
export function mantisSpaceUrl(id: string): string {
  return `https://mantis.csail.mit.edu/signin/?callbackUrl=${encodeURIComponent(`/space/${id}/`)}`;
}
