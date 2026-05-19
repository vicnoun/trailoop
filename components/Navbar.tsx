'use client';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { usePathname, useRouter } from 'next/navigation';

export function Navbar() {
  const t = useTranslations('Nav');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user) {
        sb.from('profiles').select('role').eq('id', data.user.id).single().then(({ data: p }) => {
          setIsAdmin(p?.role === 'admin');
        });
      }
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => { sub.subscription.unsubscribe(); };
  }, []);

  const logout = async () => {
    await supabaseBrowser().auth.signOut();
    router.refresh();
  };

  const switchLocale = (next: string) => {
    const parts = pathname.split('/');
    parts[1] = next;
    router.push(parts.join('/'));
  };

  return (
    <header className="border-b bg-white sticky top-0 z-30">
      <nav className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-6">
        <Link href={`/${locale}`} className="font-bold text-brand-700 text-lg">
          TrailBE
        </Link>
        <Link href={`/${locale}`} className="text-sm hover:text-brand-600">{t('home')}</Link>
        <Link href={`/${locale}/search`} className="text-sm hover:text-brand-600">{t('search')}</Link>
        <Link href={`/${locale}/submit`} className="text-sm hover:text-brand-600">{t('submit')}</Link>
        {isAdmin && (
          <Link href={`/${locale}/admin`} className="text-sm hover:text-brand-600 font-medium">
            {t('admin')}
          </Link>
        )}
        <div className="ml-auto flex items-center gap-3">
          <select
            value={locale}
            onChange={(e) => switchLocale(e.target.value)}
            className="text-xs border rounded px-1 py-0.5"
            aria-label="language"
          >
            <option value="fr">FR</option>
            <option value="nl">NL</option>
            <option value="en">EN</option>
          </select>
          {user ? (
            <button onClick={logout} className="text-sm text-gray-600 hover:text-brand-700">
              {t('logout')}
            </button>
          ) : (
            <>
              <Link href={`/${locale}/login`} className="text-sm hover:text-brand-600">{t('login')}</Link>
              <Link href={`/${locale}/signup`} className="text-sm px-3 py-1 bg-brand-600 text-white rounded hover:bg-brand-700">
                {t('signup')}
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
