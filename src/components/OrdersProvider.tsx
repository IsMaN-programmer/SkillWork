import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AuthUser } from './AuthProvider';

export type OrderPriceType = 'negotiable' | 'final';
export type OrderStatus = 'active' | 'closed';
export type OfferDurationUnit = 'day' | 'week' | 'month';

export interface OrderCategoryOption {
  category: string;
  subcategories: string[];
}

export const ORDER_CATEGORY_OPTIONS: OrderCategoryOption[] = [
  { category: 'Дизайн', subcategories: ['Создание логотипа', 'UX/UI дизайн', 'Баннеры'] },
  { category: 'IT', subcategories: ['Frontend разработка', 'Backend разработка', 'Тестирование'] },
  { category: 'Маркетинг и Продвижение', subcategories: ['SMM', 'Таргет', 'SEO'] },
  { category: 'Тексты и Переводы', subcategories: ['Копирайтинг', 'Рерайтинг', 'Перевод'] },
  { category: 'Видео, Аудио и Анимация', subcategories: ['Монтаж видео', 'Озвучка', '2D анимация'] },
  { category: 'Образование и Консалтинг', subcategories: ['Обучение', 'Консультации', 'Аудит'] },
];

export const ORDER_FILTER_OPTIONS = ['All', ...ORDER_CATEGORY_OPTIONS.map((item) => item.category)];

export interface OrderAttachment {
  id: string;
  name: string;
  size: number;
  dataUrl?: string;
}

export interface OrderOffer {
  id: string;
  userId: string;
  userEmail: string;
  description: string;
  price: number;
  durationValue: number;
  durationUnit: OfferDurationUnit;
  portfolio: OrderAttachment[];
  offeredAt: string;
  viewedByBuyer: boolean;
}

export interface OrderItem {
  id: string;
  title: string;
  description: string;
  status: OrderStatus;
  category: string;
  subcategory: string;
  price: number;
  priceType: OrderPriceType;
  attachments: OrderAttachment[];
  createdAt: string;
  createdBy: {
    id: string;
    email: string;
  };
  views: number;
  offers: OrderOffer[];
  viewedBy: string[];
}

interface CreateOrderPayload {
  title: string;
  description: string;
  category: string;
  subcategory: string;
  price: number;
  priceType: OrderPriceType;
  attachments: Array<Pick<OrderAttachment, 'name' | 'size' | 'dataUrl'>>;
}

interface CreateOfferPayload {
  description: string;
  price: number | null;
  durationValue: number;
  durationUnit: OfferDurationUnit;
  portfolio: Array<Pick<OrderAttachment, 'name' | 'size' | 'dataUrl'>>;
}

type OrdersActionResult =
  | { ok: true; order: OrderItem }
  | { ok: false; error: string };

interface OrdersContextType {
  orders: OrderItem[];
  createOrder: (payload: CreateOrderPayload, createdBy: AuthUser) => OrdersActionResult;
  submitOffer: (orderId: string, user: AuthUser, payload: CreateOfferPayload) => OrdersActionResult;
  incrementViews: (orderIds: string[], viewerId: string | null) => void;
  markOfferAsViewed: (orderId: string, offerId: string, buyerId: string) => OrdersActionResult;
  closeOrder: (orderId: string, userId: string) => OrdersActionResult;
  deleteOrder: (orderId: string, userId: string) => OrdersActionResult;
  removeUserData: (userId: string) => void;
}

const ORDERS_KEY = 'skillwork.local.orders';
const MAX_ATTACHMENT_DATA_URL_LENGTH = 140_000;
const MAX_STORED_ORDERS = 120;

const OrdersContext = createContext<OrdersContextType | undefined>(undefined);

function normalizeDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (!value.startsWith('data:')) return undefined;
  if (value.length > MAX_ATTACHMENT_DATA_URL_LENGTH) return undefined;
  return value;
}

function normalizeDurationUnit(value: unknown): OfferDurationUnit {
  if (value === 'week' || value === 'month') return value;
  return 'day';
}

