import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

export interface PortfolioMedia {
  id: string;
  name: string;
  size: number;
  type: 'image' | 'video';
  dataUrl?: string;
}

export interface PortfolioItem {
  id: string;
  userId: string;
  title: string;
  category: string;
  subcategory: string;
  coverImage?: string;
  media: PortfolioMedia[];
  createdAt: string;
}

interface CreatePortfolioPayload {
  title: string;
  category: string;
  subcategory: string;
  coverImage?: string;
  media: Array<Pick<PortfolioMedia, 'name' | 'size' | 'type' | 'dataUrl'>>;
}

type PortfolioActionResult =
  | { ok: true; item: PortfolioItem }
  | { ok: false; error: string };

interface PortfolioContextType {
  portfolioItems: PortfolioItem[];
  createPortfolioItem: (userId: string, payload: CreatePortfolioPayload) => PortfolioActionResult;
  updatePortfolioItem: (itemId: string, userId: string, payload: Partial<CreatePortfolioPayload>) => PortfolioActionResult;
  deletePortfolioItem: (itemId: string, userId: string) => PortfolioActionResult;
  removeUserPortfolio: (userId: string) => void;
}

const PORTFOLIO_KEY = 'skillwork.local.portfolio';
const MAX_TITLE_LENGTH = 40;
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

function getOversizedMediaFile(files: Array<Pick<PortfolioMedia, 'name' | 'size'>>): Pick<PortfolioMedia, 'name' | 'size'> | null {
  const oversized = files.find((file) => Number(file.size) > MAX_FILE_SIZE);
  return oversized || null;
}

function normalizePortfolioItem(input: Partial<PortfolioItem>): PortfolioItem | null {
  if (!input?.id || !input?.userId || !input?.title) return null;

  const media = Array.isArray(input.media)
    ? input.media
        .filter((m): m is PortfolioMedia => !!m?.id && !!m?.name && !!m?.type)
        .map((m) => ({
          id: m.id,
          name: m.name,
          size: m.size || 0,
          type: m.type,
          dataUrl: m.dataUrl,
        }))
    : [];

  return {
    id: input.id,
    userId: input.userId,
    title: input.title,
    category: input.category || '',
    subcategory: input.subcategory || '',
    coverImage: input.coverImage,
    media,
    createdAt: input.createdAt || new Date().toISOString(),
  };
}

function readPortfolio(): PortfolioItem[] {
  try {
    const raw = localStorage.getItem(PORTFOLIO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<PortfolioItem>>;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item) => normalizePortfolioItem(item))
      .filter((item): item is PortfolioItem => item !== null)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

function writePortfolio(items: PortfolioItem[]): void {
  try {
    localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(items));
  } catch {
    // Handle storage errors silently
  }
}

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>(() => readPortfolio());

  useEffect(() => {
    writePortfolio(portfolioItems);
  }, [portfolioItems]);

  const createPortfolioItem = (userId: string, payload: CreatePortfolioPayload): PortfolioActionResult => {
    if (!payload.title.trim()) {
      return { ok: false, error: 'Введите название работы.' };
    }
    if (payload.title.length > MAX_TITLE_LENGTH) {
      return { ok: false, error: `Название не должно превышать ${MAX_TITLE_LENGTH} символов.` };
    }
    if (!payload.category) {
      return { ok: false, error: 'Выберите категорию.' };
    }
    if (!payload.subcategory) {
      return { ok: false, error: 'Выберите подкатегорию.' };
    }
    if (payload.media.length === 0) {
      return { ok: false, error: 'Загрузите хотя бы одно изображение или видео.' };
    }

    // Check file sizes
    const oversizedFile = getOversizedMediaFile(payload.media);
    if (oversizedFile) {
      return { ok: false, error: `Файл «${oversizedFile.name}» выше 50 МБ.` };
    }

    const item: PortfolioItem = {
      id: crypto.randomUUID(),
      userId,
      title: payload.title.trim(),
      category: payload.category,
      subcategory: payload.subcategory,
      coverImage: payload.coverImage,
      media: payload.media.map((m) => ({
        id: crypto.randomUUID(),
        name: m.name,
        size: m.size,
        type: m.type,
        dataUrl: m.dataUrl,
      })),
      createdAt: new Date().toISOString(),
    };

    setPortfolioItems((prev) => [item, ...prev]);
    return { ok: true, item };
  };

  const updatePortfolioItem = (
    itemId: string,
    userId: string,
    payload: Partial<CreatePortfolioPayload>
  ): PortfolioActionResult => {
    const item = portfolioItems.find((i) => i.id === itemId);
    if (!item) {
      return { ok: false, error: 'Работа не найдена.' };
    }
    if (item.userId !== userId) {
      return { ok: false, error: 'Вы можете редактировать только свои работы.' };
    }

    if (payload.title !== undefined) {
      if (!payload.title.trim()) {
        return { ok: false, error: 'Введите название работы.' };
      }
      if (payload.title.length > MAX_TITLE_LENGTH) {
        return { ok: false, error: `Название не должно превышать ${MAX_TITLE_LENGTH} символов.` };
      }
    }
    if (payload.media) {
      const oversizedFile = getOversizedMediaFile(payload.media);
      if (oversizedFile) {
        return { ok: false, error: `Файл «${oversizedFile.name}» выше 50 МБ.` };
      }
    }

    const updatedItem: PortfolioItem = {
      ...item,
      title: payload.title !== undefined ? payload.title.trim() : item.title,
      category: payload.category !== undefined ? payload.category : item.category,
      subcategory: payload.subcategory !== undefined ? payload.subcategory : item.subcategory,
      coverImage: payload.coverImage !== undefined ? payload.coverImage : item.coverImage,
      media: payload.media !== undefined
        ? payload.media.map((m) => ({
            id: crypto.randomUUID(),
            name: m.name,
            size: m.size,
            type: m.type,
            dataUrl: m.dataUrl,
          }))
        : item.media,
    };

    setPortfolioItems((prev) => prev.map((i) => (i.id === itemId ? updatedItem : i)));
    return { ok: true, item: updatedItem };
  };

  const deletePortfolioItem = (itemId: string, userId: string): PortfolioActionResult => {
    const item = portfolioItems.find((i) => i.id === itemId);
    if (!item) {
      return { ok: false, error: 'Работа не найдена.' };
    }
    if (item.userId !== userId) {
      return { ok: false, error: 'Вы можете удалять только свои работы.' };
    }

    setPortfolioItems((prev) => prev.filter((i) => i.id !== itemId));
    return { ok: true, item };
  };

  const removeUserPortfolio = (userId: string) => {
    setPortfolioItems((prev) => prev.filter((item) => item.userId !== userId));
  };

  const value = useMemo(
    () => ({
      portfolioItems,
      createPortfolioItem,
      updatePortfolioItem,
      deletePortfolioItem,
      removeUserPortfolio,
    }),
    [portfolioItems]
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio() {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within PortfolioProvider');
  }
  return context;
}
