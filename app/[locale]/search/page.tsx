import { supabaseServer } from '@/lib/supabase-server';
import { getTranslations } from 'next-intl/server';
import { FilterPanel } from '@/components/FilterPanel';
import { TraceCard } from '@/components/TraceCard';
import type { Trace } from '@/types/db';

export const dynamic = 'force-dynamic';

interface SP { kind?: string; region?: string; diff?: string; tech?: string; beauty?: string;
  minD?: string; maxD?: string; minE?: string; maxE?: string; sort?: string; }

export default async function SearchPage({
  params: { locale },
  searchParams
}: { params: { locale: string }; searchParams: SP }) {
  const t = await getTranslations('Search');
  const sb = supabaseServer();

  let q = sb.from('traces').select('*').eq('status', 'approved');

  if (searchParams.kind) q = q.eq('kind', searchParams.kind);
  if (searchParams.region) q = q.eq('region', searchParams.region);
  if (searchParams.diff) q = q.gte('difficulty', parseInt(searchParams.diff));
  if (searchParams.tech) q = q.gte('technicality', parseInt(searchParams.tech));
  if (searchParams.beauty) q = q.gte('beauty', parseInt(searchParams.beauty));
  if (searchParams.minD) q = q.gte('distance_km', Number(searchParams.minD));
  if (searchParams.maxD) q = q.lte('distance_km', Number(searchParams.maxD));
  if (searchParams.minE) q = q.gte('elevation_gain_m', Number(searchParams.minE));
  if (searchParams.maxE) q = q.lte('elevation_gain_m', Number(searchParams.maxE));

  const sortMap: Record<string, [string, boolean]> = {
    newest: ['approved_at', false],
    distance: ['distance_km', false],
    elevation: ['elevation_gain_m', false],
    beauty: ['beauty', false]
  };
  const [col, asc] = sortMap[searchParams.sort ?? 'newest'] ?? sortMap.newest;
  q = q.order(col, { ascending: asc });

  const { data } = await q;
  const traces = (data ?? []) as unknown as Trace[];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('title')}</h1>
      <div className="grid md:grid-cols-[260px_1fr] gap-6">
        <aside><FilterPanel /></aside>
        <section>
          <p className="text-sm text-gray-600 mb-3">{t('results', { count: traces.length })}</p>
          {traces.length === 0 ? (
            <p className="text-gray-500">{t('noResults')}</p>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {traces.map((tr) => <TraceCard key={tr.id} trace={tr} locale={locale} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
