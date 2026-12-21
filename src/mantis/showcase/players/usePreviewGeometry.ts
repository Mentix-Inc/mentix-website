'use client';

import { useEffect, useState } from 'react';

import { buildMapGeometry, type MapGeometry, type MapGeometryOptions } from '../../visuals/mapGeometry';
import { loadPreview } from '../../visuals/previewCache';

export { clearPreviewCache } from '../../visuals/previewCache';

/**
 * The map geometry of a featured Space, from its cached same-origin preview.
 * Null until it arrives, and null if the Space has no preview.
 *
 * @param spaceId - Featured Space id, or null for none.
 * @param options - Sampling and placement bounds.
 */
export function usePreviewGeometry(spaceId: string | null, options?: MapGeometryOptions): MapGeometry | null {
    const [geometry, setGeometry] = useState<{ id: string; value: MapGeometry } | null>(null);
    const maxPoints = options?.maxPoints;
    const maxLabels = options?.maxLabels;
    useEffect(() => {
        if (!spaceId) return undefined;
        let cancelled = false;
        loadPreview(spaceId).then((preview) => {
            if (cancelled || !preview || preview.points.length === 0) return;
            setGeometry({ id: spaceId, value: buildMapGeometry(preview, { maxPoints, maxLabels }) });
        });
        return () => {
            cancelled = true;
        };
    }, [spaceId, maxPoints, maxLabels]);
    return geometry?.id === spaceId ? geometry.value : null;
}
