import Link from 'next/link';
import type { Trace } from '@/types/db';
import { pickLocaleText, formatKm, formatM } from '@/lib/format';
import { Rating } from './Rating';

interface Props { trace: Trace; locale: string }

export function TraceCard({ trace, locale }: Props) {
  const title = pickLocaleText(trace.title, locale);
  return (
    <Link
      href={`/${locale}/traces/${trace.id}`}
      className="block bg-white rounded-lg border hover:shadow-md transition-shadow overflow-hidden"
    >
      <MiniMap geojson={trace.preview_geojson} />
      <div className="p-3 space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-semibold leading-tight">{title}</h3>
          <span className="text-xs px-1.5 py-0.5 rounded bg-brand-100 text-brand-800 capitalize">{trace.kind}</span>
        </div>
        <p className="text-xs text-gray-500">{trace.region}</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-700 mt-1">
          <span>{formatKm(trace.distance_km)} km</span>
          <span>↑ {formatM(trace.elevation_gain_m)} m</span>
          <span>↓ {formatM(trace.elevation_loss_m)} m</span>
          <span>{trace.avg_slope_m_per_km.toFixed(0)} m/km</span>
        </div>
        <div className="flex gap-3 mt-2">
          <Rating value={trace.difficulty} label="D" />
          <Rating value={trace.technicality} label="T" />
          <Rating value={trace.beauty} label="B" />
        </div>
      </div>
    </Link>
  );
}

function MiniMap({ geojson }: { geojson: GeoJSON.LineString | null }) {
  if (!geojson || !geojson.coordinates?.length) {
    return <div className="h-32 bg-brand-50 flex items-center justify-center text-brand-300 text-3xl">⛰</div>;
  }
  const coords = geojson.coordinates as [number, number][];
  const lats = coords.map((c) => c[1]);
  const lngs = coords.map((c) => c[0]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const w = 300, h = 128, pad = 8;
  const sx = (lng: number) => pad + ((lng - minLng) / Math.max(0.0001, maxLng - minLng)) * (w - 2 * pad);
  const sy = (lat: number) => h - (pad + ((lat - minLat) / Math.max(0.0001, maxLat - minLat)) * (h - 2 * pad));
  const d = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${sx(c[0]).toFixed(1)} ${sy(c[1]).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-32 bg-brand-50">
      <path d={d} fill="none" stroke="#306f35" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
