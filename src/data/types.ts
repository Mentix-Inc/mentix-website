export type PreviewPoint = [number, number, number];

export interface PreviewLabel {
  x: number;
  y: number;
  label: string;
  sampled_point_count: number;
}

export interface SpacePreview {
  points: PreviewPoint[];
  palette: string[];
  labels: PreviewLabel[];
  sourcePointCount: number;
}

export interface ShowcaseSpace {
  rank: number;
  id: string;
  name: string;
  category: string;
  points: number;
  description: string;
  source: string;
  preview: SpacePreview;
}
