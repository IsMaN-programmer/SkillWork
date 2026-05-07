import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';

interface SectionPageProps {
  title: string;
  description: string;
  requireLogin?: boolean;
}

export default function SectionPage({ title, description, requireLogin = true }: SectionPageProps) {
  const { isLoggedIn, user } = useAuth();

  const canAccess = useMemo(() => {
    if (!requireLogin) return true;
    return isLoggedIn;
  }, [isLoggedIn, requireLogin]);

  if (!canAccess) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-24 px-6">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Нужен вход в аккаунт</h1>
          <p className="text-slate-600 mb-6">Чтобы открыть раздел «{title}», сначала войдите в аккаунт.</p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
          >
            На главную
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pt-24 px-6">
      <div className="max-w-4xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs uppercase tracking-wide text-slate-500 mb-3">Skillwork</p>
        <h1 className="text-3xl font-bold text-slate-900 mb-3">{title}</h1>
        <p className="text-slate-600 mb-6">{description}</p>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 mb-6">
          Локальный режим: данные аккаунта хранятся на этом устройстве.
          {user ? ` Вы вошли как ${user.email}.` : ''}
        </div>

        {title === 'Помощь' && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 mb-6">
            Нужна поддержка? Напишите в Telegram:
            <a
              href="https://t.me/ordreruz"
              target="_blank"
              rel="noreferrer"
              className="ml-2 text-sky-700 hover:text-sky-800 underline underline-offset-2"
            >
              t.me/ordreruz
            </a>
          </div>
        )}

        <Link
          to="/"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
        >
          Вернуться на главную
        </Link>
      </div>
    </div>
  );
}
