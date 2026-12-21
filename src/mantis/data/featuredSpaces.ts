/** App origin used by the Mantis workspace UI links. */
export const APP_ORIGIN = 'https://mantis.csail.mit.edu';

/** One featured Space as the front page shows it. */
export interface LandingSpace {
  id: string;
  name: string;
  description: string;
  source: string | null;
  pointCount: number | null;
  category: string | null;
  mapName: string | null;
}

export type SpacePreviewPoint = [x: number, y: number, paletteIndex: number];

export interface SpacePreviewLabel {
  x: number;
  y: number;
  label: string;
  sampled_point_count: number;
}

/** A map preview trimmed to what the Mantis map components draw. */
export interface LandingPreview {
  points: SpacePreviewPoint[];
  palette: string[];
  labels: SpacePreviewLabel[];
  sourcePointCount: number;
}

/**
 * Where "Open" sends a visitor: through sign-in, back to the Space itself.
 *
 * @param spaceId - Space to open after sign-in.
 */
export function landingSpaceHref(spaceId: string): string {
  return `${APP_ORIGIN}/signin/?callbackUrl=${encodeURIComponent(`/space/${spaceId}/`)}`;
}
