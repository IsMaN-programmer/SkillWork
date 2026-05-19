import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export type UserRole = 'buyer' | 'freelancer';

type StoredUser = {
  id: string;
  email: string;
  password: string;
  createdAt: string;
  role: UserRole;
  isAdmin?: boolean;
  warnings?: number;
  bannedUntil?: string | null;
};

export type AuthUser = Omit<StoredUser, 'password'>;

type AuthActionResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string };

interface AuthContextType {
  user: AuthUser | null;
  users: AuthUser[];
  isLoggedIn: boolean;
  role: UserRole;
  setRole: (role: UserRole) => void;
  login: (email: string, password: string) => AuthActionResult;
  register: (email: string, password: string) => AuthActionResult;
  logout: () => void;
  updateEmail: (userId: string, email: string) => AuthActionResult;
  updatePassword: (userId: string, currentPassword: string, nextPassword: string) => { ok: boolean; error?: string };
  deleteAccount: (userId: string, password: string) => { ok: boolean; error?: string };
  getUserById: (userId: string) => AuthUser | null;
  requireAuth: (featureName?: string) => boolean;
  recordWarning: (userId: string) => { warnings: number; bannedUntil: string | null };
}

const USERS_KEY = 'skillwork.local.users';
const SESSION_KEY = 'skillwork.local.session';
const ADMIN_EMAIL = 'admin@gmail.com';
const LEGACY_ADMIN_EMAIL = 'sr.racer77@gmail.com';
const ADMIN_PASSWORD = '55895126@a';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toAuthUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
    role: user.role,
    isAdmin: user.isAdmin === true,
    warnings: user.warnings || 0,
    bannedUntil: user.bannedUntil || null,
  };
}

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<StoredUser>>;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => !!item?.id && !!item?.email && !!item?.password)
      .map((item) => ({
        id: item.id as string,
        email: item.email as string,
        password: item.password as string,
        createdAt: (item.createdAt as string) || new Date().toISOString(),
        role: item.role === 'freelancer' ? 'freelancer' : 'buyer',
        isAdmin: item.isAdmin === true,
        warnings: item.warnings || 0,
        bannedUntil: item.bannedUntil || null,
      }));
} catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readSession(users: StoredUser[]): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: string };
    if (!parsed?.id) return null;
    const found = users.find((u) => u.id === parsed.id);
    return found ? toAuthUser(found) : null;
  } catch {
    return null;
  }
}

function writeSession(user: AuthUser | null): void {
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id }));
}

function validateCredentials(email: string, password: string): string | null {
  if (!email.trim() || !password.trim()) {
    return 'Введите email и пароль.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email.trim())) {
    return 'Введите корректный email.';
  }

  if (password.length < 4) {
    return 'Пароль должен содержать минимум 4 символа.';
  }

  return null;
}

