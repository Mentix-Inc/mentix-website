import { showcaseSpaces } from '../../data/showcase';
import type { LandingPreview } from '../data/featuredSpaces';

const cache = new Map<string, LandingPreview>();

/** Forget every cached preview. */
export function clearPreviewCache(): void {
  cache.clear();
}

/**
 * A featured Space's preview from the site's local snapshot data (the same
 * preview payload the Mantis home page serves for each featured Space).
 *
 * @param spaceId - Featured Space id.
 * @returns The preview, or null when the Space is unknown.
 */
export function loadPreview(spaceId: string): Promise<LandingPreview | null> {
  const cached = cache.get(spaceId);
  if (cached) return Promise.resolve(cached);
  const space = showcaseSpaces.find((entry) => entry.id === spaceId);
  if (!space) return Promise.resolve(null);
  const p = space.preview;
  const preview: LandingPreview = {
    points: p.points,
    palette: p.palette,
    labels: p.labels.map((label) => ({
      x: label.x,
      y: label.y,
      label: label.label,
      sampled_point_count: label.sampled_point_count,
    })),
    sourcePointCount: p.sourcePointCount,
  };
  cache.set(spaceId, preview);
  return Promise.resolve(preview);
}
