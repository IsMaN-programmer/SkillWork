import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export interface UserSettings {
  userId: string;
  nickname: string;
  phone: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  specialty: string;
  bio: string;
  skills: string[];
  cardNumber?: string;
  cardHolder?: string;
  ratingTotal?: number;
  ratingCount?: number;
  nicknameChangedAt?: string;
  profileChangedAt?: string;
}

interface UserSettingsContextType {
  settings: Record<string, UserSettings>;
  getSettings: (userId: string) => UserSettings | null;
  updateSettings: (userId: string, updates: Partial<UserSettings>) => { ok: boolean; error?: string };
  canChangeNickname: (userId: string) => boolean;
  canChangeProfile: (userId: string) => boolean;
  isNicknameAvailable: (nickname: string, userId: string) => boolean;
  removeSettings: (userId: string) => void;
}

const SETTINGS_KEY = 'skillwork.local.userSettings';
const NICKNAME_COOLDOWN_DAYS = 90;
const PROFILE_COOLDOWN_DAYS = 90;

const UserSettingsContext = createContext<UserSettingsContextType | undefined>(undefined);

function generateNickname(email: string): string {
  const username = email.split('@')[0];
  const random = Math.floor(Math.random() * 9999);
  return `${username}${random}`;
}

function readSettings(): Record<string, UserSettings> {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeSettings(settings: Record<string, UserSettings>): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Handle silently
  }
}

export function UserSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Record<string, UserSettings>>(() => readSettings());

  useEffect(() => {
    writeSettings(settings);
  }, [settings]);

  const getSettings = (userId: string): UserSettings | null => {
    return settings[userId] || null;
  };

  const canChangeNickname = (userId: string): boolean => {
    const userSettings = settings[userId];
    if (!userSettings?.nicknameChangedAt) return true;

    const lastChanged = new Date(userSettings.nicknameChangedAt);
    const now = new Date();
    const daysSince = (now.getTime() - lastChanged.getTime()) / (1000 * 60 * 60 * 24);
    
    return daysSince >= NICKNAME_COOLDOWN_DAYS;
  };

  const canChangeProfile = (userId: string): boolean => {
    const userSettings = settings[userId];
    if (!userSettings?.profileChangedAt) return true;

    const lastChanged = new Date(userSettings.profileChangedAt);
    const now = new Date();
    const daysSince = (now.getTime() - lastChanged.getTime()) / (1000 * 60 * 60 * 24);

    return daysSince >= PROFILE_COOLDOWN_DAYS;
  };

  const isNicknameAvailable = (nickname: string, userId: string): boolean => {
    const trimmed = nickname.trim();
    if (!trimmed) return false;

    return !Object.values(settings).some(
      (s) => s.userId !== userId && s.nickname.toLowerCase() === trimmed.toLowerCase()
    );
  };

  const updateSettings = (userId: string, updates: Partial<UserSettings>): { ok: boolean; error?: string } => {
    const current = settings[userId];
    const nextNickname = updates.nickname?.trim();
    const generatedNickname = updates.email ? generateNickname(updates.email) : '';
    const profileFields: Array<keyof UserSettings> = ['firstName', 'lastName', 'avatar', 'specialty', 'bio', 'skills'];
    const profileChanged = profileFields.some((field) => {
      if (!(field in updates)) return false;
      return JSON.stringify(updates[field]) !== JSON.stringify(current?.[field]);
    });

    if (updates.nickname !== undefined && nextNickname !== current?.nickname) {
      if (!canChangeNickname(userId)) {
        return { ok: false, error: 'Никнейм можно менять раз в 3 месяца.' };
      }
      if (!nextNickname) {
        return { ok: false, error: 'Введите никнейм.' };
      }
      if (nextNickname.length > 15) {
        return { ok: false, error: 'Никнейм не должен превышать 15 символов.' };
      }
      if (!isNicknameAvailable(nextNickname, userId)) {
        return { ok: false, error: 'Этот никнейм уже занят.' };
      }
    }

    if (profileChanged && !canChangeProfile(userId)) {
      return { ok: false, error: 'Профиль можно менять раз в 3 месяца.' };
    }

    if (updates.specialty !== undefined && updates.specialty.length > 50) {
      return { ok: false, error: 'Специальность не должна превышать 50 символов.' };
    }

    if (updates.bio !== undefined && updates.bio.length > 1000) {
      return { ok: false, error: 'Информация о вас не должна превышать 1000 символов.' };
    }

    if (updates.skills !== undefined && updates.skills.length > 15) {
      return { ok: false, error: 'Можно добавить максимум 15 навыков.' };
    }

    const updated: UserSettings = {
      ...current,
      ...updates,
      nickname: updates.nickname !== undefined ? nextNickname || '' : current?.nickname || '',
      userId,
      nicknameChangedAt: updates.nickname !== undefined &&
        nextNickname !== current?.nickname &&
        current?.nickname &&
        current.nickname !== generatedNickname
        ? new Date().toISOString()
        : current?.nicknameChangedAt,
      profileChangedAt: profileChanged && current
        ? new Date().toISOString()
        : current?.profileChangedAt,
    } as UserSettings;

    setSettings((prev) => ({ ...prev, [userId]: updated }));
    return { ok: true };
  };

  const removeSettings = (userId: string) => {
    setSettings((prev) => {
      const { [userId]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const value = useMemo(
    () => ({
      settings,
      getSettings,
      updateSettings,
      canChangeNickname,
      canChangeProfile,
      isNicknameAvailable,
      removeSettings,
    }),
    [settings]
  );

  return <UserSettingsContext.Provider value={value}>{children}</UserSettingsContext.Provider>;
}

export function useUserSettings() {
  const context = useContext(UserSettingsContext);
  if (!context) {
    throw new Error('useUserSettings must be used within UserSettingsProvider');
  }
  return context;
}

export { generateNickname };
