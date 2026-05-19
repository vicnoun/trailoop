import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import dynamic from 'next/dynamic';
import { supabaseServer } from '@/lib/supabase-server';
import { Rating } from '@/components/Rating';
import ElevationProfile from '@/components/ElevationProfile';
import { PhotoGallery } from '@/components/PhotoGallery';
import { CommentSection } from '@/components/CommentSection';
import { pickLocaleText, formatKm, formatM } from '@/lib/format';
import type { Trace } from '@/types/db';

const TraceMap = dynamic(() => import('@/components/TraceMap'), { ssr: false });

export const revalidate = 0;

export default async function TraceDetail({
  params: { locale, id }
}: { params: { locale: string; id: string } }) {
  const t = await getTranslations('Trace');
  const sb = supabaseServer();

  const { data: traceRaw } = await sb.from('traces').select('*').eq('id', id).single();
  if (!traceRaw) notFound();
  const trace = traceRaw as unknown as Trace;

  const { data: photosRaw } = await sb
    .from('trace_photos')
    .select('storage_path, caption')
    .eq('trace_id', id)
    .order('position');
  const photos = (photosRaw ?? []).map((p: any) => ({
    url: sb.storage.from('photos').getPublicUrl(p.storage_path).data.publicUrl,
    caption: p.caption
  }));

  const { data: author } = await sb
    .from('profiles')
    .select('display_name')
    .eq('id', trace.author_id)
    .single();

  const gpxUrl = sb.storage.from('gpx').getPublicUrl(trace.gpx_path).data.publicUrl;
  const title = pickLocaleText(trace.title, locale);
  const desc = pickLocaleText(trace.description, locale);

  return (
    <article className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <header>
        {trace.status !== 'approved' && (
          <div className="mb-3 inline-block px-3 py-1 rounded text-xs bg-amber-100 text-amber-800">
            {t(`status.${trace.status}` as any)}
          </div>
        )}
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-sm text-gray-600 mt-1">
          {t('by')} <span className="font-medium">{author?.display_name ?? '—'}</span> · {trace.region}
        </p>
      </header>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label={t('distance')} value={`${formatKm(trace.distance_km)} km`} />
        <Stat label={t('elevationGain')} value={`↑ ${formatM(trace.elevation_gain_m)} m`} />
        <Stat label={t('elevationLoss')} value={`↓ ${formatM(trace.elevation_loss_m)} m`} />
        <Stat label={t('avgSlope')} value={`${trace.avg_slope_m_per_km.toFixed(1)} m/km`} />
      </section>

      <section className="grid sm:grid-cols-3 gap-3">
        <RatingBox label={t('difficulty')} v={trace.difficulty} />
        <RatingBox label={t('technicality')} v={trace.technicality} />
        <RatingBox label={t('beauty')} v={trace.beauty} />
      </section>

      {desc && (
        <section>
          <p className="whitespace-pre-wrap leading-relaxed text-gray-800">{desc}</p>
        </section>
      )}

      <section>
        <h2 className="text-xl font-semibold mb-3">{t('map')}</h2>
        <TraceMap geojson={trace.preview_geojson} bbox={trace.bbox} />
        <div className="mt-2">
          <a href={gpxUrl} download className="inline-block text-sm text-brand-700 hover:underline">
            ↓ {t('downloadGpx')}
          </a>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3">{t('elevationProfile')}</h2>
        <ElevationProfile data={trace.elevation_profile} />
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3">{t('photos')}</h2>
        {photos.length ? <PhotoGallery photos={photos} /> : <p className="text-sm text-gray-500">{t('noPhotos')}</p>}
      </section>

      <CommentSection traceId={trace.id} />
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border rounded p-3">
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className="text-lg font-semibold mt-0.5">{value}</div>
    </div>
  );
}

function RatingBox({ label, v }: { label: string; v: number }) {
  return (
    <div className="bg-white border rounded p-3">
      <div className="text-xs uppercase tracking-wide text-gray-500 mb-1">{label}</div>
      <Rating value={v} />
    </div>
  );
}
