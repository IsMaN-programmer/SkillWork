import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { useChat } from '@/components/ChatProvider';
import { ATTACHMENT_MAX_SIZE_BYTES, ATTACHMENT_MAX_SIZE_MB, useOrders } from '@/components/OrdersProvider';
import { usePortfolio } from '@/components/PortfolioProvider';
import { useStatistics } from '@/components/StatisticsProvider';
import { useUserSettings, generateNickname } from '@/components/UserSettingsProvider';
import { getAvatarDataUrl, getProfileAvatar } from '@/lib/userProfile';
import { toast } from 'sonner';

type TabType = 'general' | 'profile' | 'payment' | 'notifications';

export default function SettingsPage() {
  const { user, isLoggedIn, updateEmail, updatePassword, deleteAccount } = useAuth();
  const { getSettings, updateSettings, canChangeNickname, canChangeProfile, isNicknameAvailable, removeSettings } = useUserSettings();
  const { removeUserChatData } = useChat();
  const { removeUserData } = useOrders();
  const { removeUserPortfolio } = usePortfolio();
  const { clearStatistics } = useStatistics();
  const [activeTab, setActiveTab] = useState<TabType>('general');

  // Initialize settings if not exists
  const userSettings = user ? getSettings(user.id) : null;

  // General tab state
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Profile tab state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');

  useEffect(() => {
    if (user && userSettings) {
      setNickname(userSettings.nickname || generateNickname(user.email));
      setPhone(userSettings.phone || '');
      setEmail(userSettings.email || user.email);
      setFirstName(userSettings.firstName || '');
      setLastName(userSettings.lastName || '');
      setSpecialty(userSettings.specialty || '');
      setBio(userSettings.bio || '');
      setSkills(userSettings.skills || []);
      setCardNumber(userSettings.cardNumber || '');
      setCardHolder(userSettings.cardHolder || '');
      setAvatarRemoved(false);
      setAvatarFile(null);
    } else if (user && !userSettings) {
      // Initialize with defaults
      const defaultNickname = generateNickname(user.email);
      setNickname(defaultNickname);
      setEmail(user.email);
      updateSettings(user.id, {
        userId: user.id,
        nickname: defaultNickname,
        phone: '',
        email: user.email,
        firstName: '',
        lastName: '',
        specialty: '',
        bio: '',
        skills: [],
        cardNumber: '',
        cardHolder: '',
        ratingTotal: 0,
        ratingCount: 0,
      });
    }
  }, [user, userSettings]);

  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})/g, '$1 ').trim();
  };

  const normalizeCardNumber = (value: string) => value.replace(/\D/g, '').slice(0, 16);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreviewUrl(null);
      return undefined;
    }

    const url = URL.createObjectURL(avatarFile);
    setAvatarPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const readFileAsDataUrl = (file: File): Promise<string | undefined> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });
  };

  const handleSaveGeneral = () => {
    if (!user) return;

    if (phone && !phone.startsWith('+998')) {
      toast.error('Телефон должен начинаться с +998.');
      return;
    }

    const currentNickname = userSettings?.nickname || generateNickname(user.email);
    const nextNickname = nickname.trim();
    const nicknameChanged = nextNickname && nextNickname !== currentNickname;
    if (nicknameChanged && !canEditNickname) {
      toast.error('Никнейм можно менять раз в 3 месяца.');
      return;
    }

    if (nicknameChanged && !isNicknameAvailable(nextNickname, user.id)) {
      toast.error('Этот никнейм уже занят.');
      return;
    }

    const emailChanged = email.trim() !== (userSettings?.email || user.email);
    const passwordChanged = newPassword.trim().length > 0;

    if ((emailChanged || passwordChanged) && !password.trim()) {
      toast.error('Введите текущий пароль.');
      return;
    }

    if (emailChanged) {
      const passwordCheck = updatePassword(user.id, password, password);
      if (passwordCheck.ok === false) {
        toast.error(passwordCheck.error);
        return;
      }

      const emailResult = updateEmail(user.id, email);
      if (emailResult.ok === false) {
        toast.error(emailResult.error);
        return;
      }
    }

    if (passwordChanged) {
      const passResult = updatePassword(user.id, password, newPassword);
      if (passResult.ok === false) {
        toast.error(passResult.error);
        return;
      }
    }

    const result = updateSettings(user.id, {
      nickname: nicknameChanged ? nextNickname : currentNickname,
      phone,
      email: email.trim(),
    });

    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    toast.success('Настройки сохранены.');
    setPassword('');
    setNewPassword('');
  };

  const handleSaveProfile = async () => {
    if (!user) return;

    let avatarUrl = userSettings?.avatar;
    if (avatarFile) {
      if (avatarFile.size > ATTACHMENT_MAX_SIZE_BYTES) {
        toast.error(`Файл «${avatarFile.name}» выше ${ATTACHMENT_MAX_SIZE_MB} МБ.`);
        return;
      }
      avatarUrl = await readFileAsDataUrl(avatarFile);
    }
    if (avatarRemoved) {
      avatarUrl = undefined;
    }

    const result = updateSettings(user.id, {
      firstName,
      lastName,
      avatar: avatarUrl,
      specialty,
      bio,
      skills,
    });

    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    toast.success('Профиль обновлен.');
  };

  const handleSavePayment = () => {
    if (!user) return;

    const normalizedCard = normalizeCardNumber(cardNumber);
    if (!normalizedCard || normalizedCard.length !== 16) {
      toast.error('Введите полный номер карты (16 цифр).');
      return;
    }

    if (!cardHolder.trim()) {
      toast.error('Введите имя держателя карты.');
      return;
    }

    const result = updateSettings(user.id, {
      cardNumber: normalizedCard,
      cardHolder: cardHolder.trim(),
    });

    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    toast.success('Платежные данные сохранены.');
  };

  const handleDeleteAccount = () => {
    if (!user) return;

    const enteredPassword = prompt('Введите пароль для подтверждения удаления аккаунта:');
    if (!enteredPassword) return;

    const confirmed = window.confirm(
      'Вы уверены? Все данные будут удалены безвозвратно: профиль, проекты, портфолио и все остальное.'
    );
    if (!confirmed) return;

    const result = deleteAccount(user.id, enteredPassword);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    removeUserData(user.id);
    removeUserPortfolio(user.id);
    clearStatistics(user.id);
    removeSettings(user.id);
    removeUserChatData(user.id);
    toast.success('Аккаунт удален.');
  };

  const addSkill = () => {
    if (!newSkill.trim()) return;
    if (skills.length >= 15) {
      toast.error('Максимум 15 навыков.');
      return;
    }
    setSkills([...skills, newSkill.trim()]);
    setNewSkill('');
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  if (!isLoggedIn || !user) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Войдите в аккаунт</h1>
          <p className="text-slate-600 mb-6">Чтобы открыть настройки, необходимо войти в систему.</p>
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

  const canChangeNick = canChangeNickname(user.id);
  const canEditProfile = canChangeProfile(user.id);
  const currentNickname = userSettings?.nickname || generateNickname(user.email);
  const isDefaultNickname = currentNickname === generateNickname(user.email);
  const canEditNickname = canChangeNick || isDefaultNickname;
  const trimmedNickname = nickname.trim();
  const nicknameAvailable = trimmedNickname
    ? isNicknameAvailable(trimmedNickname, user.id)
    : false;
  const nicknameChanged = trimmedNickname && trimmedNickname !== currentNickname;
  const defaultAvatar = getAvatarDataUrl(user.email);
  const profileAvatar = avatarRemoved
    ? defaultAvatar
    : (avatarPreviewUrl || getProfileAvatar(user.email, userSettings));

  return (
    <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
      <div className="max-w-[1000px] mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900">Настройки</h1>
          <p className="text-slate-600 mt-1">Управляйте своим аккаунтом и профилем.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-slate-200 overflow-x-auto">
          {[
            { id: 'general', label: 'Общие' },
            { id: 'profile', label: 'Профиль' },
            { id: 'payment', label: 'Оплата' },
            { id: 'notifications', label: 'Уведомления' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`px-6 py-3 text-sm font-medium transition-colors relative whitespace-nowrap ${
                activeTab === tab.id ? 'text-sky-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-sky-600" />}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {activeTab === 'general' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-slate-900">Общие настройки</h2>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Никнейм
                  {!canEditNickname && (
                    <span className="text-amber-600 ml-2 text-xs">(можно менять раз в 3 месяца)</span>
                  )}
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value.slice(0, 20))}
                  disabled={!canEditNickname}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                />
                <p className="text-xs text-slate-500 mt-1">{nickname.length} / 20</p>
                {nicknameChanged && (
                  <p className={`text-xs mt-1 ${nicknameAvailable ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {nicknameAvailable ? 'Ник свободен.' : 'Такой никнейм уже занят.'}
                  </p>
                )}
                {!nicknameChanged && (
                  <p className="text-xs text-slate-500 mt-1">Текущий никнейм.</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Телефон</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 XX XXX XX XX"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                />
                <p className="text-xs text-slate-500 mt-1">При изменении email, используйте его для входа.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Текущий пароль</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Новый пароль</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4">
                <button
                  onClick={handleSaveGeneral}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors font-medium"
                >
                  Сохранить
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors font-medium"
                >
                  Удалить аккаунт
                </button>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-slate-900">Настройки профиля</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Имя</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    disabled={!canEditProfile}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Фамилия</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    disabled={!canEditProfile}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden">
                    <img
                      src={profileAvatar}
                      alt="Аватар"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        if (e.currentTarget.src !== defaultAvatar) {
                          e.currentTarget.src = defaultAvatar;
                        }
                      }}
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">Фото профиля</p>
                    <p className="text-xs text-slate-500">Показывается везде, где виден ваш профиль.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-700 cursor-pointer hover:bg-slate-100 transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          disabled={!canEditProfile}
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (file.size > ATTACHMENT_MAX_SIZE_BYTES) {
                                toast.error(`Файл «${file.name}» выше ${ATTACHMENT_MAX_SIZE_MB} МБ.`);
                                e.currentTarget.value = '';
                                return;
                              }
                              setAvatarFile(file);
                              setAvatarRemoved(false);
                            }
                          }}
                        />
                        Изменить
                      </label>
                      <button
                        onClick={() => {
                          setAvatarFile(null);
                          setAvatarRemoved(true);
                        }}
                        disabled={!canEditProfile}
                        className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-700 hover:bg-slate-100 transition-colors"
                        type="button"
                      >
                        Удалить
                      </button>
                    </div>
                    {!canEditProfile && (
                      <p className="mt-2 text-xs text-amber-600">Профиль можно менять раз в 3 месяца.</p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Ваша специальность</label>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value.slice(0, 50))}
                  disabled={!canEditProfile}
                  placeholder="Например: Дизайнер"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                />
                <p className="text-xs text-slate-500 mt-1">{specialty.length} / 50</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Информация о вас</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value.slice(0, 1000))}
                  disabled={!canEditProfile}
                  placeholder="Расскажите о себе..."
                  rows={5}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none resize-none"
                />
                <p className="text-xs text-slate-500 mt-1">{bio.length} / 1000</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Навыки ({skills.length}/15)
                </label>
                <div className="flex flex-col sm:flex-row gap-2 mb-3">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                    disabled={!canEditProfile}
                    placeholder="Например: HTML"
                    className="w-full min-w-0 flex-1 px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                  />
                  <button
                    onClick={addSkill}
                    disabled={!canEditProfile}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
                  >
                    Добавить
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-sm"
                    >
                      {skill}
                      <button
                        onClick={() => removeSkill(index)}
                        disabled={!canEditProfile}
                        className="w-4 h-4 rounded-full hover:bg-slate-200 flex items-center justify-center"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  onClick={handleSaveProfile}
                  disabled={!canEditProfile}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors font-medium"
                >
                  Сохранить
                </button>
                <Link
                  to="/profile"
                  className="w-full sm:w-auto text-center px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
                >
                  Посмотреть профиль
                </Link>
              </div>
            </div>
          )}

          {activeTab === 'payment' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-2">Оплата и карта</h2>
                <p className="text-slate-600">
                  Укажите карту для оплаты и получения выплат. Без карты нельзя составить договор.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Номер карты</label>
                <input
                  type="text"
                  value={formatCardNumber(cardNumber)}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="0000 0000 0000 0000"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Держатель карты</label>
                <input
                  type="text"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="ИМЯ ФАМИЛИЯ"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handleSavePayment}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors font-medium"
                >
                  Сохранить
                </button>
                <div className="text-xs text-slate-500 sm:pt-2">
                  Оплата подтверждается вручную администратором.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div>
              <h2 className="text-xl font-semibold text-slate-900 mb-4">Уведомления</h2>
              <p className="text-slate-600">Настройки уведомлений будут доступны в следующем обновлении.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