function normalizeAttachment(input: Partial<OrderAttachment>): OrderAttachment | null {
  if (!input?.id || !input?.name) return null;
  return {
    id: input.id,
    name: input.name,
    size: Number(input.size) || 0,
    dataUrl: normalizeDataUrl(input.dataUrl),
  };
}

function sanitizeAttachmentForStorage(file: Pick<OrderAttachment, 'name' | 'size' | 'dataUrl'>): OrderAttachment {
  return {
    id: crypto.randomUUID(),
    name: file.name,
    size: Number(file.size) || 0,
    dataUrl: normalizeDataUrl(file.dataUrl),
  };
}

function normalizeOffer(input: Partial<OrderOffer>, fallbackPrice: number): OrderOffer | null {
  if (!input?.userId) return null;

  const portfolio = Array.isArray(input.portfolio)
    ? input.portfolio
        .map((item) => normalizeAttachment(item as Partial<OrderAttachment>))
        .filter((item): item is OrderAttachment => item !== null)
    : [];

  const price = Number(input.price);

  return {
    id: typeof input.id === 'string' && input.id ? input.id : crypto.randomUUID(),
    userId: input.userId,
    userEmail: typeof input.userEmail === 'string' && input.userEmail ? input.userEmail : 'unknown@local',
    description:
      typeof input.description === 'string' && input.description.trim()
        ? input.description.trim()
        : 'Предложение без описания.',
    price: Number.isFinite(price) && price > 0 ? Math.floor(price) : Math.floor(fallbackPrice),
    durationValue: Number.isFinite(Number(input.durationValue)) && Number(input.durationValue) > 0
      ? Math.floor(Number(input.durationValue))
      : 1,
    durationUnit: normalizeDurationUnit(input.durationUnit),
    portfolio,
    offeredAt: input.offeredAt || new Date().toISOString(),
    viewedByBuyer: input.viewedByBuyer === true,
  };
}

function normalizeOrder(input: Partial<OrderItem>): OrderItem | null {
  if (!input.id || !input.title || !input.description || !input.category || !input.subcategory) {
    return null;
  }

  const viewedBy = Array.isArray(input.viewedBy)
    ? Array.from(
        new Set(
          input.viewedBy.filter((viewerId): viewerId is string => typeof viewerId === 'string' && viewerId.length > 0)
        )
      )
    : [];

  return {
    id: input.id,
    title: input.title,
    description: input.description,
    status: input.status === 'closed' ? 'closed' : 'active',
    category: input.category,
    subcategory: input.subcategory,
    price: Number(input.price) || 0,
    priceType: input.priceType === 'final' ? 'final' : 'negotiable',
    attachments: Array.isArray(input.attachments)
      ? input.attachments
          .map((item) => normalizeAttachment(item as Partial<OrderAttachment>))
          .filter((item): item is OrderAttachment => item !== null)
      : [],
    createdAt: input.createdAt || new Date().toISOString(),
    createdBy: {
      id: input.createdBy?.id || 'unknown',
      email: input.createdBy?.email || 'unknown@local',
    },
    views: Math.max(Number(input.views) || 0, viewedBy.length),
    offers: Array.isArray(input.offers)
      ? input.offers
          .map((offer) => normalizeOffer(offer as Partial<OrderOffer>, Number(input.price) || 0))
          .filter((offer): offer is OrderOffer => offer !== null)
      : [],
    viewedBy,
  };
}

function sortOrdersDesc(orders: OrderItem[]): OrderItem[] {
  return [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

function readOrders(): OrderItem[] {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<OrderItem>>;
    if (!Array.isArray(parsed)) return [];

    return sortOrdersDesc(
      parsed
        .map((item) => normalizeOrder(item))
        .filter((item): item is OrderItem => item !== null)
    );
  } catch {
    return [];
  }
}

function tryWriteOrders(orders: OrderItem[]): boolean {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(sortOrdersDesc(orders)));
    return true;
  } catch {
    return false;
  }
}

function dropOfferPortfolioData(orders: OrderItem[]): OrderItem[] {
  return orders.map((order) => ({
    ...order,
    offers: order.offers.map((offer) => ({
      ...offer,
      portfolio: offer.portfolio.map((file) => ({
        ...file,
        dataUrl: undefined as string | undefined,
      })),
    })),
  }));
}

