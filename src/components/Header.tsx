import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Settings,
  User,
  HelpCircle,
  LogOut,
  Bell,
  Menu,
  X,
  Sun,
  Moon,
  Eye,
  EyeOff,
  MessageCircle,
  Briefcase,
  FileText,
  LayoutGrid,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { CATEGORIES, FOOTER_PAGES, NAV_LINKS, PROJECTS } from '@/lib/index';
import { springPresets } from '@/lib/motion';
import { useTheme } from './ThemeProvider';
import { useAuth } from './AuthProvider';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { UserRole } from './AuthProvider';
import { useUserSettings } from './UserSettingsProvider';
import { getProfileAvatar } from '@/lib/userProfile';
import { useChat } from './ChatProvider';
import { useOrders } from './OrdersProvider';

const NAV_ROUTES: Record<string, string> = {
  projects: '/projects',
  orders: '/orders',
  portfolio: '/portfolio',
  chat: '/chat',
};

const READ_NOTIFICATIONS_KEY = 'skillwork.local.readNotifications';

interface SearchResultItem {
  id: string;
  title: string;
  description: string;
  type: 'Пользователь' | 'Страница' | 'Блок' | 'Заказ' | 'Проект';
  path?: string;
  hash?: string;
}

function normalizeSearch(value: string): string {
  return value.trim().toLowerCase();
}

function matchesSearch(query: string, values: Array<string | undefined>): boolean {
  return values.some((value) => value?.toLowerCase().includes(query));
}

