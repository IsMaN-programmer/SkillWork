import { useEffect, useMemo, useState } from 'react';
import { Filter, PlusCircle, Search, SlidersHorizontal, Paperclip, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/components/AuthProvider';
import { useStatistics } from '@/components/StatisticsProvider';
import {
  isOrderLockedForOffers,
  ORDER_CATEGORY_OPTIONS,
  ORDER_FILTER_OPTIONS,
  DURATION_OPTIONS,
  PRICE_MAX,
  PRICE_MIN,
  ATTACHMENT_MAX_SIZE_BYTES,
  ATTACHMENT_MAX_SIZE_MB,
  type OfferDurationUnit,
  type OrderItem,
  type OrderPriceType,
  useOrders,
} from '@/components/OrdersProvider';
import { getProfileAvatar, getProfileDisplayName } from '@/lib/userProfile';
import { useUserSettings } from '@/components/UserSettingsProvider';
import { checkModeration } from '@/lib/moderation';

const PAGE_SIZE = 10;
const ORDER_TITLE_MAX_LENGTH = 50;
const ORDER_DESCRIPTION_MAX_LENGTH = 1500;

function formatPrice(price: number): string {
  return `${price.toLocaleString('ru-RU')} сум`;
}

function validatePrice(price: string): { ok: boolean; error?: string } {
  const num = Number(price.replace(/\D/g, ''));
  if (!Number.isFinite(num) || num === 0) return { ok: false, error: 'Введите цену' };
  if (num < PRICE_MIN) return { ok: false, error: `Минимальная цена: ${PRICE_MIN.toLocaleString('ru-RU')} сум` };
  if (num > PRICE_MAX) return { ok: false, error: `Максимальная цена: ${PRICE_MAX.toLocaleString('ru-RU')} сум` };
  return { ok: true };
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
  if (!Number.isFinite(value) || value <= 0) return 'Не указан';

  if (unit === 'week') {
    return `${value} ${plural(value, 'неделя', 'недели', 'недель')}`;
  }

  if (unit === 'month') {
    return `${value} ${plural(value, 'месяц', 'месяца', 'месяцев')}`;
  }

  return `${value} ${plural(value, 'день', 'дня', 'дней')}`;
}

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export default function OrdersPage() {
  const { user, isLoggedIn, role, setRole, requireAuth, getUserById, recordWarning } = useAuth();
  const { orders, createOrder, submitOffer, incrementViews } = useOrders();
  const { incrementOrders, incrementOffers } = useStatistics();
  const { getSettings } = useUserSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filterOpen, setFilterOpen] = useState(false);
  const [pendingFilters, setPendingFilters] = useState<string[]>(['All']);
  const [appliedFilters, setAppliedFilters] = useState<string[]>(['All']);
  const [searchValue, setSearchValue] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [orderSubmitting, setOrderSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [priceType, setPriceType] = useState<OrderPriceType>('negotiable');
  const [category, setCategory] = useState(ORDER_CATEGORY_OPTIONS[0]?.category ?? 'Дизайн');
  const [subcategory, setSubcategory] = useState(ORDER_CATEGORY_OPTIONS[0]?.subcategories[0] ?? 'Создание логотипа');
  const [files, setFiles] = useState<File[]>([]);

  const [proposalOrderId, setProposalOrderId] = useState<string | null>(null);
  const [proposalDescription, setProposalDescription] = useState('');
  const [proposalPrice, setProposalPrice] = useState('');
  const [proposalDurationValue, setProposalDurationValue] = useState('1');
  const [proposalDurationUnit, setProposalDurationUnit] = useState<OfferDurationUnit>('day');
  const [proposalPortfolioFiles, setProposalPortfolioFiles] = useState<File[]>([]);
  const [proposalSubmitting, setProposalSubmitting] = useState(false);

  const action = searchParams.get('action');

  const selectFilesWithinLimit = (fileList: FileList | null, input?: HTMLInputElement): File[] => {
    const selectedFiles = Array.from(fileList ?? []);
    if (selectedFiles.length === 0) return [];

    const oversizedFiles = selectedFiles.filter((file) => file.size > ATTACHMENT_MAX_SIZE_BYTES);
    if (oversizedFiles.length > 0 && input) {
      input.value = '';
    }
    if (oversizedFiles.length === 1) {
      toast.error(`Файл «${oversizedFiles[0].name}» выше ${ATTACHMENT_MAX_SIZE_MB} МБ.`);
    } else if (oversizedFiles.length > 1) {
      toast.error(`Некоторые файлы выше ${ATTACHMENT_MAX_SIZE_MB} МБ и не были добавлены.`);
    }

    return selectedFiles.filter((file) => file.size <= ATTACHMENT_MAX_SIZE_BYTES);
  };

  const proposalOrder = useMemo(
    () => orders.find((item) => item.id === proposalOrderId) ?? null,
    [orders, proposalOrderId]
  );

  const isBanned = user?.bannedUntil && new Date(user.bannedUntil) > new Date();

  if (isBanned) {
    const timeLeft = user.bannedUntil ? Math.ceil((new Date(user.bannedUntil).getTime() - new Date().getTime()) / 60000) : 0;
    
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-red-200 p-8 text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <X className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Аккаунт заблокирован</h1>
          <p className="text-gray-600 mb-6">
            Вы были временно заблокированы за нарушение правил модерации (недопустимый контент). 
            Блокировка действует на разделы «Чат» и «Заказы».
          </p>
          <div className="bg-red-50 rounded-xl p-4 mb-8">
            <p className="text-sm text-red-700 font-medium">
              До разблокировки осталось: <span className="font-bold">{timeLeft} {plural(timeLeft, 'минута', 'минуты', 'минут')}</span>
            </p>
          </div>
          <Link 
            to="/"
            className="inline-flex items-center justify-center px-6 py-3 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-colors w-full"
          >
            Вернуться на главную
          </Link>
        </div>
      </div>
    );
  }

  const subcategoryOptions = useMemo(() => {
    const found = ORDER_CATEGORY_OPTIONS.find((item) => item.category === category);
    return found?.subcategories ?? ['Общее'];
  }, [category]);

  useEffect(() => {
    if (!subcategoryOptions.includes(subcategory)) {
      setSubcategory(subcategoryOptions[0]);
    }
  }, [subcategoryOptions, subcategory]);

  useEffect(() => {
    if (action !== 'create') return;
    if (!requireAuth('размещения заказа')) return;
    if (role !== 'buyer') {
      toast.error('Для размещения заказа переключите роль на «Покупатель».');
      return;
    }
    setShowCreateForm(true);
  }, [action, requireAuth, role]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchValue, appliedFilters.join('|')]);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();

    return orders.filter((order) => {
      if (order.status !== 'active') return false;
      const byFilter = appliedFilters.includes('All') || appliedFilters.includes(order.category);
      const bySearch = !normalizedSearch || order.title.toLowerCase().includes(normalizedSearch);
      return byFilter && bySearch;
    });
  }, [orders, appliedFilters, searchValue]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, currentPage]);

  useEffect(() => {
    const idsToIncrement = paginatedOrders.map((order) => order.id);
    if (!idsToIncrement.length) return;
    incrementViews(idsToIncrement, user?.id ?? null);
  }, [paginatedOrders, incrementViews, user?.id]);

  const clearActionQuery = () => {
    if (!searchParams.has('action')) return;
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    setSearchParams(next, { replace: true });
  };

  const toggleFilter = () => {
    if (!requireAuth('фильтрации заказов')) return;
    if (role !== 'freelancer') {
      toast.error('Фильтр по категориям доступен только в роли «Фрилансер».');
      return;
    }
    setFilterOpen((prev) => !prev);
  };

  const togglePendingFilter = (value: string) => {
    if (value === 'All') {
      setPendingFilters(['All']);
      return;
    }

    setPendingFilters((prev) => {
      const withoutAll = prev.filter((item) => item !== 'All');
      if (withoutAll.includes(value)) {
        const next = withoutAll.filter((item) => item !== value);
        return next.length ? next : ['All'];
      }
      return [...withoutAll, value];
    });
  };

  const applyFilters = () => {
    if (role !== 'freelancer') {
      toast.error('Выберите роль «Фрилансер», чтобы применять фильтры.');
      return;
    }

    setAppliedFilters(pendingFilters.length ? pendingFilters : ['All']);
    setFilterOpen(false);
  };

  const openCreateForm = () => {
    if (!requireAuth('размещения заказа')) return;
    if (role !== 'buyer') {
      toast.error('Чтобы разместить заказ, переключите роль на «Покупатель».');
      return;
    }

    setShowCreateForm((prev) => !prev);
    clearActionQuery();
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPrice('');
    setPriceType('negotiable');
    setCategory(ORDER_CATEGORY_OPTIONS[0]?.category ?? 'Дизайн');
    setSubcategory(ORDER_CATEGORY_OPTIONS[0]?.subcategories[0] ?? 'Создание логотипа');
    setFiles([]);
  };

  const resetProposalForm = () => {
    setProposalDescription('');
    setProposalPrice('');
    setProposalDurationValue('1');
    setProposalDurationUnit('day');
    setProposalPortfolioFiles([]);
  };

  const closeProposalModal = () => {
    setProposalOrderId(null);
    resetProposalForm();
  };

  const openProposalModal = (order: OrderItem) => {
    if (!requireAuth('предложения услуги')) return;
    if (!user) return;

    if (isOrderLockedForOffers(order)) {
      toast.error('Покупатель уже выбрал исполнителя для этого заказа.');
      return;
    }

    if (role !== 'freelancer') {
      toast.error('Чтобы предложить услугу, переключите роль на «Фрилансер».');
      return;
    }

    if (order.createdBy.id === user.id) {
      toast.error('Нельзя откликнуться на собственный заказ.');
      return;
    }

    setProposalOrderId(order.id);
    setProposalPrice(order.priceType === 'final' ? String(order.price) : '');
    setProposalDurationValue('1');
    setProposalDurationUnit('day');
    setProposalDescription('');
    setProposalPortfolioFiles([]);
  };

  const submitOrder = async () => {
    if (!requireAuth('размещения заказа')) return;
    if (!user) return;
    if (role !== 'buyer') {
      toast.error('Размещать заказ может только роль «Покупатель».');
      return;
    }

    if (!title.trim()) {
      toast.error('Введите название заказа.');
      return;
    }

    if (!description.trim()) {
      toast.error('Введите описание заказа.');
      return;
    }

    const priceValidation = validatePrice(price);
    if (!priceValidation.ok) {
      toast.error(priceValidation.error);
      return;
    }

    const numericPrice = Number(price.replace(/\D/g, ''));
    setOrderSubmitting(true);

    try {
      const isTitleClean = checkModeration(title);
      const isDescClean = checkModeration(description);

      if (!isTitleClean || !isDescClean) {
        const { warnings, bannedUntil } = recordWarning(user.id);
        const isBannedNow = bannedUntil && new Date(bannedUntil) > new Date();
        
        if (isBannedNow) {
          toast.error('Аккаунт заблокирован на 1 час за многократные нарушения.');
        } else {
          toast.error(`Ваш заказ содержит недопустимый контент. Предупреждение ${warnings}/3.`);
        }
        
        setOrderSubmitting(false);
        return;
      }

      const attachments = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          size: file.size,
          dataUrl: await readFileAsDataUrl(file),
        }))
      );

      const result = createOrder(
        {
          title,
          description,
          category,
          subcategory,
          price: numericPrice,
          priceType,
          attachments,
        },
        user
      );

      if (result.ok === false) {
        toast.error(result.error);
        setOrderSubmitting(false);
        return;
      }

      toast.success('Заказ успешно размещен.');
      incrementOrders(user.id);
      resetForm();
      setShowCreateForm(false);
      setCurrentPage(1);
      clearActionQuery();
    } catch (error) {
      console.error(error);
      toast.error('Произошла ошибка при публикации заказа.');
    } finally {
      setOrderSubmitting(false);
    }
  };

  const submitProposal = async () => {
    if (!requireAuth('предложения услуги')) return;
    if (!user) return;
    if (!proposalOrder) return;

    if (role !== 'freelancer') {
      toast.error('Чтобы предложить услугу, переключите роль на «Фрилансер».');
      return;
    }

    if (proposalOrder.priceType === 'negotiable') {
      const priceValidation = validatePrice(proposalPrice);
      if (!priceValidation.ok) {
        toast.error(priceValidation.error);
        return;
      }
    }

    const durationValue = Math.floor(Number(proposalDurationValue));
    const negotiablePrice = proposalOrder.priceType === 'negotiable' ? Number(proposalPrice.replace(/\D/g, '')) : null;
    const portfolio = await Promise.all(
      proposalPortfolioFiles.map(async (file) => ({
        name: file.name,
        size: file.size,
        dataUrl: await readFileAsDataUrl(file),
      }))
    );

    setProposalSubmitting(true);
    const result = submitOffer(proposalOrder.id, user, {
      description: proposalDescription,
      price: negotiablePrice,
      durationValue,
      durationUnit: proposalDurationUnit,
      portfolio,
    });
    setProposalSubmitting(false);

    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    toast.success('Предложение отправлено покупателю.');
    incrementOffers(user.id);
    closeProposalModal();
  };

  return (
    <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
      <div className="max-w-[1440px] mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900">Заказы</h1>
          <p className="text-slate-600 mt-1">Новые заказы показываются сверху. Поиск работает по названию заказа.</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5 shadow-sm mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr_auto] gap-3 items-center">
            <div className="relative flex justify-center lg:justify-start">
              <button
                type="button"
                onClick={toggleFilter}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 bg-white hover:border-sky-300 hover:text-sky-700 transition-colors"
              >
                <Filter className="w-4 h-4" />
                Фильтр
              </button>

              {filterOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl p-4 z-20">
                  <p className="text-sm font-semibold text-slate-800 mb-3">Категории</p>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {ORDER_FILTER_OPTIONS.map((option) => (
                      <label key={option} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pendingFilters.includes(option)}
                          onChange={() => togglePendingFilter(option)}
                          className="w-4 h-4"
                        />
                        {option}
                      </label>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={applyFilters}
                    className="mt-4 w-full py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
                  >
                    Применить
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-center lg:translate-x-4">
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                Разместить заказ
              </button>
            </div>

            <div className="w-full lg:w-80 lg:justify-self-end">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="Поиск по названию заказа"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-slate-700 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-3 text-xs text-slate-500 text-center lg:text-left">
            Текущая роль: {role === 'buyer' ? 'Покупатель' : 'Фрилансер'}.
            {role === 'buyer' ? ' Для поиска и фильтрации заказов переключитесь на Фрилансер.' : ' Для размещения заказа переключитесь на Покупатель.'}
            <button
              type="button"
              onClick={() => setRole(role === 'buyer' ? 'freelancer' : 'buyer')}
              className="mt-1 lg:mt-0 lg:ml-2 inline-block text-sky-700 hover:text-sky-800 underline underline-offset-2"
            >
              Переключить роль
            </button>
          </div>
        </div>

        {showCreateForm && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm mb-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Новый заказ</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm text-slate-700 mb-1.5">Название заказа</label>
                <input
                  value={title}
                  maxLength={ORDER_TITLE_MAX_LENGTH}
                  onChange={(e) => setTitle(e.target.value.slice(0, ORDER_TITLE_MAX_LENGTH))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                  placeholder="Например: Разработка лендинга"
                />
                <p className="text-xs text-slate-500 mt-1">{title.length} / {ORDER_TITLE_MAX_LENGTH}</p>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm text-slate-700 mb-1.5">Описание заказа</label>
                <textarea
                  value={description}
                  maxLength={ORDER_DESCRIPTION_MAX_LENGTH}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full min-h-[140px] px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none resize-y"
                  placeholder="Подробно опишите задачу"
                />
                <p className="text-xs text-slate-500 mt-1">{description.length} / {ORDER_DESCRIPTION_MAX_LENGTH}</p>
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1.5">Цена (сум)</label>
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                  placeholder={`${PRICE_MIN} - ${PRICE_MAX}`}
                />
                {price && <p className="text-xs text-slate-500 mt-1">{formatPrice(Number(price.replace(/\D/g, '')))}</p>}
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1.5">Категория</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                >
                  {ORDER_CATEGORY_OPTIONS.map((option) => (
                    <option key={option.category} value={option.category}>
                      {option.category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1.5">Подкатегория</label>
                <select
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                >
                  {subcategoryOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1.5">Прикрепить файл</label>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setFiles(selectFilesWithinLimit(e.target.files, e.currentTarget))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 file:cursor-pointer file:underline file:underline-offset-2 file:decoration-slate-500"
                />
                <p className="text-xs text-slate-500 mt-1">Максимальный размер файла: {ATTACHMENT_MAX_SIZE_MB} МБ.</p>
              </div>
            </div>

            {!!files.length && (
              <div className="mt-3 flex flex-wrap gap-2">
                {files.map((file) => (
                  <span
                    key={`${file.name}-${file.size}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs"
                  >
                    <Paperclip className="w-3 h-3" />
                    {file.name}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="radio"
                  name="priceType"
                  checked={priceType === 'negotiable'}
                  onChange={() => setPriceType('negotiable')}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-medium text-slate-800">Договорная</p>
                  <p className="text-xs text-slate-500">
                    Позволяет фрилансерам предлагать цену выше, чем указана.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="radio"
                  name="priceType"
                  checked={priceType === 'final'}
                  onChange={() => setPriceType('final')}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-medium text-slate-800">Окончательная</p>
                  <p className="text-xs text-slate-500">
                    Цена не должна быть выше установленной вами суммы.
                  </p>
                </div>
              </label>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={submitOrder}
                disabled={orderSubmitting}
                className="px-5 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {orderSubmitting ? 'Публикация...' : 'Разместить заказ'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  clearActionQuery();
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
              >
                Отмена
              </button>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {paginatedOrders.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <SlidersHorizontal className="w-6 h-6 mx-auto text-slate-400 mb-2" />
              <p className="text-slate-700 font-medium">Заказы не найдены</p>
              <p className="text-slate-500 text-sm mt-1">Измените фильтр, поисковый запрос или разместите новый заказ.</p>
            </div>
          )}

          {paginatedOrders.map((order) => {
            const buyer = getUserById(order.createdBy.id);
            const buyerSettings = getSettings(order.createdBy.id);
            const buyerEmail = buyer?.email || order.createdBy.email;
            const buyerName = getProfileDisplayName(buyerEmail, buyerSettings);
            const isLocked = isOrderLockedForOffers(order);
            return (
              <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/profile/${order.createdBy.id}`} className="flex items-center gap-3">
                    <img
                      src={getProfileAvatar(buyerEmail, buyerSettings)}
                      alt={buyerName}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-800 hover:text-sky-700">{buyerName}</p>
                      <p className="text-xs text-slate-500">Покупатель</p>
                    </div>
                  </Link>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{formatPrice(order.price)}</p>
                    <p className="text-xs text-slate-500">
                      {order.priceType === 'negotiable' ? 'Договорная' : 'Окончательная'}
                    </p>
                  </div>
                </div>

                <h3 className="mt-4 text-lg font-semibold text-slate-900">{order.title}</h3>
                <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap">{order.description}</p>

                <div className="mt-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0 sm:flex-1">
                      {isLocked && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs border border-emerald-200 mb-2">
                          Покупатель нашел фрилансера
                        </div>
                      )}
                      {!!order.attachments.length && (
                        <div className="flex flex-wrap gap-2">
                          {order.attachments.map((file) =>
                            file.dataUrl ? (
                              <a
                                key={file.id}
                                href={file.dataUrl}
                                download={file.name}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs hover:bg-slate-200 transition-colors"
                                title={`Открыть ${file.name}`}
                              >
                                <Paperclip className="w-3 h-3" />
                                {file.name}
                              </a>
                            ) : (
                              <span
                                key={file.id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 text-xs cursor-not-allowed"
                                title="Для этого файла нет сохраненного содержимого"
                              >
                                <Paperclip className="w-3 h-3" />
                                {file.name}
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openProposalModal(order)}
                      disabled={isLocked}
                      className="self-center sm:self-auto sm:ml-3 shrink-0 whitespace-nowrap px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isLocked ? 'Заказ занят' : 'Предложить услугу'}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-col items-center gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-500 text-center sm:text-left">{order.category} {'->'} {order.subcategory}</p>
                    <p className="text-xs text-slate-500 text-center sm:text-right">
                      Просмотров: {order.views} • Предложений: {order.offers.length}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2 flex-wrap">
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`min-w-9 h-9 px-3 rounded-lg border text-sm transition-colors ${
                  page === currentPage
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700'
                }`}
              >
                {page}
              </button>
            ))}
          </div>
        )}

        {proposalOrder && (
          <div className="fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
            <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-200">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Предложить услугу</h2>
                  <p className="text-sm text-slate-600 mt-1">Заполните форму для заказа «{proposalOrder.title}».</p>
                </div>
                <button
                  type="button"
                  onClick={closeProposalModal}
                  className="w-9 h-9 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
                  aria-label="Закрыть"
                >
                  <X className="w-4 h-4 mx-auto" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">{proposalOrder.title}</p>
                  <p className="text-xs text-slate-500 mt-1">{proposalOrder.category} {'->'} {proposalOrder.subcategory}</p>
                  <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap">{proposalOrder.description}</p>
                </div>

                <div>
                  <label className="block text-sm text-slate-700 mb-1.5">Описание</label>
                  <textarea
                    value={proposalDescription}
                    maxLength={2000}
                    onChange={(event) => setProposalDescription(event.target.value)}
                    className="w-full min-h-[180px] px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none resize-y"
                    placeholder="Опишите ваш опыт, почему заказчику стоит выбрать именно вас"
                  />
                  <p className="text-xs text-slate-500 mt-1">{proposalDescription.length} / 2000</p>
                </div>

                <div>
                  <label className="block text-sm text-slate-700 mb-1.5">Цена (сум)</label>
                  {proposalOrder.priceType === 'final' ? (
                    <>
                      <input
                        value={formatPrice(proposalOrder.price)}
                        disabled
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-100 text-slate-600 outline-none"
                      />
                      <p className="text-xs text-slate-500 mt-1">Покупатель указал окончательную цену. Изменение недоступно.</p>
                    </>
                  ) : (
                    <>
                      <input
                        value={proposalPrice}
                        onChange={(event) => setProposalPrice(event.target.value.replace(/[^0-9]/g, ''))}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                        placeholder={`${PRICE_MIN} - ${PRICE_MAX}`}
                      />
                      {proposalPrice && <p className="text-xs text-slate-500 mt-1">{formatPrice(Number(proposalPrice.replace(/\D/g, '')))}</p>}
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                  <div>
                    <label className="block text-sm text-slate-700 mb-1.5">Срок</label>
                    <select
                      value={proposalDurationValue}
                      onChange={(event) => setProposalDurationValue(event.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                    >
                      {DURATION_OPTIONS[proposalDurationUnit]?.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-700 mb-1.5">Единица времени</label>
                    <select
                      value={proposalDurationUnit}
                      onChange={(event) => {
                        const unit = event.target.value as OfferDurationUnit;
                        setProposalDurationUnit(unit);
                        setProposalDurationValue(String(DURATION_OPTIONS[unit][0]));
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                    >
                      <option value="day">Дни</option>
                      <option value="week">Недели</option>
                      <option value="month">Месяцы</option>
                    </select>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Выбранный срок: {formatDuration(Number(proposalDurationValue || 0), proposalDurationUnit)}
                </p>

                <div>
                  <label className="block text-sm text-slate-700 mb-1.5">Портфолио и проекты</label>
                  <input
                    type="file"
                    multiple
                    onChange={(event) => setProposalPortfolioFiles(selectFilesWithinLimit(event.target.files, event.currentTarget))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 file:cursor-pointer file:underline file:underline-offset-2 file:decoration-slate-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">Максимальный размер файла: {ATTACHMENT_MAX_SIZE_MB} МБ.</p>

                  {!!proposalPortfolioFiles.length && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {proposalPortfolioFiles.map((file) => (
                        <span
                          key={`${file.name}-${file.size}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs"
                        >
                          <Paperclip className="w-3 h-3" />
                          {file.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-5 border-t border-slate-200 flex flex-wrap gap-3 justify-end">
                <button
                  type="button"
                  onClick={closeProposalModal}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={submitProposal}
                  disabled={proposalSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {proposalSubmitting ? 'Отправка...' : 'Предложить услугу'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
