import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AuthUser } from './AuthProvider';

export type OrderPriceType = 'negotiable' | 'final';
export type OrderStatus = 'active' | 'closed';
export type OfferDurationUnit = 'day' | 'week' | 'month';
export type DealPhase =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'payment_submitted'
  | 'payment_confirmed'
  | 'delivered'
  | 'completed'
  | 'cancel_requested'
  | 'cancelled';
export type DealSource = 'existing' | 'new';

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
const ORDER_TITLE_MAX_LENGTH = 50;
const ORDER_DESCRIPTION_MAX_LENGTH = 1500;

export const PRICE_MIN = 100_000;
export const PRICE_MAX = 100_000_000;

export const DURATION_OPTIONS: Record<OfferDurationUnit, number[]> = {
  day: [1, 2, 3, 4, 5, 6, 7],
  week: [1, 2, 3, 4],
  month: [1],
};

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

export interface DealContract {
  source: DealSource;
  title: string;
  description: string;
  offerDescription: string;
  price: number;
  priceType: OrderPriceType;
  durationValue: number;
  durationUnit: OfferDurationUnit;
  commissionRate: number;
  createdAt: string;
  createdBy: string;
}

export interface DealPayment {
  amount: number;
  submittedAt?: string;
  confirmedAt?: string;
  rejectedAt?: string;
}

export interface DealDelivery {
  attachments: OrderAttachment[];
  note?: string;
  link?: string;
  submittedAt: string;
}

export interface DealReview {
  reviewerId: string;
  rating: number;
  createdAt: string;
}

export interface DealCancel {
  requestedBy: string;
  requestedAt: string;
  resolvedAt?: string;
  accepted?: boolean;
  previousPhase?: DealPhase;
}

export interface OrderDeal {
  id: string;
  orderId: string;
  buyerId: string;
  freelancerId: string;
  phase: DealPhase;
  contract?: DealContract;
  acceptedBy: string[];
  payment?: DealPayment;
  delivery?: DealDelivery;
  reviews?: DealReview[];
  cancel?: DealCancel;
  admin?: {
    payoutConfirmedAt?: string;
    refundConfirmedAt?: string;
  };
  updatedAt?: string;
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
  selectedFreelancerId?: string;
  deal?: OrderDeal;
}