function validateEmail(email: string): string | null {
  if (!email.trim()) {
    return 'Введите корректный email.';
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email.trim())) {
    return 'Введите корректный email.';
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<StoredUser[]>(() => readUsers());
  const [user, setUser] = useState<AuthUser | null>(() => readSession(readUsers()));

  useEffect(() => {
    const normalizedAdmin = normalizeEmail(ADMIN_EMAIL);
    const normalizedLegacyAdmin = normalizeEmail(LEGACY_ADMIN_EMAIL);
    setUsers((prev) => {
      const currentAdminIndex = prev.findIndex((item) => item.email === normalizedAdmin);
      const legacyAdminIndex = prev.findIndex((item) => item.email === normalizedLegacyAdmin && item.isAdmin === true);

      if (currentAdminIndex !== -1) {
        let changed = false;
        const next = [...prev];
        const currentAdmin = next[currentAdminIndex];
        if (!currentAdmin.isAdmin || currentAdmin.password !== ADMIN_PASSWORD || currentAdmin.role !== 'buyer') {
          next[currentAdminIndex] = {
            ...currentAdmin,
            password: ADMIN_PASSWORD,
            role: 'buyer',
            isAdmin: true,
          };
          changed = true;
        }
        if (legacyAdminIndex !== -1 && legacyAdminIndex !== currentAdminIndex) {
          next.splice(legacyAdminIndex, 1);
          changed = true;
        }
        return changed ? next : prev;
      }

      if (legacyAdminIndex !== -1) {
        const next = [...prev];
        next[legacyAdminIndex] = {
          ...next[legacyAdminIndex],
          email: normalizedAdmin,
          password: ADMIN_PASSWORD,
          role: 'buyer',
          isAdmin: true,
        };
        return next;
      }

      return [
        ...prev,
        {
          id: crypto.randomUUID(),
          email: normalizedAdmin,
          password: ADMIN_PASSWORD,
          createdAt: new Date().toISOString(),
          role: 'buyer',
          isAdmin: true,
        },
      ];
    });
  }, []);

  useEffect(() => {
    writeUsers(users);
  }, [users]);

  useEffect(() => {
    writeSession(user);
  }, [user]);

  const login = (email: string, password: string): AuthActionResult => {
    const validationError = validateCredentials(email, password);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    const normalized = normalizeEmail(email);
    const found = users.find((item) => item.email === normalized && item.password === password);

    if (!found) {
      return { ok: false, error: 'Неверный email или пароль.' };
    }

    const authUser = toAuthUser(found);
    setUser(authUser);
    return { ok: true, user: authUser };
  };

  const register = (email: string, password: string): AuthActionResult => {
    const validationError = validateCredentials(email, password);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    const normalized = normalizeEmail(email);
    const alreadyExists = users.some((item) => item.email === normalized);

    if (alreadyExists) {
      return { ok: false, error: 'Пользователь с таким email уже существует.' };
    }

    const created: StoredUser = {
      id: crypto.randomUUID(),
      email: normalized,
      password,
      createdAt: new Date().toISOString(),
      role: 'buyer',
      isAdmin: false,
      warnings: 0,
      bannedUntil: null,
    };

    setUsers((prev) => [...prev, created]);
    const authUser = toAuthUser(created);
    setUser(authUser);
    return { ok: true, user: authUser };
  };

  const logout = () => {
    setUser(null);
    toast.success('Вы вышли из аккаунта.');
  };

  const getUserById = (userId: string): AuthUser | null => {
    const found = users.find((item) => item.id === userId);
    return found ? toAuthUser(found) : null;
  };

  const updateEmail = (userId: string, email: string): AuthActionResult => {
    const validationError = validateEmail(email);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    const normalized = normalizeEmail(email);
    const exists = users.some((item) => item.email === normalized && item.id !== userId);
    if (exists) {
      return { ok: false, error: 'Пользователь с таким email уже существует.' };
    }

    let updatedUser: StoredUser | null = null;
    const nextUsers = users.map((item) => {
      if (item.id !== userId) return item;
      updatedUser = { ...item, email: normalized };
      return updatedUser;
    });

    if (!updatedUser) {
      return { ok: false, error: 'Пользователь не найден.' };
    }

    setUsers(nextUsers);
    if (user && user.id === userId) {
      setUser(toAuthUser(updatedUser));
    }
    return { ok: true, user: toAuthUser(updatedUser) };
  };

  const updatePassword = (userId: string, currentPassword: string, nextPassword: string) => {
    if (!currentPassword.trim()) {
      return { ok: false, error: 'Введите текущий пароль.' };
    }
    if (!nextPassword.trim()) {
      return { ok: false, error: 'Введите новый пароль.' };
    }
    if (nextPassword.length < 4) {
      return { ok: false, error: 'Пароль должен содержать минимум 4 символа.' };
    }

    let found = false;
    const nextUsers = users.map((item) => {
      if (item.id !== userId) return item;
      found = true;
      if (item.password !== currentPassword) {
        return item;
      }
      return { ...item, password: nextPassword };
    });

    if (!found) {
      return { ok: false, error: 'Пользователь не найден.' };
    }

    const userRow = users.find((item) => item.id === userId);
    if (userRow && userRow.password !== currentPassword) {
      return { ok: false, error: 'Текущий пароль указан неверно.' };
    }

    setUsers(nextUsers);
    return { ok: true };
  };

  const deleteAccount = (userId: string, password: string) => {
    if (!password.trim()) {
      return { ok: false, error: 'Введите пароль для удаления аккаунта.' };
    }

    const userRow = users.find((item) => item.id === userId);
    if (!userRow) {
      return { ok: false, error: 'Пользователь не найден.' };
    }
    if (userRow.password !== password) {
      return { ok: false, error: 'Неверный пароль.' };
    }

    setUsers((prev) => prev.filter((item) => item.id !== userId));
    if (user?.id === userId) {
      setUser(null);
    }
    return { ok: true };
  };

  const setRole = (role: UserRole) => {
    if (!user) {
      toast.error('Сначала войдите в аккаунт.');
      return;
    }

    const nextUser: AuthUser = { ...user, role };
    setUser(nextUser);
    setUsers((prev) => prev.map((item) => (item.id === nextUser.id ? { ...item, role } : item)));
    toast.success(role === 'buyer' ? 'Роль переключена: Покупатель.' : 'Роль переключена: Фрилансер.');
  };

  const requireAuth = (featureName = 'этого раздела'): boolean => {
    if (user) return true;
    toast.error(`Чтобы открыть ${featureName}, войдите в аккаунт.`);
    return false;
  };

  const value = useMemo(
    () => ({
      user,
      users: users.map(toAuthUser),
      isLoggedIn: !!user,
      role: user?.role ?? 'buyer',
      setRole,
      login,
      register,
      logout,
      updateEmail,
      updatePassword,
      deleteAccount,
      getUserById,
      requireAuth,
       recordWarning: (userId: string) => {
        let updated: StoredUser | null = null;
        const nextUsers = users.map((u) => {
          if (u.id !== userId) return u;
          
          const isCurrentlyBanned = u.bannedUntil && new Date(u.bannedUntil) > new Date();
          const isBanExpired = u.bannedUntil && new Date(u.bannedUntil) <= new Date();
          let bannedUntil = isCurrentlyBanned ? u.bannedUntil : null;
          const baseWarnings = isCurrentlyBanned ? 0 : (isBanExpired ? 0 : (u.warnings || 0));
          const warnings = isCurrentlyBanned ? 0 : baseWarnings + 1;
          
          if (warnings > 0 && warnings % 3 === 0) {
            const date = new Date();
            date.setHours(date.getHours() + 1);
            bannedUntil = date.toISOString();
          }
          
          updated = { ...u, warnings, bannedUntil };
          return updated;
        });

        if (updated) {
          setUsers(nextUsers);
          if (user && user.id === userId) {
            setUser(toAuthUser(updated));
          }
          return { warnings: (updated as StoredUser).warnings || 0, bannedUntil: (updated as StoredUser).bannedUntil || null };
        }
        return { warnings: 0, bannedUntil: null };
      },
    }),
    [user, users]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
