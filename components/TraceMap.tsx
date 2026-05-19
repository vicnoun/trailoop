'use client';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap } from 'leaflet';

interface Props {
  geojson: GeoJSON.LineString | null;
  bbox?: { minLat: number; minLng: number; maxLat: number; maxLng: number } | null;
  height?: number;
}

export default function TraceMap({ geojson, bbox, height = 420 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    let cancelled = false;
    import('leaflet').then((L) => {
      if (cancelled || !ref.current) return;
      const map = L.map(ref.current).setView([50.5, 4.7], 8);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 18
      }).addTo(map);
      mapRef.current = map;
      if (geojson) {
        const layer = L.geoJSON(geojson as any, {
          style: { color: '#306f35', weight: 4, opacity: 0.85 }
        }).addTo(map);
        if (bbox) {
          map.fitBounds([
            [bbox.minLat, bbox.minLng],
            [bbox.maxLat, bbox.maxLng]
          ], { padding: [20, 20] });
        } else {
          map.fitBounds(layer.getBounds(), { padding: [20, 20] });
        }
        // start/end markers
        const coords = (geojson.coordinates ?? []) as [number, number][];
        if (coords.length) {
          const [sLng, sLat] = coords[0];
          const [eLng, eLat] = coords[coords.length - 1];
          L.circleMarker([sLat, sLng], { radius: 7, color: '#1f6f1f', fillColor: '#3f8b44', fillOpacity: 1 }).addTo(map).bindTooltip('Start');
          L.circleMarker([eLat, eLng], { radius: 7, color: '#7a2222', fillColor: '#c83e3e', fillOpacity: 1 }).addTo(map).bindTooltip('End');
        }
      }
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={ref} style={{ height }} className="w-full rounded-lg border" />;
}
