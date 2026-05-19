import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { supabaseServer } from '@/lib/supabase-server';
import { TraceCard } from '@/components/TraceCard';
import type { Trace } from '@/types/db';

export default async function Home({ params: { locale } }: { params: { locale: string } }) {
  const t = await getTranslations('Home');
  const sb = supabaseServer();

  const { data: latestRaw } = await sb
    .from('traces')
    .select('*')
    .eq('status', 'approved')
    .order('approved_at', { ascending: false })
    .limit(6);
  const latest = (latestRaw ?? []) as unknown as Trace[];

  const { count: traceCount } = await sb
    .from('traces')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'approved');

  const { data: regionData } = await sb
    .from('traces')
    .select('region')
    .eq('status', 'approved');
  const regions = new Set((regionData ?? []).map((r: any) => r.region));

  const { data: kmData } = await sb
    .from('traces')
    .select('distance_km')
    .eq('status', 'approved');
  const kmTotal = (kmData ?? []).reduce((s: number, t: any) => s + Number(t.distance_km || 0), 0);

  return (
    <div>
      <section className="bg-gradient-to-b from-brand-700 to-brand-500 text-white">
        <div className="max-w-6xl mx-auto px-4 py-20 text-center">
          <h1 className="text-4xl md:text-5xl font-bold leading-tight">{t('title')}</h1>
          <p className="mt-4 text-lg text-brand-50 max-w-2xl mx-auto">{t('subtitle')}</p>
          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <Link href={`/${locale}/search`} className="bg-white text-brand-700 px-6 py-3 rounded-lg font-semibold hover:bg-brand-50">
              {t('browse')}
            </Link>
            <Link href={`/${locale}/submit`} className="border border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/10">
              {t('submit')}
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-3 gap-6 max-w-md mx-auto text-center">
            <Stat n={traceCount ?? 0} l={t('stats.traces')} />
            <Stat n={regions.size} l={t('stats.regions')} />
            <Stat n={Math.round(kmTotal)} l={t('stats.kmTotal')} />
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold mb-6">{t('latest')}</h2>
        {latest.length === 0 ? (
          <p className="text-gray-500">—</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {latest.map((tr) => <TraceCard key={tr.id} trace={tr} locale={locale} />)}
          </div>
        )}
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold mb-6">{t('byRegion')}</h2>
        <div className="flex flex-wrap gap-2">
          {Array.from(regions).map((r) => (
            <Link
              key={r as string}
              href={`/${locale}/search?region=${encodeURIComponent(r as string)}`}
              className="px-4 py-2 bg-white border rounded-full text-sm hover:bg-brand-50 hover:border-brand-300"
            >
              {r as string}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ n, l }: { n: number; l: string }) {
  return (
    <div>
      <div className="text-3xl font-bold">{n.toLocaleString()}</div>
      <div className="text-xs uppercase tracking-wide text-brand-100">{l}</div>
    </div>
  );
}
