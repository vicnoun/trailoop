'use client';
import { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase-browser';

export default function LoginPage() {
  const t = useTranslations('Auth');
  const locale = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setLoading(true);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { setErr(t('invalid')); return; }
    router.push(`/${locale}`);
    router.refresh();
  };

  return (
    <div className="max-w-sm mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold mb-6">{t('loginTitle')}</h1>
      <form onSubmit={submit} className="space-y-3">
        <Input label={t('email')} type="email" value={email} onChange={setEmail} required />
        <Input label={t('password')} type="password" value={password} onChange={setPassword} required />
        {err && <p className="text-red-600 text-sm">{err}</p>}
        <button disabled={loading} className="w-full bg-brand-600 text-white py-2 rounded hover:bg-brand-700 disabled:opacity-50">
          {t('loginCta')}
        </button>
      </form>
      <p className="mt-4 text-sm text-gray-600">
        {t('needAccount')}{' '}
        <Link href={`/${locale}/signup`} className="text-brand-700 underline">{t('signupHere')}</Link>
      </p>
    </div>
  );
}

function Input({ label, type, value, onChange, required }: any) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="mt-1 w-full border rounded px-3 py-2"
      />
    </label>
  );
}