function dropAllAttachmentData(orders: OrderItem[]): OrderItem[] {
  return orders.map((order) => ({
    ...order,
    attachments: order.attachments.map((file) => ({
      ...file,
      dataUrl: undefined as string | undefined,
    })),
    offers: order.offers.map((offer) => ({
      ...offer,
      portfolio: offer.portfolio.map((file) => ({
        ...file,
        dataUrl: undefined as string | undefined,
      })),
    })),
  }));
}

function writeOrders(orders: OrderItem[]): void {
  const sorted = sortOrdersDesc(orders);
  if (tryWriteOrders(sorted)) return;

  const withoutOfferData = dropOfferPortfolioData(sorted);
  if (tryWriteOrders(withoutOfferData)) return;

  const withoutAnyData = dropAllAttachmentData(withoutOfferData);
  if (tryWriteOrders(withoutAnyData)) return;

  // Last-resort fallback: keep only recent orders without binary payloads.
  tryWriteOrders(withoutAnyData.slice(0, MAX_STORED_ORDERS));
}

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<OrderItem[]>(() => readOrders());

  useEffect(() => {
    writeOrders(orders);
  }, [orders]);

  const createOrder = (payload: CreateOrderPayload, createdBy: AuthUser): OrdersActionResult => {
    if (!payload.title.trim()) return { ok: false, error: 'Введите название заказа.' };
    if (!payload.description.trim()) return { ok: false, error: 'Введите описание заказа.' };
    if (payload.description.trim().length > 500) {
      return { ok: false, error: 'Описание не должно превышать 500 символов.' };
    }
    if (!payload.category) return { ok: false, error: 'Выберите категорию.' };
    if (!payload.subcategory) return { ok: false, error: 'Выберите подкатегорию.' };
    if (!Number.isFinite(payload.price) || payload.price <= 0) {
      return { ok: false, error: 'Укажите корректную цену в сумах.' };
    }

    const order: OrderItem = {
      id: crypto.randomUUID(),
      title: payload.title.trim(),
      description: payload.description.trim(),
      status: 'active',
      category: payload.category,
      subcategory: payload.subcategory,
      price: Math.floor(payload.price),
      priceType: payload.priceType,
      attachments: payload.attachments.map((file) => sanitizeAttachmentForStorage(file)),
      createdAt: new Date().toISOString(),
      createdBy: {
        id: createdBy.id,
        email: createdBy.email,
      },
      views: 0,
      offers: [],
      viewedBy: [],
    };

    setOrders((prev) => sortOrdersDesc([order, ...prev]));
    return { ok: true, order };
  };

  const submitOffer = (orderId: string, user: AuthUser, payload: CreateOfferPayload): OrdersActionResult => {
    const target = orders.find((order) => order.id === orderId);
    if (!target) return { ok: false, error: 'Заказ не найден.' };
    if (target.status === 'closed') {
      return { ok: false, error: 'Этот заказ уже закрыт.' };
    }
    if (target.createdBy.id === user.id) {
      return { ok: false, error: 'Нельзя откликнуться на собственный заказ.' };
    }
    if (target.offers.some((offer) => offer.userId === user.id)) {
      return { ok: false, error: 'Вы уже предложили услугу по этому заказу.' };
    }

    const description = payload.description.trim();
    if (!description) {
      return { ok: false, error: 'Добавьте описание вашего предложения.' };
    }
    if (description.length > 2000) {
      return { ok: false, error: 'Описание предложения не должно превышать 2000 символов.' };
    }

    const durationValue = Math.floor(Number(payload.durationValue));
    if (!Number.isFinite(durationValue) || durationValue <= 0) {
      return { ok: false, error: 'Укажите срок выполнения.' };
    }

    let offerPrice = target.price;
    if (target.priceType === 'negotiable') {
      const normalizedPrice = Number(payload.price);
      if (!Number.isFinite(normalizedPrice) || normalizedPrice <= 0) {
        return { ok: false, error: 'Укажите вашу цену в сумах.' };
      }
      offerPrice = Math.floor(normalizedPrice);
    }

    const offer: OrderOffer = {
      id: crypto.randomUUID(),
      userId: user.id,
      userEmail: user.email,
      description,
      price: offerPrice,
      durationValue,
      durationUnit: normalizeDurationUnit(payload.durationUnit),
      portfolio: payload.portfolio.map((file) => sanitizeAttachmentForStorage(file)),
      offeredAt: new Date().toISOString(),
      viewedByBuyer: false,
    };

    const nextOrder: OrderItem = {
      ...target,
      offers: [...target.offers, offer],
    };

    setOrders((prev) => prev.map((order) => (order.id === orderId ? nextOrder : order)));
    return { ok: true, order: nextOrder };
  };

  const incrementViews = (orderIds: string[], viewerId: string | null) => {
    if (!orderIds.length || !viewerId) return;

    const ids = new Set(orderIds);
    setOrders((prev) => {
      let changed = false;

      const next = prev.map((order) => {
        if (!ids.has(order.id)) return order;
        if (order.viewedBy.includes(viewerId)) return order;

        changed = true;
        return {
          ...order,
          views: order.views + 1,
          viewedBy: [...order.viewedBy, viewerId],
        };
      });

      return changed ? next : prev;
    });
  };

  const closeOrder = (orderId: string, userId: string): OrdersActionResult => {
    const target = orders.find((order) => order.id === orderId);
    if (!target) return { ok: false, error: 'Заказ не найден.' };
    if (target.createdBy.id !== userId) {
      return { ok: false, error: 'Закрывать можно только свои заказы.' };
    }
    if (target.status === 'closed') {
      return { ok: false, error: 'Заказ уже находится в истории.' };
    }

    const nextOrder: OrderItem = { ...target, status: 'closed' };
    setOrders((prev) => prev.map((order) => (order.id === orderId ? nextOrder : order)));
    return { ok: true, order: nextOrder };
  };

  const markOfferAsViewed = (orderId: string, offerId: string, buyerId: string): OrdersActionResult => {
    const target = orders.find((order) => order.id === orderId);
    if (!target) return { ok: false, error: 'Заказ не найден.' };
    if (target.createdBy.id !== buyerId) {
      return { ok: false, error: 'Только покупатель может отметить предложение как просмотренное.' };
    }

    const offerIndex = target.offers.findIndex((offer) => offer.id === offerId);
    if (offerIndex === -1) return { ok: false, error: 'Предложение не найдено.' };

    const nextOffers = [...target.offers];
    nextOffers[offerIndex] = { ...nextOffers[offerIndex], viewedByBuyer: true };

    const nextOrder: OrderItem = { ...target, offers: nextOffers };
    setOrders((prev) => prev.map((order) => (order.id === orderId ? nextOrder : order)));
    return { ok: true, order: nextOrder };
  };

  const deleteOrder = (orderId: string, userId: string): OrdersActionResult => {
    const target = orders.find((order) => order.id === orderId);
    if (!target) return { ok: false, error: 'Заказ не найден.' };
    if (target.createdBy.id !== userId) {
      return { ok: false, error: 'Удалять можно только свои заказы.' };
    }
    if (target.status === 'closed') {
      return { ok: false, error: 'Заказ из истории удалить нельзя.' };
    }

    setOrders((prev) => prev.filter((order) => order.id !== orderId));
    return { ok: true, order: target };
  };

  const removeUserData = (userId: string) => {
    setOrders((prev) =>
      prev
        .filter((order) => order.createdBy.id !== userId)
        .map((order) => ({
          ...order,
          offers: order.offers.filter((offer) => offer.userId !== userId),
          viewedBy: order.viewedBy.filter((viewerId) => viewerId !== userId),
        }))
    );
  };

  const value = useMemo(
    () => ({
      orders: sortOrdersDesc(orders),
      createOrder,
      submitOffer,
      incrementViews,
      markOfferAsViewed,
      closeOrder,
      deleteOrder,
      removeUserData,
    }),
    [orders]
  );

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

export function useOrders() {
  const context = useContext(OrdersContext);
  if (!context) {
    throw new Error('useOrders must be used within OrdersProvider');
  }
  return context;
}
