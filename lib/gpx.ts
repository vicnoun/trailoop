// Lightweight GPX parser + derived metrics. Pure functions, browser & server-safe.

export interface GpxPoint {
  lat: number;
  lng: number;
  ele: number | null;
}

export interface GpxAnalysis {
  points: GpxPoint[];
  distance_km: number;
  elevation_gain_m: number;
  elevation_loss_m: number;
  avg_slope_m_per_km: number;
  bbox: { minLat: number; minLng: number; maxLat: number; maxLng: number };
  preview_geojson: { type: 'LineString'; coordinates: [number, number][] };
  elevation_profile: { d: number; e: number }[];
}

/** Parse a GPX XML string into points using DOMParser (browser) or regex fallback (server). */
export function parseGpx(xml: string): GpxPoint[] {
  // Try DOMParser when available
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const nodes = Array.from(doc.getElementsByTagName('trkpt'));
    if (nodes.length === 0) {
      // also accept <rtept> / <wpt>
      nodes.push(...Array.from(doc.getElementsByTagName('rtept')));
    }
    return nodes.map((n) => {
      const lat = parseFloat(n.getAttribute('lat') ?? '0');
      const lng = parseFloat(n.getAttribute('lon') ?? '0');
      const eleEl = n.getElementsByTagName('ele')[0];
      const ele = eleEl ? parseFloat(eleEl.textContent ?? '0') : null;
      return { lat, lng, ele };
    });
  }
  // Server regex fallback
  const re = /<trkpt[^>]*lat="([\-0-9.]+)"[^>]*lon="([\-0-9.]+)"[^>]*>([\s\S]*?)<\/trkpt>/g;
  const pts: GpxPoint[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    const lat = parseFloat(m[1]);
    const lng = parseFloat(m[2]);
    const eleMatch = /<ele>([\-0-9.]+)<\/ele>/.exec(m[3]);
    pts.push({ lat, lng, ele: eleMatch ? parseFloat(eleMatch[1]) : null });
  }
  return pts;
}

function haversine(a: GpxPoint, b: GpxPoint): number {
  const R = 6371; // km
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Smooth elevation series with simple moving average (windowSize odd). */
function smooth(arr: number[], windowSize = 5): number[] {
  if (arr.length === 0) return [];
  const half = Math.floor(windowSize / 2);
  return arr.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let j = Math.max(0, i - half); j <= Math.min(arr.length - 1, i + half); j++) {
      sum += arr[j];
      n++;
    }
    return sum / n;
  });
}

/** Douglas-Peucker simplification on lat/lng polyline. */
function simplify(points: { lat: number; lng: number }[], tolerance = 0.0001): { lat: number; lng: number }[] {
  if (points.length < 3) return points;
  const sqDist = (p1: any, p2: any, p: any) => {
    const x = p1.lng, y = p1.lat;
    let dx = p2.lng - x, dy = p2.lat - y;
    if (dx !== 0 || dy !== 0) {
      const t = ((p.lng - x) * dx + (p.lat - y) * dy) / (dx * dx + dy * dy);
      if (t > 1) { return (p.lng - p2.lng) ** 2 + (p.lat - p2.lat) ** 2; }
      else if (t > 0) { dx = (p.lng - (x + dx * t)); dy = (p.lat - (y + dy * t)); return dx*dx + dy*dy; }
    }
    return (p.lng - x) ** 2 + (p.lat - y) ** 2;
  };
  const tolSq = tolerance * tolerance;
  const keep = new Array(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop()!;
    let maxD = 0, idx = -1;
    for (let k = i + 1; k < j; k++) {
      const d = sqDist(points[i], points[j], points[k]);
      if (d > maxD) { maxD = d; idx = k; }
    }
    if (maxD > tolSq && idx !== -1) {
      keep[idx] = true;
      stack.push([i, idx], [idx, j]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

export function analyzeGpx(xml: string): GpxAnalysis {
  const points = parseGpx(xml);
  if (points.length < 2) {
    throw new Error('GPX has fewer than 2 points');
  }

  let dist = 0;
  const cumDist: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    dist += haversine(points[i - 1], points[i]);
    cumDist.push(dist);
  }

  // Elevation gain/loss with smoothing + threshold to reduce noise
  const elesRaw = points.map((p) => p.ele ?? 0);
  const eles = smooth(elesRaw, 5);
  let gain = 0, loss = 0;
  const THRESHOLD = 1; // m, ignore tiny noise
  let lastSig = eles[0];
  for (let i = 1; i < eles.length; i++) {
    const delta = eles[i] - lastSig;
    if (Math.abs(delta) >= THRESHOLD) {
      if (delta > 0) gain += delta;
      else loss += -delta;
      lastSig = eles[i];
    }
  }

  // Bounding box
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }

  // Simplified preview line (max ~500 pts)
  const simplified = simplify(points, 0.00015);
  const preview_geojson = {
    type: 'LineString' as const,
    coordinates: simplified.map((p) => [p.lng, p.lat] as [number, number])
  };

  // Elevation profile sampled to ~200 points
  const targetSamples = 200;
  const step = Math.max(1, Math.floor(points.length / targetSamples));
  const elevation_profile: { d: number; e: number }[] = [];
  for (let i = 0; i < points.length; i += step) {
    elevation_profile.push({ d: +cumDist[i].toFixed(2), e: Math.round(eles[i]) });
  }
  // Always include final point
  const last = points.length - 1;
  if (elevation_profile[elevation_profile.length - 1]?.d !== +cumDist[last].toFixed(2)) {
    elevation_profile.push({ d: +cumDist[last].toFixed(2), e: Math.round(eles[last]) });
  }

  const distance_km = +dist.toFixed(2);
  const avg_slope_m_per_km = distance_km > 0 ? +(gain / distance_km).toFixed(2) : 0;

  return {
    points,
    distance_km,
    elevation_gain_m: Math.round(gain),
    elevation_loss_m: Math.round(loss),
    avg_slope_m_per_km,
    bbox: { minLat, minLng, maxLat, maxLng },
    preview_geojson,
    elevation_profile
  };
}
