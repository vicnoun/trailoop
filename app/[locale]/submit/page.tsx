'use client';
import { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { analyzeGpx, type GpxAnalysis } from '@/lib/gpx';
import { BELGIUM_REGIONS } from '@/types/db';

export default function SubmitPage() {
  const t = useTranslations('Submit');
  const locale = useLocale();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<'trail' | 'gravel' | 'both'>('trail');
  const [region, setRegion] = useState<string>(BELGIUM_REGIONS[0]);
  const [startLocation, setStartLocation] = useState('');
  const [difficulty, setDifficulty] = useState(3);
  const [technicality, setTechnicality] = useState(3);
  const [beauty, setBeauty] = useState(3);
  const [gpxFile, setGpxFile] = useState<File | null>(null);
  const [gpxXml, setGpxXml] = useState<string>('');
  const [analysis, setAnalysis] = useState<GpxAnalysis | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'ok' | 'err'>('idle');
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    supabaseBrowser().auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const onGpx = async (f: File) => {
    setGpxFile(f);
    const xml = await f.text();
    setGpxXml(xml);
    try { setAnalysis(analyzeGpx(xml)); } catch (e: any) { setErrMsg(e.message); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !gpxFile || !analysis) return;
    setStatus('submitting'); setErrMsg('');
    const sb = supabaseBrowser();

    // 1. Upload GPX
    const gpxPath = `${user.id}/${Date.now()}-${gpxFile.name.replace(/\s+/g,'_')}`;
    const { error: gpxErr } = await sb.storage.from('gpx').upload(gpxPath, gpxFile, {
      contentType: 'application/gpx+xml'
    });
    if (gpxErr) { setStatus('err'); setErrMsg(gpxErr.message); return; }

    // 2. Insert trace
    const { data: trace, error: insErr } = await sb.from('traces').insert({
      author_id: user.id,
      title: { [locale]: title },
      description: { [locale]: description },
      kind, region, start_location: startLocation || null,
      difficulty, technicality, beauty,
      distance_km: analysis.distance_km,
      elevation_gain_m: analysis.elevation_gain_m,
      elevation_loss_m: analysis.elevation_loss_m,
      gpx_path: gpxPath,
      bbox: analysis.bbox,
      preview_geojson: analysis.preview_geojson,
      elevation_profile: analysis.elevation_profile
    }).select().single();
    if (insErr || !trace) { setStatus('err'); setErrMsg(insErr?.message ?? 'insert failed'); return; }

    // 3. Upload photos
    for (let i = 0; i < photoFiles.length; i++) {
      const pf = photoFiles[i];
      const photoPath = `${user.id}/${trace.id}/${i}-${pf.name.replace(/\s+/g,'_')}`;
      const { error: phErr } = await sb.storage.from('photos').upload(photoPath, pf);
      if (!phErr) {
        await sb.from('trace_photos').insert({ trace_id: trace.id, storage_path: photoPath, position: i });
      }
    }

    setStatus('ok');
    setTimeout(() => router.push(`/${locale}/traces/${trace.id}`), 1500);
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center">
        <p className="text-gray-700 mb-4">{t('needLogin')}</p>
        <Link href={`/${locale}/login`} className="bg-brand-600 text-white px-5 py-2 rounded">→</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-2">{t('title')}</h1>
      <p className="text-sm text-gray-600 mb-6">{t('intro')}</p>

      <form onSubmit={submit} className="space-y-4">
        <Field label={t('name')}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required className="inp" />
        </Field>
        <Field label={t('description')}>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="inp min-h-[120px]" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('kind')}>
            <select value={kind} onChange={(e) => setKind(e.target.value as any)} className="inp">
              <option value="trail">Trail</option>
              <option value="gravel">Gravel</option>
              <option value="both">Trail & Gravel</option>
            </select>
          </Field>
          <Field label={t('region')}>
            <select value={region} onChange={(e) => setRegion(e.target.value)} className="inp">
              {BELGIUM_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
        </div>
        <Field label={t('startLocation')}>
          <input value={startLocation} onChange={(e) => setStartLocation(e.target.value)} className="inp" />
        </Field>

        <div className="grid grid-cols-3 gap-3">
          <StarInput label={t('difficulty')} v={difficulty} set={setDifficulty} />
          <StarInput label={t('technicality')} v={technicality} set={setTechnicality} />
          <StarInput label={t('beauty')} v={beauty} set={setBeauty} />
        </div>

        <Field label={t('gpx')}>
          <input type="file" accept=".gpx,application/gpx+xml,text/xml" required
                 onChange={(e) => e.target.files?.[0] && onGpx(e.target.files[0])} />
        </Field>

        {analysis && (
          <div className="bg-brand-50 border border-brand-200 rounded p-3 text-sm">
            <p className="font-medium mb-1">{t('computed')}</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-0.5">
              <li>Distance : <b>{analysis.distance_km} km</b></li>
              <li>D+ : <b>{analysis.elevation_gain_m} m</b></li>
              <li>D- : <b>{analysis.elevation_loss_m} m</b></li>
              <li>Pente moy. : <b>{analysis.avg_slope_m_per_km} m/km</b></li>
            </ul>
          </div>
        )}

        <Field label={t('photos')}>
          <input type="file" accept="image/*" multiple
                 onChange={(e) => setPhotoFiles(Array.from(e.target.files ?? []))} />
        </Field>

        {errMsg && <p className="text-red-600 text-sm">{errMsg}</p>}
        {status === 'ok' && <p className="text-green-700 text-sm">{t('success')}</p>}

        <button
          disabled={status === 'submitting' || !analysis}
          className="bg-brand-600 text-white px-6 py-2.5 rounded hover:bg-brand-700 disabled:opacity-50"
        >
          {status === 'submitting' ? t('submitting') : t('submit')}
        </button>
      </form>

      <style jsx>{`
        :global(.inp) { @apply w-full border rounded px-3 py-2 text-sm; }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function StarInput({ label, v, set }: { label: string; v: number; set: (n: number) => void }) {
  return (
    <div>
      <span className="text-sm font-medium">{label}</span>
      <div className="flex gap-1 mt-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => set(n)}
            className={`w-7 h-7 rounded border ${v >= n ? 'bg-brand-500 text-white border-brand-600' : 'bg-white text-gray-400'}`}>
            ★
          </button>
        ))}
      </div>
    </div>
  );
}
