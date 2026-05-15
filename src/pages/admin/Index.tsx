import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/components/AuthProvider';
import { useOrders, type DealPhase, type OrderItem } from '@/components/OrdersProvider';
import { useChat } from '@/components/ChatProvider';
import { useUserSettings } from '@/components/UserSettingsProvider';
import { getProfileDisplayName } from '@/lib/userProfile';

function formatPrice(value: number): string {
  return `${value.toLocaleString('ru-RU')} сум`;
}

function formatCardNumber(value?: string): string {
  if (!value) return 'Не указана';
  return value.replace(/\D/g, '').replace(/(\d{4})/g, '$1 ').trim();
}

function formatDate(value?: string): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('ru-RU');
}

function calculatePayout(value: number): number {
  return Math.max(0, Math.floor(value * 0.9));
}

function calculateRefund(value: number): number {
  return Math.max(0, Math.floor(value * 0.98));
}

function addDuration(start: Date, value: number, unit: 'day' | 'week' | 'month'): Date {
  const next = new Date(start);
  if (unit === 'week') {
    next.setDate(next.getDate() + value * 7);
    return next;
  }
  if (unit === 'month') {
    next.setMonth(next.getMonth() + value);
    return next;
  }
  next.setDate(next.getDate() + value);
  return next;
}

function formatDaysLeft(from?: string, durationValue?: number, unit?: 'day' | 'week' | 'month'): string {
  if (!from || !durationValue || !unit) return '—';
  const start = new Date(from);
  const due = addDuration(start, durationValue, unit);
  const diffMs = due.getTime() - Date.now();
  const days = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  return `${days} дн.`;
}

function phaseLabel(phase?: DealPhase): string {
  switch (phase) {
    case 'draft':
      return 'Черновик договора';
    case 'sent':
      return 'Договор отправлен';
    case 'accepted':
      return 'Договор принят';
    case 'payment_submitted':
      return 'Оплата на проверке';
    case 'payment_confirmed':
      return 'Оплата подтверждена';
    case 'delivered':
      return 'Работа отправлена';
    case 'completed':
      return 'Заказ завершен';
    case 'cancel_requested':
      return 'Запрошена отмена';
    case 'cancelled':
      return 'Заказ отменен';
    default:
      return '—';
  }
}

