'use client';
import { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { supabaseBrowser } from '@/lib/supabase-browser';
import Link from 'next/link';
import type { Trace } from '@/types/db';
import { pickLocaleText, formatKm, formatM } from '@/lib/format';

export default function AdminPage() {
  const t = useTranslations('Admin');
  const locale = useLocale();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pending, setPending] = useState<Trace[]>([]);

  const load = async () => {
    const sb = supabaseBrowser();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { setAuthChecked(true); return; }
    const { data: prof } = await sb.from('profiles').select('role').eq('id', user.id).single();
    const admin = prof?.role === 'admin';
    setIsAdmin(admin);
    setAuthChecked(true);
    if (admin) {
      const { data } = await sb.from('traces').select('*').eq('status', 'pending').order('created_at', { ascending: false });
      setPending((data ?? []) as unknown as Trace[]);
    }
  };

  useEffect(() => { load(); }, []);

  const decide = async (id: string, decision: 'approved' | 'rejected') => {
    const sb = supabaseBrowser();
    const { data: { user } } = await sb.auth.getUser();
    await sb.from('traces').update({
      status: decision,
      approved_at: decision === 'approved' ? new Date().toISOString() : null,
      approved_by: user?.id ?? null
    }).eq('id', id);
    load();
  };

  if (!authChecked) return <p className="p-8">…</p>;
  if (!isAdmin) return <p className="p-8 text-center text-gray-600">{t('forbidden')}</p>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('title')}</h1>
      <h2 className="font-semibold text-gray-700 mb-3">{t('pending')} ({pending.length})</h2>
      {pending.length === 0 ? (
        <p className="text-gray-500">{t('noPending')}</p>
      ) : (
        <ul className="space-y-4">
          {pending.map((tr) => (
            <li key={tr.id} className="bg-white border rounded p-4">
              <div className="flex flex-wrap gap-3 justify-between items-start">
                <div>
                  <Link href={`/${locale}/traces/${tr.id}`} className="font-semibold text-brand-700 hover:underline">
                    {pickLocaleText(tr.title, locale)}
                  </Link>
                  <p className="text-sm text-gray-600">
                    {tr.region} · {formatKm(tr.distance_km)} km · ↑{formatM(tr.elevation_gain_m)} m · {tr.kind}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => decide(tr.id, 'approved')}
                          className="bg-brand-600 text-white px-4 py-1.5 rounded text-sm hover:bg-brand-700">
                    {t('approve')}
                  </button>
                  <button onClick={() => decide(tr.id, 'rejected')}
                          className="border border-red-300 text-red-700 px-4 py-1.5 rounded text-sm hover:bg-red-50">
                    {t('reject')}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
