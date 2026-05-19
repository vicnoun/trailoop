'use client';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { BELGIUM_REGIONS } from '@/types/db';
import { useState, useEffect } from 'react';

export function FilterPanel() {
  const t = useTranslations('Search');
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [kind, setKind] = useState(params.get('kind') ?? '');
  const [region, setRegion] = useState(params.get('region') ?? '');
  const [diff, setDiff] = useState(params.get('diff') ?? '');
  const [tech, setTech] = useState(params.get('tech') ?? '');
  const [beauty, setBeauty] = useState(params.get('beauty') ?? '');
  const [minD, setMinD] = useState(params.get('minD') ?? '');
  const [maxD, setMaxD] = useState(params.get('maxD') ?? '');
  const [minE, setMinE] = useState(params.get('minE') ?? '');
  const [maxE, setMaxE] = useState(params.get('maxE') ?? '');
  const [sort, setSort] = useState(params.get('sort') ?? 'newest');

  useEffect(() => {
    setKind(params.get('kind') ?? '');
    setRegion(params.get('region') ?? '');
    setDiff(params.get('diff') ?? '');
    setTech(params.get('tech') ?? '');
    setBeauty(params.get('beauty') ?? '');
    setMinD(params.get('minD') ?? '');
    setMaxD(params.get('maxD') ?? '');
    setMinE(params.get('minE') ?? '');
    setMaxE(params.get('maxE') ?? '');
    setSort(params.get('sort') ?? 'newest');
  }, [params]);

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (kind) q.set('kind', kind);
    if (region) q.set('region', region);
    if (diff) q.set('diff', diff);
    if (tech) q.set('tech', tech);
    if (beauty) q.set('beauty', beauty);
    if (minD) q.set('minD', minD);
    if (maxD) q.set('maxD', maxD);
    if (minE) q.set('minE', minE);
    if (maxE) q.set('maxE', maxE);
    if (sort) q.set('sort', sort);
    router.push(`${pathname}?${q.toString()}`);
  };

  const reset = () => router.push(pathname);

  return (
    <form onSubmit={apply} className="bg-white border rounded-lg p-4 space-y-3 sticky top-20">
      <h2 className="font-semibold text-brand-800">{t('filters')}</h2>

      <Field label={t('kind')}>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="select">
          <option value="">—</option>
          <option value="trail">{t('trail')}</option>
          <option value="gravel">{t('gravel')}</option>
          <option value="both">{t('both')}</option>
        </select>
      </Field>

      <Field label={t('region')}>
        <select value={region} onChange={(e) => setRegion(e.target.value)} className="select">
          <option value="">{t('anyRegion')}</option>
          {BELGIUM_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </Field>

      <RangeField label={t('distance')} min={minD} max={maxD} onMin={setMinD} onMax={setMaxD} step="1" />
      <RangeField label={t('elevation')} min={minE} max={maxE} onMin={setMinE} onMax={setMaxE} step="50" />

      <StarSelect label={t('difficulty')} value={diff} onChange={setDiff} />
      <StarSelect label={t('technicality')} value={tech} onChange={setTech} />
      <StarSelect label={t('beauty')} value={beauty} onChange={setBeauty} />

      <Field label={t('sort')}>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="select">
          <option value="newest">{t('sortNewest')}</option>
          <option value="distance">{t('sortDistance')}</option>
          <option value="elevation">{t('sortElevation')}</option>
          <option value="beauty">{t('sortBeauty')}</option>
        </select>
      </Field>

      <div className="flex gap-2 pt-2">
        <button type="submit" className="flex-1 bg-brand-600 text-white py-2 rounded hover:bg-brand-700 text-sm font-medium">
          {t('apply')}
        </button>
        <button type="button" onClick={reset} className="px-3 py-2 border rounded text-sm hover:bg-gray-50">
          {t('reset')}
        </button>
      </div>

      <style jsx>{`
        .select { @apply w-full border rounded px-2 py-1 text-sm; }
      `}</style>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-gray-700">{label}</span>
      <div className="mt-0.5">{children}</div>
    </label>
  );
}

function RangeField({ label, min, max, onMin, onMax, step }: any) {
  return (
    <div>
      <span className="text-xs font-medium text-gray-700">{label}</span>
      <div className="flex gap-1 mt-0.5">
        <input type="number" step={step} placeholder="min" value={min} onChange={(e) => onMin(e.target.value)} className="w-full border rounded px-2 py-1 text-sm" />
        <input type="number" step={step} placeholder="max" value={max} onChange={(e) => onMax(e.target.value)} className="w-full border rounded px-2 py-1 text-sm" />
      </div>
    </div>
  );
}

function StarSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <span className="text-xs font-medium text-gray-700">{label}</span>
      <div className="flex gap-1 mt-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => onChange(value === String(n) ? '' : String(n))}
            className={`w-7 h-7 rounded border text-xs ${value && parseInt(value) >= n ? 'bg-brand-500 text-white border-brand-600' : 'bg-white text-gray-500'}`}
            aria-label={`${label} ≥ ${n}`}
          >
            {n}+
          </button>
        ))}
      </div>
    </div>
  );
}