export default function AdminPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, getUserById } = useAuth();
  const {
    orders,
    confirmPayment,
    rejectPayment,
    confirmPayout,
    confirmRefund,
    adminDeleteOrder,
  } = useOrders();
  const { ensureConversation, sendSystemMessage } = useChat();
  const { getSettings } = useUserSettings();
  const [moderationSearch, setModerationSearch] = useState('');

  const isAdmin = user?.isAdmin === true;

  const paymentRequests = useMemo(
    () => orders.filter((order) => order.deal?.phase === 'payment_submitted'),
    [orders]
  );

  const payoutRequests = useMemo(
    () => orders.filter((order) => order.deal?.phase === 'completed' && !order.deal?.admin?.payoutConfirmedAt),
    [orders]
  );

  const refundRequests = useMemo(
    () => orders.filter((order) => order.deal?.phase === 'cancelled' && !order.deal?.admin?.refundConfirmedAt),
    [orders]
  );

  const activeDeals = useMemo(
    () => orders.filter((order) => ['payment_confirmed', 'delivered'].includes(order.deal?.phase || '')),
    [orders]
  );

  const confirmedThisMonth = useMemo(() => {
    const now = new Date();
    return orders.reduce((sum, order) => {
      const confirmedAt = order.deal?.payment?.confirmedAt;
      if (!confirmedAt) return sum;
      const date = new Date(confirmedAt);
      if (date.getMonth() !== now.getMonth() || date.getFullYear() !== now.getFullYear()) return sum;
      return sum + (order.deal?.payment?.amount || 0);
    }, 0);
  }, [orders]);

  const moderationOrders = useMemo(() => {
    const query = moderationSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (order.status === 'closed' || order.deal?.phase === 'completed' || order.deal?.phase === 'cancelled') return false;
      if (!query) return true;
      return order.title.toLowerCase().includes(query);
    });
  }, [orders, moderationSearch]);

  const notifyDeal = (order: OrderItem, message: string) => {
    const deal = order.deal;
    if (!deal) return;
    const buyer = getUserById(deal.buyerId);
    const freelancer = getUserById(deal.freelancerId);
    const conversation = ensureConversation({
      orderId: order.id,
      orderTitle: order.title,
      buyerId: deal.buyerId,
      buyerEmail: buyer?.email || order.createdBy.email,
      freelancerId: deal.freelancerId,
      freelancerEmail: freelancer?.email || order.offers.find((offer) => offer.userId === deal.freelancerId)?.userEmail || 'freelancer@local',
    });
    sendSystemMessage(conversation.id, message);
  };

  const openAdminChat = (order: OrderItem, target: 'buyer' | 'freelancer') => {
    const deal = order.deal;
    if (!deal) {
      toast.error('Сначала должен быть создан договор.');
      return;
    }
    const targetUserId = target === 'buyer' ? deal.buyerId : deal.freelancerId;
    navigate(`/chat?orderId=${encodeURIComponent(order.id)}&with=${encodeURIComponent(targetUserId)}`);
  };

  if (!isLoggedIn || !user) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Войдите в аккаунт</h1>
          <p className="text-slate-600 mb-6">Чтобы открыть админ панель, необходимо войти в систему.</p>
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

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Доступ ограничен</h1>
          <p className="text-slate-600 mb-6">Админ панель доступна только администратору.</p>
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
    <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
      <div className="max-w-[1200px] mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Админ панель</h1>
          <p className="text-slate-600 mt-1">Уведомления, оплаты и активные сделки Skillwork.</p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">Оплат подтверждено за месяц</p>
            <p className="text-2xl font-semibold text-slate-900 mt-2">{formatPrice(confirmedThisMonth)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">Запросов оплаты</p>
            <p className="text-2xl font-semibold text-slate-900 mt-2">{paymentRequests.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">Активных сделок</p>
            <p className="text-2xl font-semibold text-slate-900 mt-2">{activeDeals.length}</p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Уведомления</h2>

          {paymentRequests.length === 0 && payoutRequests.length === 0 && refundRequests.length === 0 ? (
            <p className="text-slate-600">Нет новых уведомлений.</p>
          ) : (
            <div className="space-y-4">
              {paymentRequests.map((order) => {
                const deal = order.deal;
                if (!deal) return null;
                const buyerSettings = getSettings(deal.buyerId);
                const freelancerSettings = getSettings(deal.freelancerId);
                const buyerName = getProfileDisplayName(order.createdBy.email, buyerSettings);
                const freelancerEmail = order.offers.find((offer) => offer.userId === deal.freelancerId)?.userEmail || '';
                const freelancerName = getProfileDisplayName(freelancerEmail || 'freelancer@local', freelancerSettings);
                return (
                  <div key={order.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Оплата на проверке</p>
                        <p className="text-xs text-slate-500">Заказ: {order.title}</p>
                        <p className="text-xs text-slate-500">Покупатель: {buyerName}</p>
                        <p className="text-xs text-slate-500">Фрилансер: {freelancerName}</p>
                        <p className="text-xs text-slate-500">Сумма: {formatPrice(deal.payment?.amount || 0)}</p>
                        <p className="text-xs text-slate-500">Держатель карты: {buyerSettings?.cardHolder || 'Не указан'}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            const result = confirmPayment(order.id);
                            if (result.ok === false) {
                              toast.error(result.error);
                              return;
                            }
                            notifyDeal(order, 'Оплата подтверждена администратором.');
                            toast.success('Оплата подтверждена.');
                          }}
                          className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm hover:bg-emerald-700"
                        >
                          Подтвердить
                        </button>
                        <button
                          onClick={() => {
                            const result = rejectPayment(order.id);
                            if (result.ok === false) {
                              toast.error(result.error);
                              return;
                            }
                            notifyDeal(order, 'Оплата отклонена администратором.');
                            toast.success('Оплата отклонена.');
                          }}
                          className="px-4 py-2 rounded-lg border border-rose-200 text-rose-600 text-sm bg-rose-50 hover:bg-rose-100"
                        >
                          Отклонить
                        </button>
                        <button
                          onClick={() => openAdminChat(order, 'buyer')}
                          className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm bg-white hover:bg-slate-100"
                        >
                          Написать покупателю
                        </button>
                        <button
                          onClick={() => openAdminChat(order, 'freelancer')}
                          className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm bg-white hover:bg-slate-100"
                        >
                          Написать фрилансеру
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {payoutRequests.map((order) => {
                const deal = order.deal;
                if (!deal) return null;
                const freelancerSettings = getSettings(deal.freelancerId);
                const freelancerEmail = order.offers.find((offer) => offer.userId === deal.freelancerId)?.userEmail || '';
                const freelancerName = getProfileDisplayName(freelancerEmail || 'freelancer@local', freelancerSettings);
                return (
                  <div key={order.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Выплата фрилансеру</p>
                        <p className="text-xs text-slate-500">Заказ: {order.title}</p>
                        <p className="text-xs text-slate-500">Фрилансер: {freelancerName}</p>
                        <p className="text-xs text-slate-500">
                          К выплате: {formatPrice(calculatePayout(deal.payment?.amount || 0))}
                        </p>
                        <p className="text-xs text-slate-500">Карта: {formatCardNumber(freelancerSettings?.cardNumber)}</p>
                        <p className="text-xs text-slate-500">Держатель карты: {freelancerSettings?.cardHolder || 'Не указан'}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            const result = confirmPayout(order.id);
                            if (result.ok === false) {
                              toast.error(result.error);
                              return;
                            }
                            notifyDeal(order, 'Выплата подтверждена администратором.');
                            toast.success('Выплата подтверждена.');
                          }}
                          className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm hover:bg-emerald-700"
                        >
                          Подтвердить выплату
                        </button>
                        <button
                          onClick={() => openAdminChat(order, 'freelancer')}
                          className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm bg-white hover:bg-slate-100"
                        >
                          Написать фрилансеру
                        </button>
                        <button
                          onClick={() => openAdminChat(order, 'buyer')}
                          className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm bg-white hover:bg-slate-100"
                        >
                          Написать покупателю
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {refundRequests.map((order) => {
                const deal = order.deal;
                if (!deal) return null;
                const buyerSettings = getSettings(deal.buyerId);
                const buyerName = getProfileDisplayName(order.createdBy.email, buyerSettings);
                const paymentAmount = deal.payment?.amount || 0;
                const refundAmount = calculateRefund(paymentAmount);
                const refundFee = paymentAmount - refundAmount;
                return (
                  <div key={order.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Возврат покупателю</p>
                        <p className="text-xs text-slate-500">Заказ: {order.title}</p>
                        <p className="text-xs text-slate-500">Покупатель: {buyerName}</p>
                        <p className="text-xs text-slate-500">К возврату (98%): {formatPrice(refundAmount)}</p>
                        <p className="text-xs text-slate-500">2% забирает компания Skillwork: {formatPrice(refundFee)}</p>
                        <p className="text-xs text-slate-500">Карта: {formatCardNumber(buyerSettings?.cardNumber)}</p>
                        <p className="text-xs text-slate-500">Держатель карты: {buyerSettings?.cardHolder || 'Не указан'}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            const result = confirmRefund(order.id);
                            if (result.ok === false) {
                              toast.error(result.error);
                              return;
                            }
                            notifyDeal(order, 'Возврат подтвержден администратором.');
                            toast.success('Возврат подтвержден.');
                          }}
                          className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm hover:bg-emerald-700"
                        >
                          Подтвердить возврат
                        </button>
                        <button
                          onClick={() => openAdminChat(order, 'buyer')}
                          className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm bg-white hover:bg-slate-100"
                        >
                          Написать покупателю
                        </button>
                        <button
                          onClick={() => openAdminChat(order, 'freelancer')}
                          className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm bg-white hover:bg-slate-100"
                        >
                          Написать фрилансеру
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Активные заказы</h2>
          {activeDeals.length === 0 ? (
            <p className="text-slate-600">Нет активных заказов.</p>
          ) : (
            <div className="space-y-3">
              {activeDeals.map((order) => {
                const deal = order.deal;
                if (!deal || !deal.contract) return null;
                const buyerSettings = getSettings(deal.buyerId);
                const freelancerSettings = getSettings(deal.freelancerId);
                const buyerName = getProfileDisplayName(order.createdBy.email, buyerSettings);
                const freelancerEmail = order.offers.find((offer) => offer.userId === deal.freelancerId)?.userEmail || '';
                const freelancerName = getProfileDisplayName(freelancerEmail || 'freelancer@local', freelancerSettings);
                const daysLeft = formatDaysLeft(deal.payment?.confirmedAt, deal.contract.durationValue, deal.contract.durationUnit);

                return (
                  <div key={order.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{order.title}</p>
                        <p className="text-xs text-slate-500">Статус: {phaseLabel(deal.phase)}</p>
                        <p className="text-xs text-slate-500">Покупатель: {buyerName}</p>
                        <p className="text-xs text-slate-500">Фрилансер: {freelancerName}</p>
                        <p className="text-xs text-slate-500">Срок: {deal.contract.durationValue} {deal.contract.durationUnit}</p>
                        <p className="text-xs text-slate-500">Осталось: {daysLeft}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Оплата</p>
                        <p className="text-sm font-semibold text-slate-900">{formatPrice(deal.payment?.amount || 0)}</p>
                        <p className="text-xs text-slate-500">Дата: {formatDate(deal.payment?.confirmedAt)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Заказы (модерация)</h2>
          <div className="mb-4">
            <input
              value={moderationSearch}
              onChange={(event) => setModerationSearch(event.target.value)}
              placeholder="Поиск по названию заказа"
              className="w-full md:w-96 px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
            />
          </div>
          {moderationOrders.length === 0 ? (
            <p className="text-slate-600">Заказов пока нет.</p>
          ) : (
            <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
              {moderationOrders.map((order) => (
                <div key={order.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{order.title}</p>
                      <p className="text-xs text-slate-500">Статус: {order.status === 'closed' ? 'История' : 'Активный'}</p>
                      <p className="text-xs text-slate-500">Состояние сделки: {phaseLabel(order.deal?.phase)}</p>
                    </div>
                    <button
                      onClick={() => {
                        const confirmed = window.confirm('Удалить заказ? Он будет удален у всех участников.');
                        if (!confirmed) return;
                        const result = adminDeleteOrder(order.id);
                        if (result.ok === false) {
                          toast.error(result.error);
                          return;
                        }
                        toast.success('Заказ удален.');
                      }}
                      className="px-4 py-2 rounded-lg border border-rose-200 text-rose-600 text-sm bg-rose-50 hover:bg-rose-100"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
