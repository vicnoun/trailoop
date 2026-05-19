'use client';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';

interface Comment {
  id: string;
  body: string;
  created_at: string;
  author?: { display_name: string } | null;
  author_id: string;
}

export function CommentSection({ traceId }: { traceId: string }) {
  const t = useTranslations('Trace');
  const locale = useLocale();
  const [comments, setComments] = useState<Comment[]>([]);
  const [user, setUser] = useState<any>(null);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);

  const refresh = async () => {
    const sb = supabaseBrowser();
    const { data } = await sb
      .from('comments')
      .select('id, body, created_at, author_id, author:profiles!comments_author_id_fkey(display_name)')
      .eq('trace_id', traceId)
      .order('created_at', { ascending: false });
    setComments((data as any) ?? []);
  };

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getUser().then(({ data }) => setUser(data.user));
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traceId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !user) return;
    setPosting(true);
    const sb = supabaseBrowser();
    await sb.from('comments').insert({ trace_id: traceId, author_id: user.id, body: body.trim() });
    setBody('');
    setPosting(false);
    refresh();
  };

  const del = async (id: string) => {
    const sb = supabaseBrowser();
    await sb.from('comments').delete().eq('id', id);
    refresh();
  };

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">{t('comments')} ({comments.length})</h2>

      {user ? (
        <form onSubmit={submit} className="space-y-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t('yourComment')}
            className="w-full border rounded p-2 text-sm min-h-[80px]"
            required
          />
          <button
            type="submit"
            disabled={posting || !body.trim()}
            className="bg-brand-600 text-white px-4 py-1.5 rounded text-sm hover:bg-brand-700 disabled:opacity-50"
          >
            {t('publish')}
          </button>
        </form>
      ) : (
        <p className="text-sm text-gray-600">
          <Link href={`/${locale}/login`} className="text-brand-700 underline">{t('loginToComment')}</Link>
        </p>
      )}

      {comments.length === 0 && <p className="text-sm text-gray-500">{t('noComments')}</p>}

      <ul className="space-y-3">
        {comments.map((c) => (
          <li key={c.id} className="border rounded p-3 bg-white">
            <div className="flex items-baseline justify-between">
              <span className="font-medium text-sm">{c.author?.display_name ?? '—'}</span>
              <span className="text-xs text-gray-500">{new Date(c.created_at).toLocaleDateString(locale)}</span>
            </div>
            <p className="text-sm mt-1 whitespace-pre-wrap">{c.body}</p>
            {user?.id === c.author_id && (
              <button onClick={() => del(c.id)} className="text-xs text-red-600 hover:underline mt-1">
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
