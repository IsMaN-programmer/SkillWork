import { Link, useNavigate } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { type OfferDurationUnit, type OrderItem, type OrderStatus, useOrders } from '@/components/OrdersProvider';
import { toast } from 'sonner';
import { useUserSettings } from '@/components/UserSettingsProvider';
import { getProfileAvatar, getProfileDisplayName } from '@/lib/userProfile';

interface ProjectEntry {
  kind: 'posted' | 'taken';
  status: OrderStatus;
  order: OrderItem;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return date.toLocaleDateString('ru-RU');
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPrice(price: number): string {
  return `${price.toLocaleString('ru-RU')} сум`;
}

function calculatePayout(value: number): number {
  return Math.max(0, Math.floor(value * 0.9));
}

function plural(value: number, one: string, few: string, many: string): string {
  const n = Math.abs(value) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return many;
  if (n1 > 1 && n1 < 5) return few;
  if (n1 === 1) return one;
  return many;
}

function formatDuration(value: number, unit: OfferDurationUnit): string {
  if (unit === 'week') return `${value} ${plural(value, 'неделя', 'недели', 'недель')}`;
  if (unit === 'month') return `${value} ${plural(value, 'месяц', 'месяца', 'месяцев')}`;
  return `${value} ${plural(value, 'день', 'дня', 'дней')}`;
}

function formatDealPhase(phase?: string): string {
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
      return 'Завершен';
    case 'cancel_requested':
      return 'Запрошена отмена';
    case 'cancelled':
      return 'Отменен';
    default:
      return '—';
  }
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, getUserById } = useAuth();
  const { orders, deleteOrder, markOfferAsViewed } = useOrders();
  const { getSettings } = useUserSettings();
  const [expandedOffers, setExpandedOffers] = useState<Record<string, boolean>>({});
  const [expandedDealDetails, setExpandedDealDetails] = useState<Record<string, boolean>>({});

  const handleDownloadOfferFile = (fileName: string, dataUrl?: string) => {
    if (!dataUrl) {
      toast.error('Файл недоступен для скачивания. Попросите фрилансера прикрепить его заново.');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const entries = useMemo<ProjectEntry[]>(() => {
    if (!user) return [];

    const posted: ProjectEntry[] = orders
      .filter((order) => order.createdBy.id === user.id)
      .map((order) => ({
        kind: 'posted',
        status: order.status,
        order,
      }));

    const taken: ProjectEntry[] = orders
      .filter((order) => order.createdBy.id !== user.id && order.offers.some((offer) => offer.userId === user.id))
      .map((order) => ({
        kind: 'taken',
        status: order.status,
        order,
      }));

    return [...posted, ...taken].sort(
      (a, b) => new Date(b.order.createdAt).getTime() - new Date(a.order.createdAt).getTime()
    );
  }, [orders, user]);

  const active = entries.filter((item) => item.status === 'active');
  const history = entries.filter((item) => item.status === 'closed');

  const handleDeleteOrder = (orderId: string) => {
    if (!user) return;

    const confirmed = window.confirm('Удалить размещенный заказ? Он исчезнет из Активных и из вкладки Заказы.');
    if (!confirmed) return;

    const result = deleteOrder(orderId, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    toast.success('Размещенный заказ удален.');
  };

  const toggleOffers = (orderId: string) => {
    setExpandedOffers((prev) => {
      const next = {
        ...prev,
        [orderId]: !prev[orderId],
      };
      // If we are expanding (opening) the offers list and the current user is the buyer,
      // mark all offers for this order as viewed by the buyer.
      if (!prev[orderId] && user?.id) {
        const order = orders.find((o) => o.id === orderId);
        order?.offers.forEach((offer) => {
          if (!offer.viewedByBuyer) {
            markOfferAsViewed(orderId, offer.id, user.id);
          }
        });
      }
      return next;
    });
  };


  const openChatWithFreelancer = (order: OrderItem, freelancerId: string) => {
    navigate(`/chat?orderId=${encodeURIComponent(order.id)}&with=${encodeURIComponent(freelancerId)}`);
  };

  const toggleDealDetails = (orderId: string) => {
    setExpandedDealDetails((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  if (!isLoggedIn || !user) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Войдите в аккаунт</h1>
          <p className="text-slate-600 mb-6">Чтобы увидеть проекты, активные и старые заказы, необходимо войти в систему.</p>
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
      <div className="max-w-[1200px] mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900">Проекты</h1>
          <p className="text-slate-600 mt-1">
            Здесь показываются ваши активные и старые заказы: размещенные как Покупатель и взятые как Фрилансер.
          </p>
        </div>

        <section className="mb-6">
          <h2 className="text-xl font-semibold text-slate-900 mb-3">Активные</h2>

          {active.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600 shadow-sm">
              Активных проектов пока нет.
            </div>
          ) : (
            <div className="space-y-3">
              {active.map((item) => {
                const deal = item.order.deal;
                const isDealActive = !!deal && deal.phase !== 'cancelled' && deal.phase !== 'completed';
                const bothAccepted =
                  deal?.phase === 'accepted' ||
                  (deal?.phase !== 'draft' &&
                    deal?.phase !== 'cancelled' &&
                    deal?.acceptedBy?.includes(deal.buyerId) &&
                    deal?.acceptedBy?.includes(deal.freelancerId));
                const freelancer = deal ? getUserById(deal.freelancerId) : null;
                const freelancerEmail = freelancer?.email || item.order.offers.find((offer) => offer.userId === deal?.freelancerId)?.userEmail || '';
                const freelancerSettings = deal ? getSettings(deal.freelancerId) : null;
                const freelancerName = deal ? getProfileDisplayName(freelancerEmail || 'freelancer@local', freelancerSettings) : '';
                const contract = deal?.contract;
                const dealDetailsExpanded = !!expandedDealDetails[item.order.id];

                return (
                  <article key={item.order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-slate-500">
                          {item.kind === 'posted' ? 'Размещенный заказ' : 'Заказ, где вы предложили услугу'}
                        </p>
                        <h3 className="text-lg font-semibold text-slate-900 mt-1">{item.order.title}</h3>
                        <p className="text-sm text-slate-600 mt-1">{item.order.category} {'->'} {item.order.subcategory}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900">{formatPrice(item.order.price)}</p>
                        <p className="text-xs text-slate-500">{formatDate(item.order.createdAt)}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-3">Предложений от фрилансеров: {item.order.offers.length}</p>

                    {item.kind === 'posted' && !isDealActive && (
                      <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(item.order.id)}
                            className="px-4 py-2 rounded-lg border border-rose-200 text-rose-600 text-sm bg-rose-50 hover:bg-rose-100 transition-colors"
                          >
                            Удалить заказ
                          </button>
                        </div>

                        <div>
                          <button
                            type="button"
                            onClick={() => toggleOffers(item.order.id)}
                            disabled={item.order.offers.length === 0}
                            className="px-4 py-2 rounded-lg border border-sky-200 text-sky-700 text-sm bg-sky-50 hover:bg-sky-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {expandedOffers[item.order.id]
                              ? 'Скрыть предложения'
                              : `Посмотреть предложения (${item.order.offers.length})`}
                          </button>
                        </div>
                      </div>
                    )}

                    {item.kind === 'posted' && bothAccepted && contract && (
                      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                        <p className="text-xs text-emerald-700">Покупатель нашел фрилансера</p>
                        <p className="text-sm font-semibold text-slate-900 mt-1">{freelancerName}</p>
                        <p className="text-xs text-slate-600 mt-1">Статус: {formatDealPhase(deal?.phase)}</p>
                        <p className="text-xs text-slate-600 mt-1">Сумма: {formatPrice(contract.price)}</p>
                        <p className="text-xs text-slate-600 mt-1">Срок: {formatDuration(contract.durationValue, contract.durationUnit)}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => toggleDealDetails(item.order.id)}
                            className="px-4 py-2 rounded-lg border border-sky-200 text-sky-700 text-sm bg-white hover:bg-sky-50 transition-colors"
                          >
                            Подробнее о заказе
                          </button>
                          <button
                            type="button"
                            onClick={() => openChatWithFreelancer(item.order, deal?.freelancerId || '')}
                            className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm hover:bg-sky-700 transition-colors"
                          >
                            Написать фрилансеру
                          </button>
                        </div>
                      </div>
                    )}

                    {item.kind === 'taken' && (() => {
                      const myOffer = item.order.offers.find((offer) => offer.userId === user.id);
                      if (!myOffer) return null;

                      return (
                        <p className="text-xs mt-3">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md ${
                            myOffer.viewedByBuyer
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {myOffer.viewedByBuyer ? '✓ Покупатель просмотрел предложение' : '○ Покупатель еще не просмотрел'}
                          </span>
                        </p>
                      );
                    })()}

                    {item.kind === 'taken' && isDealActive && contract && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-xs text-slate-500">Статус: {formatDealPhase(deal?.phase)}</p>
                        <p className="text-xs text-slate-600 mt-1">Сумма: {formatPrice(contract.price)}</p>
                        <p className="text-xs text-slate-600 mt-1">Срок: {formatDuration(contract.durationValue, contract.durationUnit)}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => toggleDealDetails(item.order.id)}
                            className="px-4 py-2 rounded-lg border border-sky-200 text-sky-700 text-sm bg-white hover:bg-sky-50 transition-colors"
                          >
                            Подробнее о заказе
                          </button>
                          <button
                            type="button"
                            onClick={() => openChatWithFreelancer(item.order, deal?.buyerId || '')}
                            className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm hover:bg-sky-700 transition-colors"
                          >
                            Написать покупателю
                          </button>
                        </div>
                      </div>
                    )}

                    {isDealActive && contract && dealDetailsExpanded && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-sm font-semibold text-slate-900">{contract.title}</p>
                        <p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">{contract.description}</p>
                        {contract.offerDescription && (
                          <p className="text-xs text-slate-600 mt-2 whitespace-pre-wrap">
                            Описание заявки: {contract.offerDescription}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 mt-2">Комиссия Skillwork: 10%</p>
                        <p className="text-xs text-slate-600 mt-1">
                          Фрилансер получит: {formatPrice(calculatePayout(contract.price))}
                        </p>
                      </div>
                    )}

                    {item.kind === 'posted' && !isDealActive && expandedOffers[item.order.id] && item.order.offers.length > 0 && (
                      <div className="mt-4 space-y-3">
                        {item.order.offers
                          .slice()
                          .sort((a, b) => new Date(b.offeredAt).getTime() - new Date(a.offeredAt).getTime())
                          .map((offer) => {
                            const freelancer = getUserById(offer.userId);
                            const freelancerEmail = freelancer?.email || offer.userEmail;
                            const freelancerSettings = getSettings(offer.userId);
                            const freelancerName = getProfileDisplayName(freelancerEmail, freelancerSettings);
                            const displayPrice = item.order.priceType === 'final' ? item.order.price : offer.price;

                            return (
                              <div key={offer.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <div className="flex items-start justify-between gap-3 flex-wrap">
                                  <Link to={`/profile/${offer.userId}`} className="flex items-center gap-3">
                                    <img
                                      src={getProfileAvatar(freelancerEmail, freelancerSettings)}
                                      alt={freelancerName}
                                      className="w-11 h-11 rounded-full object-cover"
                                    />
                                    <div>
                                      <p className="text-sm font-semibold text-slate-900 hover:text-sky-700">{freelancerName}</p>
                                      <p className="text-xs text-slate-500">{formatDateTime(offer.offeredAt)}</p>
                                    </div>
                                  </Link>
                                </div>

                                 <p className="text-sm text-slate-700 mt-3 whitespace-pre-wrap">{offer.description}</p>

                                <div className="mt-3 flex items-end justify-between gap-3 flex-wrap">
                                  <div className="flex-1 min-w-0">
                                    {offer.portfolio.length > 0 ? (
                                      <div className="flex flex-wrap gap-2">
                                        {offer.portfolio.map((file) =>
                                          file.dataUrl ? (
                                            <button
                                              type="button"
                                              key={file.id}
                                              onClick={() => handleDownloadOfferFile(file.name, file.dataUrl)}
                                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs hover:bg-slate-100 transition-colors"
                                            >
                                              {file.name}
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              key={file.id}
                                              onClick={() => handleDownloadOfferFile(file.name, file.dataUrl)}
                                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 text-xs"
                                            >
                                              {file.name}
                                            </button>
                                          )
                                        )}
                                      </div>
                                    ) : (
                                      <p className="text-xs text-slate-500">Портфолио не прикреплено.</p>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => openChatWithFreelancer(item.order, offer.userId)}
                                    className="self-end px-4 py-2 rounded-lg bg-sky-600 text-white text-sm hover:bg-sky-700 transition-colors"
                                  >
                                    Чат
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-xl font-semibold text-slate-900 mb-3">История</h2>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600 shadow-sm">
              История пока пустая.
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <article key={item.order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-slate-500">
                        {item.kind === 'posted' ? 'Размещенный заказ' : 'Заказ, где вы предложили услугу'}
                      </p>
                      <h3 className="text-lg font-semibold text-slate-900 mt-1">{item.order.title}</h3>
                      <p className="text-sm text-slate-600 mt-1">{item.order.category} {'->'} {item.order.subcategory}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-900">{formatPrice(item.order.price)}</p>
                      <p className="text-xs text-slate-500">{formatDate(item.order.createdAt)}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-3">Предложений от фрилансеров: {item.order.offers.length}</p>

                  {item.kind === 'posted' && (
                    <p className="text-xs text-slate-500 mt-3">
                      Этот заказ закрыт и находится в истории. Удаление недоступно.
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