export function isOrderLockedForOffers(order: OrderItem): boolean {
  const deal = order.deal;
  if (!deal) return false;
  if (deal.phase === 'draft' || deal.phase === 'cancelled' || deal.phase === 'completed') return false;
  return deal.acceptedBy.includes(deal.buyerId) && deal.acceptedBy.includes(deal.freelancerId);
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
  requestContract: (orderId: string, buyerId: string, freelancerId: string) => OrdersActionResult;
  sendContract: (orderId: string, freelancerId: string, contract: DealContract) => OrdersActionResult;
  requestContractChange: (orderId: string, userId: string) => OrdersActionResult;
  acceptContract: (orderId: string, userId: string) => OrdersActionResult;
  submitPayment: (orderId: string, buyerId: string) => OrdersActionResult;
  confirmPayment: (orderId: string) => OrdersActionResult;
  rejectPayment: (orderId: string) => OrdersActionResult;
  submitDelivery: (orderId: string, freelancerId: string, delivery: DealDelivery) => OrdersActionResult;
  completeDeal: (orderId: string, buyerId: string) => OrdersActionResult;
  requestCancel: (orderId: string, userId: string) => OrdersActionResult;
  respondCancel: (orderId: string, userId: string, accept: boolean) => OrdersActionResult;
  confirmPayout: (orderId: string) => OrdersActionResult;
  confirmRefund: (orderId: string) => OrdersActionResult;
  adminDeleteOrder: (orderId: string) => OrdersActionResult;
  addReview: (orderId: string, reviewerId: string, rating: number) => OrdersActionResult;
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

function isPriceInRange(value: number): boolean {
  return Number.isFinite(value) && value >= PRICE_MIN && value <= PRICE_MAX;
}

function isDurationAllowed(unit: OfferDurationUnit, value: number): boolean {
  return DURATION_OPTIONS[unit].includes(value);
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
  const durationUnit = normalizeDurationUnit(input.durationUnit);
  const rawDurationValue = Math.floor(Number(input.durationValue));
  const durationValue = Number.isFinite(rawDurationValue) && isDurationAllowed(durationUnit, rawDurationValue)
    ? rawDurationValue
    : DURATION_OPTIONS[durationUnit][0];

  return {
    id: typeof input.id === 'string' && input.id ? input.id : crypto.randomUUID(),
    userId: input.userId,
    userEmail: typeof input.userEmail === 'string' && input.userEmail ? input.userEmail : 'unknown@local',
    description:
      typeof input.description === 'string' && input.description.trim()
        ? input.description.trim()
        : 'Предложение без описания.',
    price: Number.isFinite(price) && price > 0 ? Math.floor(price) : Math.floor(fallbackPrice),
    durationValue,
    durationUnit,
    portfolio,
    offeredAt: input.offeredAt || new Date().toISOString(),
    viewedByBuyer: input.viewedByBuyer === true,
  };
}

function normalizeDealPhase(value: unknown): DealPhase {
  switch (value) {
    case 'sent':
    case 'accepted':
    case 'payment_submitted':
    case 'payment_confirmed':
    case 'delivered':
    case 'completed':
    case 'cancel_requested':
    case 'cancelled':
      return value;
    default:
      return 'draft';
  }
}

function normalizeContract(input: Partial<DealContract>): DealContract | null {
  if (!input?.title || !input.description || !input.createdBy) return null;
  const price = Math.floor(Number(input.price));
  const durationUnit = normalizeDurationUnit(input.durationUnit);
  const rawDurationValue = Math.floor(Number(input.durationValue));
  const durationValue = Number.isFinite(rawDurationValue) && isDurationAllowed(durationUnit, rawDurationValue)
    ? rawDurationValue
    : DURATION_OPTIONS[durationUnit][0];
  return {
    source: input.source === 'new' ? 'new' : 'existing',
    title: String(input.title),
    description: String(input.description),
    offerDescription: typeof input.offerDescription === 'string' ? input.offerDescription : '',
    price: Number.isFinite(price) && price > 0 ? price : 0,
    priceType: input.priceType === 'final' ? 'final' : 'negotiable',
    durationValue,
    durationUnit,
    commissionRate: Number.isFinite(Number(input.commissionRate)) ? Number(input.commissionRate) : 0.1,
    createdAt: input.createdAt || new Date().toISOString(),
    createdBy: String(input.createdBy),
  };
}

function normalizePayment(input: Partial<DealPayment>): DealPayment | undefined {
  if (!input || !Number.isFinite(Number(input.amount))) return undefined;
  return {
    amount: Math.floor(Number(input.amount)),
    submittedAt: typeof input.submittedAt === 'string' ? input.submittedAt : undefined,
    confirmedAt: typeof input.confirmedAt === 'string' ? input.confirmedAt : undefined,
    rejectedAt: typeof input.rejectedAt === 'string' ? input.rejectedAt : undefined,
  };
}

function normalizeDelivery(input: Partial<DealDelivery>): DealDelivery | undefined {
  if (!input?.submittedAt) return undefined;
  const attachments = Array.isArray(input.attachments)
    ? input.attachments
        .map((item) => normalizeAttachment(item as Partial<OrderAttachment>))
        .filter((item): item is OrderAttachment => item !== null)
    : [];

  return {
    attachments,
    note: typeof input.note === 'string' ? input.note : undefined,
    link: typeof input.link === 'string' ? input.link : undefined,
    submittedAt: input.submittedAt,
  };
}

function normalizeReviews(input: unknown): DealReview[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const reviews = input
    .map((item) => item as Partial<DealReview>)
    .filter((item) => !!item.reviewerId && Number.isFinite(Number(item.rating)))
    .map((item) => ({
      reviewerId: String(item.reviewerId),
      rating: Math.min(5, Math.max(1, Math.floor(Number(item.rating)))),
      createdAt: item.createdAt || new Date().toISOString(),
    }));
  return reviews.length ? reviews : undefined;
}

function normalizeCancel(input: Partial<DealCancel>): DealCancel | undefined {
  if (!input?.requestedBy || !input.requestedAt) return undefined;
  return {
    requestedBy: String(input.requestedBy),
    requestedAt: String(input.requestedAt),
    resolvedAt: typeof input.resolvedAt === 'string' ? input.resolvedAt : undefined,
    accepted: input.accepted === true ? true : input.accepted === false ? false : undefined,
    previousPhase: input.previousPhase ? normalizeDealPhase(input.previousPhase) : undefined,
  };
}

function normalizeDeal(input: Partial<OrderDeal>): OrderDeal | undefined {
  if (!input?.id || !input.orderId || !input.buyerId || !input.freelancerId) return undefined;

  const acceptedBy = Array.isArray(input.acceptedBy)
    ? Array.from(new Set(input.acceptedBy.filter((id): id is string => typeof id === 'string' && id.length > 0)))
    : [];

  return {
    id: input.id,
    orderId: input.orderId,
    buyerId: input.buyerId,
    freelancerId: input.freelancerId,
    phase: normalizeDealPhase(input.phase),
    contract: input.contract ? normalizeContract(input.contract) || undefined : undefined,
    acceptedBy,
    payment: input.payment ? normalizePayment(input.payment) : undefined,
    delivery: input.delivery ? normalizeDelivery(input.delivery) : undefined,
    reviews: normalizeReviews(input.reviews),
    cancel: input.cancel ? normalizeCancel(input.cancel) : undefined,
    admin: input.admin
      ? {
          payoutConfirmedAt:
            typeof input.admin.payoutConfirmedAt === 'string' ? input.admin.payoutConfirmedAt : undefined,
          refundConfirmedAt:
            typeof input.admin.refundConfirmedAt === 'string' ? input.admin.refundConfirmedAt : undefined,
        }
      : undefined,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : undefined,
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
    selectedFreelancerId:
      typeof input.selectedFreelancerId === 'string' && input.selectedFreelancerId
        ? input.selectedFreelancerId
        : undefined,
    deal: input.deal ? normalizeDeal(input.deal) : undefined,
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

  const updateOrder = (
    orderId: string,
    updater: (order: OrderItem) => OrderItem | null,
    errorMessage = 'Невозможно выполнить действие.'
  ): OrdersActionResult => {
    const target = orders.find((order) => order.id === orderId);
    if (!target) return { ok: false, error: 'Заказ не найден.' };
    const nextOrder = updater(target);
    if (!nextOrder) return { ok: false, error: errorMessage };
    setOrders((prev) => prev.map((order) => (order.id === orderId ? nextOrder : order)));
    return { ok: true, order: nextOrder };
  };

  const createOrder = (payload: CreateOrderPayload, createdBy: AuthUser): OrdersActionResult => {
    if (!payload.title.trim()) return { ok: false, error: 'Введите название заказа.' };
    if (payload.title.trim().length > ORDER_TITLE_MAX_LENGTH) {
      return { ok: false, error: `Название заказа не должно превышать ${ORDER_TITLE_MAX_LENGTH} символов.` };
    }
    if (!payload.description.trim()) return { ok: false, error: 'Введите описание заказа.' };
    if (payload.description.trim().length > ORDER_DESCRIPTION_MAX_LENGTH) {
      return { ok: false, error: `Описание не должно превышать ${ORDER_DESCRIPTION_MAX_LENGTH} символов.` };
    }
    if (!payload.category) return { ok: false, error: 'Выберите категорию.' };
    if (!payload.subcategory) return { ok: false, error: 'Выберите подкатегорию.' };
    if (!Number.isFinite(payload.price) || payload.price <= 0) {
      return { ok: false, error: 'Укажите корректную цену в сумах.' };
    }
    if (payload.price < PRICE_MIN) {
      return { ok: false, error: `Минимальная цена: ${PRICE_MIN.toLocaleString('ru-RU')} сум.` };
    }
    if (payload.price > PRICE_MAX) {
      return { ok: false, error: `Максимальная цена: ${PRICE_MAX.toLocaleString('ru-RU')} сум.` };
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
      selectedFreelancerId: undefined,
      deal: undefined,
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
    if (isOrderLockedForOffers(target)) {
      return { ok: false, error: 'Покупатель уже выбрал исполнителя.' };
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

    const durationUnit = normalizeDurationUnit(payload.durationUnit);
    const durationValue = Math.floor(Number(payload.durationValue));
    if (!Number.isFinite(durationValue) || !isDurationAllowed(durationUnit, durationValue)) {
      return { ok: false, error: 'Укажите срок выполнения.' };
    }

    let offerPrice = target.price;
    if (target.priceType === 'negotiable') {
      const normalizedPrice = Number(payload.price);
      if (!Number.isFinite(normalizedPrice) || normalizedPrice <= 0) {
        return { ok: false, error: 'Укажите вашу цену в сумах.' };
      }
      if (!isPriceInRange(normalizedPrice)) {
        return {
          ok: false,
          error: `Цена должна быть от ${PRICE_MIN.toLocaleString('ru-RU')} до ${PRICE_MAX.toLocaleString('ru-RU')} сум.`,
        };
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
      durationUnit,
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
    if (target.deal && target.deal.phase !== 'cancelled' && target.deal.phase !== 'completed') {
      return { ok: false, error: 'Нельзя удалить заказ с активным договором.' };
    }

    setOrders((prev) => prev.filter((order) => order.id !== orderId));
    return { ok: true, order: target };
  };

  const requestContract = (orderId: string, buyerId: string, freelancerId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        if (order.createdBy.id !== buyerId) {
          return null;
        }
        if (order.deal) {
          const completedAndSettled = order.deal.phase === 'completed' && !!order.deal.admin?.payoutConfirmedAt;
          const cancelledAndRefunded = order.deal.phase === 'cancelled' && !!order.deal.admin?.refundConfirmedAt;
          if (!completedAndSettled && !cancelledAndRefunded) return null;
        }

      const deal: OrderDeal = {
        id: crypto.randomUUID(),
        orderId: order.id,
        buyerId,
        freelancerId,
        phase: 'draft',
        acceptedBy: [],
        updatedAt: new Date().toISOString(),
      };

        return {
          ...order,
          selectedFreelancerId: freelancerId,
          deal,
        };
      },
      'Договор уже находится в работе.'
    );
  };

  const sendContract = (orderId: string, freelancerId: string, contract: DealContract): OrdersActionResult => {
    const title = contract.title.trim();
    const description = contract.description.trim();
    const offerDescription = contract.offerDescription.trim();
    const price = Math.floor(Number(contract.price));
    const durationUnit = normalizeDurationUnit(contract.durationUnit);
    const durationValue = Math.floor(Number(contract.durationValue));

    if (!title || !description) {
      return { ok: false, error: 'Заполните название и описание договора.' };
    }
    if (!isPriceInRange(price)) {
      return {
        ok: false,
        error: `Цена должна быть от ${PRICE_MIN.toLocaleString('ru-RU')} до ${PRICE_MAX.toLocaleString('ru-RU')} сум.`,
      };
    }
    if (!isDurationAllowed(durationUnit, durationValue)) {
      return { ok: false, error: 'Укажите срок из доступного списка.' };
    }

    const normalizedContract: DealContract = {
      ...contract,
      title,
      description,
      offerDescription,
      price,
      durationValue,
      durationUnit,
    };

    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || deal.freelancerId !== freelancerId) return null;

        return {
          ...order,
          selectedFreelancerId: freelancerId,
          deal: {
            ...deal,
            contract: normalizedContract,
            phase: 'sent',
            acceptedBy: [],
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Отправить договор не удалось.'
    );
  };

  const requestContractChange = (orderId: string, userId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || (deal.buyerId !== userId && deal.freelancerId !== userId)) return null;
        if (deal.phase !== 'sent' && deal.phase !== 'accepted') return null;

        return {
          ...order,
          deal: {
            ...deal,
            phase: 'draft',
            contract: undefined,
            acceptedBy: [],
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Запрос на изменение недоступен.'
    );
  };

  const acceptContract = (orderId: string, userId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal) return null;
        if (deal.buyerId !== userId && deal.freelancerId !== userId) return null;
        if (deal.phase !== 'sent' && deal.phase !== 'accepted') return null;

        const nextAcceptedBy = deal.acceptedBy.includes(userId)
          ? deal.acceptedBy
          : [...deal.acceptedBy, userId];

        const bothSidesAccepted =
          nextAcceptedBy.includes(deal.buyerId) && nextAcceptedBy.includes(deal.freelancerId);
        const nextPhase = bothSidesAccepted ? 'accepted' : 'sent';

        return {
          ...order,
          deal: {
            ...deal,
            acceptedBy: nextAcceptedBy,
            phase: nextPhase,
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Принять договор не удалось.'
    );
  };

  const submitPayment = (orderId: string, buyerId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || deal.buyerId !== buyerId || !deal.contract) return null;
        if (deal.phase !== 'accepted' && deal.phase !== 'sent') return null;

      const amount = Math.floor(deal.contract.price);
        return {
          ...order,
          deal: {
            ...deal,
            phase: 'payment_submitted',
            payment: {
              amount,
              submittedAt: new Date().toISOString(),
            },
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Оплата недоступна на этом этапе.'
    );
  };

  const confirmPayment = (orderId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || !deal.payment) return null;
        if (deal.phase !== 'payment_submitted') return null;

        return {
          ...order,
          deal: {
            ...deal,
            phase: 'payment_confirmed',
            payment: {
              ...deal.payment,
              confirmedAt: new Date().toISOString(),
            },
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Нельзя подтвердить оплату.'
    );
  };

  const rejectPayment = (orderId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || !deal.payment) return null;
        if (deal.phase !== 'payment_submitted') return null;

        return {
          ...order,
          deal: {
            ...deal,
            phase: 'accepted',
            payment: {
              ...deal.payment,
              rejectedAt: new Date().toISOString(),
            },
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Нельзя отклонить оплату.'
    );
  };

  const submitDelivery = (orderId: string, freelancerId: string, delivery: DealDelivery): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || deal.freelancerId !== freelancerId) return null;
        if (deal.phase !== 'payment_confirmed') return null;

        return {
          ...order,
          deal: {
            ...deal,
            phase: 'delivered',
            delivery,
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Сдать работу пока нельзя.'
    );
  };

  const completeDeal = (orderId: string, buyerId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || deal.buyerId !== buyerId) return null;
        if (deal.phase !== 'delivered') return null;

        return {
          ...order,
          status: 'closed',
          deal: {
            ...deal,
            phase: 'completed',
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Закрыть заказ нельзя.'
    );
  };

  const requestCancel = (orderId: string, userId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal) return null;
        if (deal.buyerId !== userId && deal.freelancerId !== userId) return null;
        if (deal.phase !== 'payment_confirmed' && deal.phase !== 'delivered') return null;

        return {
          ...order,
          deal: {
            ...deal,
            phase: 'cancel_requested',
            cancel: {
              requestedBy: userId,
              requestedAt: new Date().toISOString(),
              previousPhase: deal.phase,
            },
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Отмена пока недоступна.'
    );
  };

  const respondCancel = (orderId: string, userId: string, accept: boolean): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || deal.phase !== 'cancel_requested' || !deal.cancel) return null;
        if (deal.cancel.requestedBy === userId) return null;

        if (accept) {
          return {
            ...order,
            status: 'closed',
            deal: {
              ...deal,
              phase: 'cancelled',
              cancel: {
                ...deal.cancel,
                accepted: true,
                resolvedAt: new Date().toISOString(),
              },
              updatedAt: new Date().toISOString(),
            },
          };
        }

        return {
          ...order,
          deal: {
            ...deal,
            phase: deal.cancel.previousPhase || 'payment_confirmed',
            cancel: {
              ...deal.cancel,
              accepted: false,
              resolvedAt: new Date().toISOString(),
            },
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Ответить на отмену нельзя.'
    );
  };

  const confirmPayout = (orderId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal) return null;
        return {
          ...order,
          deal: {
            ...deal,
            admin: {
              ...deal.admin,
              payoutConfirmedAt: new Date().toISOString(),
            },
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Нельзя подтвердить выплату.'
    );
  };

  const confirmRefund = (orderId: string): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal) return null;
        return {
          ...order,
          deal: {
            ...deal,
            admin: {
              ...deal.admin,
              refundConfirmedAt: new Date().toISOString(),
            },
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Нельзя подтвердить возврат.'
    );
  };

  const addReview = (orderId: string, reviewerId: string, rating: number): OrdersActionResult => {
    return updateOrder(
      orderId,
      (order) => {
        const deal = order.deal;
        if (!deal || deal.phase !== 'completed') return null;
        const existing = deal.reviews?.some((review) => review.reviewerId === reviewerId);
        if (existing) return null;

        const nextReviews = [...(deal.reviews || []), {
          reviewerId,
          rating: Math.min(5, Math.max(1, Math.floor(rating))),
          createdAt: new Date().toISOString(),
        }];

        return {
          ...order,
          deal: {
            ...deal,
            reviews: nextReviews,
            updatedAt: new Date().toISOString(),
          },
        };
      },
      'Отзыв уже отправлен.'
    );
  };

  const adminDeleteOrder = (orderId: string): OrdersActionResult => {
    const target = orders.find((order) => order.id === orderId);
    if (!target) return { ok: false, error: 'Заказ не найден.' };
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
          selectedFreelancerId: order.selectedFreelancerId === userId ? undefined : order.selectedFreelancerId,
          deal:
            order.deal && (order.deal.buyerId === userId || order.deal.freelancerId === userId)
              ? undefined
              : order.deal,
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
      requestContract,
      sendContract,
      requestContractChange,
      acceptContract,
      submitPayment,
      confirmPayment,
      rejectPayment,
      submitDelivery,
      completeDeal,
      requestCancel,
      respondCancel,
      confirmPayout,
      confirmRefund,
      adminDeleteOrder,
      addReview,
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
