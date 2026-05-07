import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { useUserSettings } from '@/components/UserSettingsProvider';
import { usePortfolio } from '@/components/PortfolioProvider';
import { useStatistics } from '@/components/StatisticsProvider';
import { useChat } from '@/components/ChatProvider';
import { getProfileAvatar, getProfileDisplayName, getProfileRating } from '@/lib/userProfile';
import { Settings, MapPin, Star } from 'lucide-react';
import { useEffect, useMemo } from 'react';

function formatLastSeen(value?: string): string {
  if (!value) return 'Оффлайн';

  const deltaMs = Date.now() - new Date(value).getTime();
  if (deltaMs < 2 * 60 * 1000) return 'Онлайн';

  const minutes = Math.max(1, Math.floor(deltaMs / 60000));
  if (minutes < 60) return `Был онлайн ${minutes} мин назад`;

  const hours = Math.floor(minutes / 60);
  return `Был онлайн ${hours} ч назад`;
}

export default function ProfilePage() {
  const { user, isLoggedIn, getUserById } = useAuth();
  const { getSettings } = useUserSettings();
  const { portfolioItems } = usePortfolio();
  const { incrementProfileViews } = useStatistics();
  const { presence } = useChat();
  const { userId } = useParams();
  const viewedUser = userId ? getUserById(userId) : user;
  const settings = viewedUser ? getSettings(viewedUser.id) : null;
  const userPortfolio = viewedUser ? portfolioItems.filter((item) => item.userId === viewedUser.id) : [];
  const isOwnProfile = !!user && viewedUser?.id === user.id;
  const rating = getProfileRating(settings);
  const lastSeenText = useMemo(
    () => formatLastSeen(viewedUser ? presence[viewedUser.id] : undefined),
    [presence, viewedUser]
  );
  const isOnline = lastSeenText === 'Онлайн';

  useEffect(() => {
    if (!user || !viewedUser || viewedUser.id === user.id) return;
    incrementProfileViews(viewedUser.id, user.id);
  }, [viewedUser, user, incrementProfileViews]);

  if (!isLoggedIn || !user) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Войдите в аккаунт</h1>
          <p className="text-slate-600 mb-6">Чтобы увидеть профиль, необходимо войти в систему.</p>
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

  if (!viewedUser) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Профиль не найден</h1>
          <p className="text-slate-600 mb-6">Пользователь был удален или ссылка устарела.</p>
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

  const displayName = getProfileDisplayName(viewedUser.email, settings);

  return (
    <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
          {/* Left Sidebar */}
          <aside className="space-y-6">
            {/* Avatar Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-center">
              <img
                src={getProfileAvatar(viewedUser.email, settings)}
                alt={displayName}
                className="w-24 h-24 rounded-full mx-auto mb-4 object-cover border-4 border-slate-100"
              />
              <h2 className="text-xl font-bold text-slate-900 mb-1">
                {displayName}
              </h2>
              {settings?.specialty && (
                <p className="text-sm text-slate-600 mb-3">{settings.specialty}</p>
              )}

              {settings?.phone && (
                <div className="flex items-center justify-center gap-2 text-sm text-slate-500 mb-2">
                  <MapPin className="w-4 h-4" />
                  {settings.phone}
                </div>
              )}

              <div className="flex items-center justify-center gap-2 text-sm mb-4">
                <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                <span className={isOnline ? 'text-emerald-600' : 'text-slate-500'}>{lastSeenText}</span>
              </div>

              <div className="flex items-center justify-center gap-1 text-sm text-slate-700 mb-4">
                <Star className="w-4 h-4" style={{ color: '#f59e0b', fill: '#f59e0b' }} />
                <span>{rating.toFixed(1)}</span>
                <span className="text-xs text-slate-500">рейтинг</span>
              </div>

              {isOwnProfile && (
                <Link
                  to="/settings"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Настройка профиля
                </Link>
              )}
            </div>
          </aside>

          {/* Main Content */}
          <main className="space-y-6">
            {/* Profile Info */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  @{settings?.nickname || viewedUser.email.split('@')[0]}
                </h3>
                {settings?.specialty && (
                  <p className="text-slate-600 mb-3">{settings.specialty}</p>
                )}
                {settings?.bio && (
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{settings.bio}</p>
                )}
              </div>

              {/* Skills */}
              {settings?.skills && settings.skills.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">Навыки</h4>
                  <div className="flex flex-wrap gap-2">
                    {settings.skills.map((skill, index) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-sm border border-sky-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Portfolio */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Портфолио</h3>

              {userPortfolio.length === 0 ? (
                <p className="text-slate-600 text-center py-8">Работы пока не добавлены.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {userPortfolio.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow"
                    >
                      <div className="aspect-video bg-slate-100">
                        {item.coverImage ? (
                          <img
                            src={item.coverImage}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                            Нет обложки
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <h4 className="text-sm font-semibold text-slate-900 truncate">{item.title}</h4>
                        <p className="text-xs text-slate-500 truncate">
                          {item.category} → {item.subcategory}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