function readNotificationIds(userId: string): string[] {
  try {
    const raw = localStorage.getItem(`${READ_NOTIFICATIONS_KEY}.${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function writeNotificationIds(userId: string, ids: string[]): void {
  localStorage.setItem(`${READ_NOTIFICATIONS_KEY}.${userId}`, JSON.stringify(ids));
}

function SkillworkLogo({ onClick }: { onClick?: () => void }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const content = (
    <>
      <div className={`relative w-9 h-9 rounded-[10px] shadow-lg border flex items-center justify-center overflow-hidden ${isDark ? 'bg-slate-900 border-cyan-500/30 shadow-cyan-500/20' : 'bg-white border-sky-200 shadow-sky-500/10'}`}>
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L3 7V17L12 22L21 17V7L12 2Z" stroke={isDark ? "#22d3ee" : "#0284c7"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M12 22V12" stroke={isDark ? "#22d3ee" : "#0284c7"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M21 7L12 12L3 7" stroke={isDark ? "#22d3ee" : "#0284c7"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="12" cy="12" r="3" fill={isDark ? "#22d3ee" : "#0284c7"} fillOpacity="0.3" stroke={isDark ? "#22d3ee" : "#0284c7"} strokeWidth="1"/>
        </svg>
      </div>
      <span
        className="text-xl font-bold tracking-widest"
        style={{
          fontFamily: 'Orbitron, sans-serif',
          background: 'linear-gradient(90deg, #0284c7 0%, #0f766e 60%, #0369a1 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '0.12em',
        }}
      >
        SKILLWORK
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Перейти на главную"
        className="flex items-center gap-2 select-none shrink-0 cursor-pointer"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 select-none shrink-0">
      {content}
    </div>
  );
}

function SearchBar({ isDark = false, onNavigate }: { isDark?: boolean; onNavigate?: () => void }) {
  const [focused, setFocused] = useState(false);
  const [val, setVal] = useState('');
  const navigate = useNavigate();
  const { users, user, isLoggedIn } = useAuth();
  const { settings } = useUserSettings();
  const { orders } = useOrders();
  const inputRef = useRef<HTMLInputElement>(null);
  const normalized = normalizeSearch(val);

  const searchResults = useMemo<SearchResultItem[]>(() => {
    if (!normalized) return [];

    const basePages: SearchResultItem[] = [
      { id: 'page-projects', title: 'Проекты', description: 'Активные и завершенные проекты аккаунта', type: 'Страница', path: '/projects' },
      { id: 'page-orders', title: 'Заказы', description: 'Поиск заказов и размещение новых задач', type: 'Страница', path: '/orders' },
      { id: 'page-portfolio', title: 'Портфолио', description: 'Ваши работы, статистика и достижения', type: 'Страница', path: '/portfolio' },
      { id: 'page-chat', title: 'Чат', description: 'Сообщения с заказчиками и фрилансерами', type: 'Страница', path: '/chat' },
      { id: 'page-profile', title: 'Профиль', description: 'Публичная страница пользователя', type: 'Страница', path: '/profile' },
      { id: 'page-settings', title: 'Настройки', description: 'Email, пароль, никнейм и данные профиля', type: 'Страница', path: '/settings' },
      ...Object.values(FOOTER_PAGES).map((page) => ({
        id: `info-${page.slug}`,
        title: page.title,
        description: page.description,
        type: 'Страница' as const,
        path: `/info/${page.slug}`,
      })),
    ];

    const homeBlocks: SearchResultItem[] = [
      { id: 'block-hero', title: 'Главный экран', description: 'Первый блок Skillwork на главной', type: 'Блок', path: '/', hash: 'hero' },
      { id: 'block-categories', title: 'Категории работ', description: 'Все рубрики и направления услуг', type: 'Блок', path: '/', hash: 'categories' },
      { id: 'block-stats', title: 'Skillwork в цифрах', description: 'Статистика платформы', type: 'Блок', path: '/', hash: 'stats' },
      { id: 'block-how-it-works', title: 'Как это работает', description: 'Шаги для покупателей и фрилансеров', type: 'Блок', path: '/', hash: 'how-it-works' },
      { id: 'block-featured-projects', title: 'Примеры работ', description: 'Карточки специалистов и услуг', type: 'Блок', path: '/', hash: 'featured-projects' },
      { id: 'block-testimonials', title: 'Отзывы пользователей', description: 'Отзывы и кнопки старта работы', type: 'Блок', path: '/', hash: 'testimonials' },
      { id: 'block-footer', title: 'Footer', description: 'Ссылки Skillwork, сообщество, помощь', type: 'Блок', path: '/', hash: 'footer' },
    ];

    const userResults: SearchResultItem[] = users.map((item) => {
      const userSettings = settings[item.id];
      const displayName = userSettings?.nickname || item.email.split('@')[0];
      return {
        id: `user-${item.id}`,
        title: `@${displayName}`,
        description: `${userSettings?.specialty || 'Профиль пользователя'} · ${item.email}`,
        type: 'Пользователь',
        path: `/profile/${item.id}`,
      };
    });

    const orderResults: SearchResultItem[] = orders.map((order) => ({
      id: `order-${order.id}`,
      title: order.title,
      description: `${order.category} · ${order.subcategory} · ${order.price.toLocaleString('ru-RU')} сум`,
      type: 'Заказ',
      path: '/orders',
    }));

    const projectResults: SearchResultItem[] = PROJECTS.map((project) => ({
      id: `project-${project.id}`,
      title: project.title,
      description: `${project.author} · ${project.category} · ${project.price}`,
      type: 'Проект',
      path: '/',
      hash: 'featured-projects',
    }));

    const categoryResults: SearchResultItem[] = CATEGORIES.map((category) => ({
      id: `category-${category.id}`,
      title: category.name,
      description: `${category.count} специалистов в рубрике`,
      type: 'Блок',
      path: '/',
      hash: 'categories',
    }));

    return [...basePages, ...homeBlocks, ...userResults, ...orderResults, ...projectResults, ...categoryResults]
      .filter((item) => matchesSearch(normalized, [item.title, item.description, item.type]))
      .slice(0, 8);
  }, [normalized, orders, settings, users]);

  const openResult = (item: SearchResultItem) => {
    const requiresAuth = item.path && !['/', '/info/'].some((path) => item.path?.startsWith(path));
    if (requiresAuth && !isLoggedIn) {
      navigate('/');
      onNavigate?.();
      return;
    }

    if (item.hash) {
      const target = `${item.path || '/'}#${item.hash}`;
      navigate(target);
      window.setTimeout(() => document.getElementById(item.hash || '')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } else if (item.path) {
      navigate(item.path);
    }
    setVal(item.title);
    setFocused(false);
    onNavigate?.();
  };

  const runSearch = () => {
    if (searchResults[0]) {
      openResult(searchResults[0]);
      return;
    }
    if (user) {
      navigate('/orders');
      onNavigate?.();
    }
  };

  return (
    <div
      className={`relative flex-1 max-w-md rounded-xl border bg-white transition-all duration-200 ${
        isDark
          ? focused
            ? 'border-cyan-400 ring-2 ring-cyan-500/20 bg-slate-900/70 shadow-[0_0_18px_rgba(0,212,255,0.2)]'
            : 'border-slate-700 bg-slate-900/60 shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
          : focused
            ? 'border-sky-300 ring-2 ring-sky-100 shadow-sm'
            : 'border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
      }`}
    >
      <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-cyan-300/70' : 'text-slate-400'}`} />
      <input
        ref={inputRef}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            runSearch();
          }
          if (e.key === 'Escape') {
            setFocused(false);
            inputRef.current?.blur();
          }
        }}
        placeholder="Найдите специалиста или услугу..."
        className={`w-full bg-transparent pl-10 pr-4 py-2.5 text-sm outline-none ${
          isDark ? 'placeholder:text-slate-400 text-slate-100' : 'placeholder:text-slate-400 text-slate-700'
        }`}
        style={{ fontFamily: 'Inter, sans-serif' }}
      />
      <AnimatePresence>
        {focused && val.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={springPresets.snappy}
            className={`absolute left-0 right-0 top-[calc(100%+0.5rem)] z-[70] rounded-2xl border shadow-2xl overflow-hidden ${
              isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <div className="max-h-80 overflow-y-auto p-2">
              {searchResults.length ? (
                searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => openResult(item)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-3 transition-colors ${
                      isDark ? 'hover:bg-slate-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isDark ? 'bg-cyan-400/10 text-cyan-300' : 'bg-sky-50 text-sky-600'
                    }`}>
                      {item.type === 'Пользователь' ? <User className="w-4 h-4" /> : item.type === 'Заказ' ? <Briefcase className="w-4 h-4" /> : item.type === 'Блок' ? <MapPin className="w-4 h-4" /> : item.type === 'Проект' ? <LayoutGrid className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold truncate">{item.title}</span>
                      <span className={isDark ? 'block text-xs text-slate-400 line-clamp-2' : 'block text-xs text-slate-500 line-clamp-2'}>{item.description}</span>
                      <span className={isDark ? 'block text-[11px] text-cyan-300 mt-1' : 'block text-[11px] text-sky-600 mt-1'}>{item.type}</span>
                    </span>
                  </button>
                ))
              ) : (
                <div className={isDark ? 'px-4 py-5 text-sm text-slate-400' : 'px-4 py-5 text-sm text-slate-500'}>
                  Ничего не найдено. Попробуйте никнейм, «профиль», «заказы» или название блока.
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface AvatarMenuProps {
  isLoggedIn: boolean;
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  onLogout: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenAdmin?: () => void;
  isAdmin?: boolean;
  avatarSrc?: string;
}

function AvatarMenu({ isLoggedIn, role, onRoleChange, onLogout, onOpenProfile, onOpenSettings, onOpenHelp, onOpenAdmin, isAdmin, avatarSrc }: AvatarMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((p) => !p)}
        className="relative w-10 h-10 rounded-full flex items-center justify-center border border-sky-200 bg-sky-50 text-sky-700 transition-all duration-200 hover:bg-sky-100"
      >
        {avatarSrc ? (
          <img src={avatarSrc} alt="Профиль" className="w-full h-full rounded-full object-cover" />
        ) : (
          <User className="w-5 h-5" />
        )}
        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white bg-emerald-500" />
      </button>

      <AnimatePresence>
        {open && isLoggedIn && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={springPresets.snappy}
            className="absolute right-0 top-12 z-50 w-56 rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xl"
          >
            <div className="p-3 border-b border-slate-200">
              <p className="text-xs mb-2 text-slate-500">Режим работы</p>
              <div className="flex gap-2">
                {(['buyer', 'freelancer'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => onRoleChange(r)}
                    className="flex-1 py-1.5 text-xs font-medium rounded-lg transition-all duration-200"
                    style={{
                      background:
                        role === r
                          ? r === 'buyer'
                            ? 'linear-gradient(135deg,#0284c7,#0369a1)'
                            : 'linear-gradient(135deg,#ea580c,#c2410c)'
                          : '#f8fafc',
                      color: role === r ? '#ffffff' : '#475569',
                      border: role === r ? '1px solid transparent' : '1px solid #e2e8f0',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    {r === 'buyer' ? 'Покупатель' : 'Фрилансер'}
                  </button>
                ))}
              </div>
            </div>

            {[
              { icon: User, label: 'Профиль', onClick: onOpenProfile },
              { icon: Settings, label: 'Настройки', onClick: onOpenSettings },
              ...(isAdmin
                ? [{ icon: ShieldCheck, label: 'Админ панель', onClick: onOpenAdmin }]
                : []),
              { icon: HelpCircle, label: 'Помощь', onClick: onOpenHelp },
            ].map(({ icon: Icon, label, onClick }) => (
              <button
                key={label}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                onClick={() => {
                  setOpen(false);
                  onClick?.();
                }}
              >
                <Icon className="w-4 h-4 text-slate-500" />
                {label}
              </button>
            ))}

            <div className="p-3 pt-1">
              <button
                onClick={() => {
                  onLogout();
                  setOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all duration-200 font-medium border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
              >
                <LogOut className="w-4 h-4" />
                Выйти
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AuthButtons({ onLogin, onRegister }: { onLogin: () => void; onRegister: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={springPresets.gentle}
      className="flex items-center gap-2"
    >
      <button
        onClick={onLogin}
        className="px-4 py-2 text-sm font-semibold rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
        style={{ fontFamily: 'Inter, sans-serif' }}
      >
        Вход
      </button>
      <button
        onClick={onRegister}
        className="hidden sm:inline-flex px-4 py-2 text-sm font-semibold rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
        style={{ fontFamily: 'Inter, sans-serif' }}
      >
        Регистрация
      </button>
    </motion.div>
  );
}

function formatNotificationTime(value: string): string {
  return new Date(value).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  path?: string;
}

function NotificationBell({
  isDark,
  className = '',
  onNavigate,
}: {
  isDark: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { conversations, messages } = useChat();
  const { orders } = useOrders();
  const { getSettings } = useUserSettings();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>(() => (user ? readNotificationIds(user.id) : []));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReadIds(user ? readNotificationIds(user.id) : []);
  }, [user]);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const notifications = useMemo<NotificationItem[]>(() => {
    if (!user) return [];

    const visibleConversations = conversations.filter(
      (conversation) => conversation.buyerId === user.id || conversation.freelancerId === user.id
    );
    const conversationMap = new Map(visibleConversations.map((conversation) => [conversation.id, conversation]));

    const messageItems = messages
      .filter((message) => message.senderId !== user.id && conversationMap.has(message.conversationId))
      .filter((message) => {
        const conversation = conversationMap.get(message.conversationId);
        if (!conversation) return false;
        if (conversation.freelancerId === user.id) {
          return messages.some((item) => item.conversationId === conversation.id && item.senderId === conversation.buyerId);
        }
        return true;
      })
      .slice(-5)
      .map((message) => {
        const conversation = conversationMap.get(message.conversationId);
        const senderEmail =
          conversation?.buyerId === message.senderId ? conversation.buyerEmail : conversation?.freelancerEmail || '';
        const senderSettings = getSettings(message.senderId);
        const senderName = senderEmail ? senderSettings?.nickname || senderEmail : 'Пользователь';
        return {
          id: `message-${message.id}`,
          title: 'Новое сообщение',
          description: `${senderName}: ${message.text || `Файлов: ${message.attachments.length}`}`,
          createdAt: message.createdAt,
          path: '/chat',
        };
      });

    const offerItems = orders
      .filter((order) => order.createdBy.id === user.id)
      .flatMap((order) =>
        order.offers
          .filter((offer) => offer.userId !== user.id)
          .slice(-3)
          .map((offer) => ({
            id: `offer-${offer.id}`,
            title: 'Новый отклик на заказ',
            description: `${offer.userEmail} откликнулся на «${order.title}»`,
            createdAt: offer.offeredAt,
            path: '/projects',
          }))
      );

    return [...messageItems, ...offerItems]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);
  }, [conversations, getSettings, messages, orders, user]);

  const buttonVisibility = className.includes('hidden') ? 'hidden md:flex' : 'flex';
  const hasUnread = notifications.some((item) => !readIds.includes(item.id));

  const markAllAsRead = () => {
    if (!user) return;
    const next = Array.from(new Set([...readIds, ...notifications.map((item) => item.id)]));
    setReadIds(next);
    writeNotificationIds(user.id, next);
  };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) {
              window.setTimeout(markAllAsRead, 250);
            }
            return next;
          });
        }}
        className={`relative w-9 h-9 rounded-xl items-center justify-center transition-colors ${
          isDark
            ? 'border border-slate-700 bg-slate-900/70 text-slate-100 hover:bg-slate-800'
            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
        } ${buttonVisibility}`}
        aria-label="Уведомления"
      >
        <Bell className="w-4 h-4" />
        {hasUnread && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-violet-500" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={springPresets.snappy}
            className={`absolute top-12 z-50 w-80 max-w-[calc(100vw-1rem)] rounded-2xl border shadow-xl overflow-hidden max-md:fixed max-md:left-4 max-md:right-4 max-md:top-20 max-md:w-auto max-md:max-w-none md:right-0 ${
              isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <div className={`px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
              <p className="text-sm font-semibold">Уведомления</p>
              <p className={isDark ? 'text-xs text-slate-400' : 'text-xs text-slate-500'}>Последние события аккаунта</p>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {notifications.length > 0 ? (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.path) {
                        navigate(item.path);
                        onNavigate?.();
                      }
                      markAllAsRead();
                      setOpen(false);
                    }}
                    className={`w-full text-left px-4 py-3 flex gap-3 transition-colors ${
                      isDark ? 'hover:bg-slate-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isDark ? 'bg-cyan-400/10 text-cyan-300' : 'bg-sky-50 text-sky-600'
                    }`}>
                      {item.path === '/chat' ? <MessageCircle className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium truncate">{item.title}</span>
                      <span className={isDark ? 'block text-xs text-slate-300 line-clamp-2' : 'block text-xs text-slate-600 line-clamp-2'}>
                        {item.description}
                      </span>
                      <span className={isDark ? 'block text-[11px] text-slate-500 mt-1' : 'block text-[11px] text-slate-400 mt-1'}>
                        {formatNotificationTime(item.createdAt)}
                      </span>
                    </span>
                  </button>
                ))
              ) : (
                <div className="px-4 py-6 text-center">
                  <Bell className={isDark ? 'w-6 h-6 mx-auto mb-2 text-slate-500' : 'w-6 h-6 mx-auto mb-2 text-slate-400'} />
                  <p className="text-sm font-medium">Пока нет уведомлений</p>
                  <p className={isDark ? 'text-xs text-slate-400 mt-1' : 'text-xs text-slate-500 mt-1'}>
                    Здесь появятся новые сообщения, отклики и обновления сайта.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RegisterModal({
  open,
  defaultTab,
  onClose,
  onLogin,
  onRegister,
}: {
  open: boolean;
  defaultTab: 'register' | 'login';
  onClose: () => void;
  onLogin: (email: string, password: string) => void;
  onRegister: (email: string, password: string) => void;
}) {
  const [tab, setTab] = useState<'register' | 'login'>(defaultTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTab(defaultTab);
  }, [defaultTab, open]);

  useEffect(() => {
    if (open) return;
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [open]);

  if (!open) return null;

  const submit = () => {
    if (tab === 'register') {
      if (password !== confirmPassword) {
        toast.error('Пароли не совпадают.');
        return;
      }
      onRegister(email, password);
      return;
    }
    onLogin(email, password);
  };

  const switchTab = (nextTab: 'register' | 'login') => {
    setTab(nextTab);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(241,245,249,0.72)', backdropFilter: 'blur(6px)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={springPresets.gentle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-2xl"
          >
            <div className="flex items-center justify-between p-5 border-b border-slate-200">
              <SkillworkLogo />
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex gap-1 mb-6 p-1 rounded-xl bg-slate-100">
                {[{ id: 'register', label: 'Регистрация' }, { id: 'login', label: 'Вход' }].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => switchTab(t.id as 'register' | 'login')}
                    className="flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200"
                    style={{
                      background: tab === t.id ? '#ffffff' : 'transparent',
                      color: tab === t.id ? '#0f172a' : '#64748b',
                      border: tab === t.id ? '1px solid #cbd5e1' : '1px solid transparent',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <div>
                  <label className="block text-xs mb-1.5 text-slate-500">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full px-4 py-3 text-sm rounded-xl outline-none border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs mb-1.5 text-slate-500">Пароль</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="********"
                      className="w-full px-4 py-3 pr-12 text-sm rounded-xl outline-none border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600"
                      aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {tab === 'register' && (
                  <div>
                    <label className="block text-xs mb-1.5 text-slate-500">Подтверждение пароля</label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="********"
                        className="w-full px-4 py-3 pr-12 text-sm rounded-xl outline-none border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 text-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600"
                        aria-label={showConfirmPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 text-sm font-semibold rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors mt-2"
                >
                  {tab === 'register' ? 'Создать аккаунт' : 'Войти в аккаунт'}
                </button>

                <div className="relative flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-slate-200" />
                  <span className="text-xs text-slate-400">или</span>
                  <div className="flex-1 h-px bg-slate-200" />
                </div>

                <button
                  type="button"
                  className="w-full py-3 text-sm font-medium rounded-xl flex items-center justify-center gap-2 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  onClick={() => toast.info('Локальный режим: вход через Google будет добавлен позже.')}
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Войти через Google
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Header() {
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'register' | 'login'>('login');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { user, isLoggedIn, login, register, logout, requireAuth, role, setRole } = useAuth();
  const { getSettings } = useUserSettings();
  const isDark = theme === 'dark';
  const userSettings = user ? getSettings(user.id) : null;

  useEffect(() => {
    const handle = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handle);
    return () => window.removeEventListener('scroll', handle);
  }, []);

  const openAuthModal = (tab: 'register' | 'login') => {
    setModalTab(tab);
    setModalOpen(true);
  };

  const handleLogin = (email: string, password: string) => {
    const result = login(email, password);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    toast.success('Вход выполнен.');
    setModalOpen(false);
  };

  const handleRegister = (email: string, password: string) => {
    const result = register(email, password);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    toast.success('Аккаунт создан и вы вошли в систему.');
    setModalOpen(false);
  };

  const handleProtectedNavigation = (path: string, sectionName: string) => {
    if (!requireAuth(`раздела «${sectionName}»`)) {
      openAuthModal('login');
      return;
    }
    navigate(path);
    setMobileOpen(false);
  };

  const goHome = () => {
    setMobileOpen(false);
    const homeUrl = `${window.location.origin}${window.location.pathname}#/`;
    window.location.assign(homeUrl);
  };

  return (
    <>
      <header
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          background: isDark
            ? scrolled
              ? 'rgba(12,16,28,0.92)'
              : 'rgba(10,14,24,0.82)'
            : scrolled
              ? 'rgba(255,255,255,0.95)'
              : 'rgba(255,255,255,0.82)',
          backdropFilter: 'blur(14px)',
          borderBottom: isDark
            ? '1px solid rgba(0,212,255,0.16)'
            : '1px solid rgba(148,163,184,0.35)',
          boxShadow: scrolled
            ? isDark
              ? '0 8px 30px rgba(0,0,0,0.45)'
              : '0 8px 30px rgba(15,23,42,0.08)'
            : 'none',
        }}
      >
        <div className="max-w-[1440px] mx-auto px-4 md:px-6">
          <div className="flex items-center gap-2 md:gap-4 h-16">
            <SkillworkLogo onClick={goHome} />

            <div className="hidden md:flex flex-1 max-w-md">
              <SearchBar isDark={isDark} />
            </div>

            <nav className="hidden lg:flex items-center gap-1 ml-2">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.href}
                  className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors ${
                    isDark
                      ? 'text-slate-200 hover:text-cyan-300 hover:bg-cyan-400/10'
                      : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50'
                  }`}
                  style={{ fontFamily: 'Inter, sans-serif' }}
                  onClick={() => {
                    const path = NAV_ROUTES[link.href];
                    if (!path) return;
                    handleProtectedNavigation(path, link.label);
                  }}
                >
                  {link.label}
                </button>
              ))}
            </nav>

            <div className="flex-1" />

            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className={`hidden md:flex w-9 h-9 rounded-xl items-center justify-center transition-colors ${
                  isDark
                    ? 'border border-slate-700 bg-slate-900/70 text-slate-100 hover:bg-slate-800'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
                title={theme === 'dark' ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {isLoggedIn && <NotificationBell isDark={isDark} className="hidden md:flex" />}

              <AnimatePresence mode="wait">
                {isLoggedIn ? (
                  <motion.div key="avatar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <AvatarMenu
                      isLoggedIn={isLoggedIn}
                      role={role}
                      onRoleChange={setRole}
                      onLogout={logout}
                      onOpenProfile={() => handleProtectedNavigation('/profile', 'Профиль')}
                      onOpenSettings={() => handleProtectedNavigation('/settings', 'Настройки')}
                      onOpenHelp={() => handleProtectedNavigation('/help', 'Помощь')}
                      onOpenAdmin={() => handleProtectedNavigation('/admin', 'Админ панель')}
                      isAdmin={user?.isAdmin}
                      avatarSrc={user ? getProfileAvatar(user.email, userSettings) : undefined}
                    />
                  </motion.div>
                ) : (
                  <motion.div key="authbtns" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <AuthButtons
                      onLogin={() => openAuthModal('login')}
                      onRegister={() => openAuthModal('register')}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                className={`lg:hidden w-10 h-10 rounded-xl flex items-center justify-center ${
                  isDark
                    ? 'border border-slate-700 bg-slate-900/70 text-slate-100'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
                onClick={() => setMobileOpen((p) => !p)}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className={`overflow-hidden lg:hidden border-t ${
                isDark ? 'border-slate-700 bg-slate-950/95' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="px-6 py-4 space-y-3">
                <div className="flex items-center gap-3">
                  <SearchBar isDark={isDark} onNavigate={() => setMobileOpen(false)} />
                  <button
                    onClick={toggleTheme}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors flex-shrink-0 ${
                      isDark
                        ? 'border border-slate-700 bg-slate-900/70 text-slate-100'
                        : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>

                  {isLoggedIn && <NotificationBell isDark={isDark} onNavigate={() => setMobileOpen(false)} />}
                </div>
                {NAV_LINKS.map((link) => (
                  <button
                    key={link.href}
                    className={`block w-full text-left px-4 py-2.5 text-sm rounded-xl border ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 text-slate-100'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                    onClick={() => {
                      const path = NAV_ROUTES[link.href];
                      if (!path) return;
                      handleProtectedNavigation(path, link.label);
                    }}
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <RegisterModal
        open={modalOpen}
        defaultTab={modalTab}
        onClose={() => setModalOpen(false)}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    </>
  );
}
