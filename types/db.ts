export type LocaleText = { fr?: string; nl?: string; en?: string };

export type TraceStatus = 'pending' | 'approved' | 'rejected';
export type TraceKind = 'trail' | 'gravel' | 'both';

export interface Profile {
  id: string;
  display_name: string;
  role: 'user' | 'admin';
  created_at: string;
}

export interface Trace {
  id: string;
  author_id: string;
  status: TraceStatus;
  title: LocaleText;
  description: LocaleText;
  kind: TraceKind;
  region: string;
  start_location: string | null;
  difficulty: number;
  technicality: number;
  beauty: number;
  distance_km: number;
  elevation_gain_m: number;
  elevation_loss_m: number;
  avg_slope_m_per_km: number;
  gpx_path: string;
  bbox: { minLat: number; minLng: number; maxLat: number; maxLng: number } | null;
  preview_geojson: GeoJSON.LineString | null;
  elevation_profile: { d: number; e: number }[] | null;
  created_at: string;
  approved_at: string | null;
  approved_by: string | null;
}

export interface TracePhoto {
  id: string;
  trace_id: string;
  storage_path: string;
  caption: string | null;
  position: number;
  created_at: string;
}

export interface Comment {
  id: string;
  trace_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author?: Pick<Profile, 'display_name'>;
}

export const BELGIUM_REGIONS = [
  'Ardennes',
  'Hautes Fagnes',
  'Famenne',
  'Condroz',
  'Brabant Wallon',
  'Hainaut',
  'Pays de Liège',
  'Luxembourg',
  'Namurois',
  'Brabant Flamand',
  'Limburg',
  'Anvers',
  'Flandre Occidentale',
  'Flandre Orientale',
  'Bruxelles'
] as const;
export type BelgiumRegion = (typeof BELGIUM_REGIONS)[number];
