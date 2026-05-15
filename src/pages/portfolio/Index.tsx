import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { usePortfolio, type PortfolioItem, type PortfolioMedia } from '@/components/PortfolioProvider';
import { useStatistics } from '@/components/StatisticsProvider';
import { ATTACHMENT_MAX_SIZE_BYTES, ATTACHMENT_MAX_SIZE_MB, ORDER_CATEGORY_OPTIONS, useOrders } from '@/components/OrdersProvider';
import { toast } from 'sonner';
import { Trash2, Edit, Plus, X, Upload, Image as ImageIcon, ChevronLeft, ChevronRight, TrendingUp, Eye, Briefcase } from 'lucide-react';

type TabType = 'works' | 'stats';

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export default function PortfolioPage() {
  const { user, isLoggedIn } = useAuth();
  const { portfolioItems, deletePortfolioItem, createPortfolioItem, updatePortfolioItem } = usePortfolio();
  const { orders } = useOrders();
  const { getStatistics, syncUserActivity } = useStatistics();
  const [activeTab, setActiveTab] = useState<TabType>('works');
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [existingMedia, setExistingMedia] = useState<PortfolioMedia[]>([]);
  const [coverPreview, setCoverPreview] = useState<string | undefined>(undefined);
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);
  const [viewingItem, setViewingItem] = useState<PortfolioItem | null>(null);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);

  const userPortfolio = portfolioItems.filter((item) => item.userId === user?.id);
  const stats = getStatistics(user?.id || '');
  const persistedOrdersCreated = stats.ordersCreated;
  const persistedOffersSubmitted = stats.offersSubmitted;
  const actualOrdersCreated = useMemo(
    () => (user ? orders.filter((order) => order.createdBy.id === user.id).length : 0),
    [orders, user]
  );
  const actualOffersSubmitted = useMemo(
    () => (user ? orders.filter((order) => order.offers.some((offer) => offer.userId === user.id)).length : 0),
    [orders, user]
  );
  const visibleOrdersCreated = Math.max(persistedOrdersCreated, actualOrdersCreated);
  const visibleOffersSubmitted = Math.max(persistedOffersSubmitted, actualOffersSubmitted);
  const activityRows = useMemo(
    () => Object.entries(stats.activityByDate).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7),
    [stats.activityByDate]
  );
  const maxActivityCount = Math.max(1, ...activityRows.map(([, count]) => count));
  const availableSubcategories = ORDER_CATEGORY_OPTIONS.find((c) => c.category === category)?.subcategories || [];

  useEffect(() => {
    if (!user) return;
    syncUserActivity(user.id, actualOrdersCreated, actualOffersSubmitted);
  }, [user, actualOrdersCreated, actualOffersSubmitted, syncUserActivity]);

  const handleDelete = () => {
    if (!user) return;
    if (!deleteItemId) return;

    const result = deletePortfolioItem(deleteItemId, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    setDeleteItemId(null);
    toast.success('Работа удалена из портфолио.');
  };

  const handleSubmit = async () => {
    if (!user) return;

    // Validate
    if (!title.trim()) {
      toast.error('Введите название работы.');
      return;
    }
    if (title.length > 40) {
      toast.error('Название не должно превышать 40 символов.');
      return;
    }
    if (!category) {
      toast.error('Выберите категорию.');
      return;
    }
    if (!subcategory) {
      toast.error('Выберите подкатегорию.');
      return;
    }
    const totalMediaCount = existingMedia.length + mediaFiles.length;
    if (totalMediaCount === 0) {
      toast.error('Загрузите хотя бы одно изображение или видео.');
      return;
    }

    // Check file sizes
    for (const file of mediaFiles) {
      if (file.size > ATTACHMENT_MAX_SIZE_BYTES) {
        toast.error(`Файл «${file.name}» выше ${ATTACHMENT_MAX_SIZE_MB} МБ.`);
        return;
      }
    }
    if (coverFile && coverFile.size > ATTACHMENT_MAX_SIZE_BYTES) {
      toast.error(`Файл «${coverFile.name}» выше ${ATTACHMENT_MAX_SIZE_MB} МБ.`);
      return;
    }

    // Convert files to data URLs
    const mediaWithData = await Promise.all(
      mediaFiles.map(async (file) => ({
        name: file.name,
        size: file.size,
        type: file.type.startsWith('video/') ? 'video' as const : 'image' as const,
        dataUrl: await readFileAsDataUrl(file),
      }))
    );

    const coverImageUrl = coverFile ? await readFileAsDataUrl(coverFile) : coverPreview;
    const combinedMedia: Array<Pick<PortfolioMedia, 'name' | 'size' | 'type' | 'dataUrl'>> = [
      ...existingMedia.map((media) => ({
        name: media.name,
        size: media.size,
        type: media.type,
        dataUrl: media.dataUrl,
      })),
      ...mediaWithData,
    ];

    const result = editingItem
      ? updatePortfolioItem(editingItem.id, user.id, {
          title: title.trim(),
          category,
          subcategory,
          coverImage: coverRemoved ? undefined : coverImageUrl,
          media: combinedMedia,
        })
      : createPortfolioItem(user.id, {
          title: title.trim(),
          category,
          subcategory,
          coverImage: coverImageUrl,
          media: combinedMedia,
        });

    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    toast.success(editingItem ? 'Работа обновлена.' : 'Работа добавлена в портфолио!');
    
    // Reset form
    setTitle('');
    setCategory('');
    setSubcategory('');
    setMediaFiles([]);
    setCoverFile(null);
    setExistingMedia([]);
    setCoverPreview(undefined);
    setCoverRemoved(false);
    setEditingItem(null);
    setShowUploadModal(false);
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const oversizedFiles = files.filter((file) => file.size > ATTACHMENT_MAX_SIZE_BYTES);
    if (oversizedFiles.length > 0) {
      e.currentTarget.value = '';
    }
    if (oversizedFiles.length === 1) {
      toast.error(`Файл «${oversizedFiles[0].name}» выше ${ATTACHMENT_MAX_SIZE_MB} МБ.`);
    } else if (oversizedFiles.length > 1) {
      toast.error(`Некоторые файлы выше ${ATTACHMENT_MAX_SIZE_MB} МБ и не были добавлены.`);
    }
    const validFiles = files.filter((file) => file.size <= ATTACHMENT_MAX_SIZE_BYTES);
    setMediaFiles((prev) => [...prev, ...validFiles]);
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setCoverFile(null);
      return;
    }
    if (file.size > ATTACHMENT_MAX_SIZE_BYTES) {
      toast.error(`Файл «${file.name}» выше ${ATTACHMENT_MAX_SIZE_MB} МБ.`);
      e.currentTarget.value = '';
      return;
    }
    setCoverFile(file);
  };

  const removeMediaFile = (index: number) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingMedia = (id: string) => {
    setExistingMedia((prev) => prev.filter((media) => media.id !== id));
  };

  const openEditModal = (item: PortfolioItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setSubcategory(item.subcategory);
    setExistingMedia(item.media);
    setCoverPreview(item.coverImage);
    setCoverRemoved(false);
    setMediaFiles([]);
    setCoverFile(null);
    setShowUploadModal(true);
  };

  const openViewer = (item: PortfolioItem) => {
    setViewingItem(item);
    setCurrentSlide(0);
  };

  const closeViewer = () => {
    setViewingItem(null);
    setCurrentSlide(0);
  };

  const nextSlide = () => {
    if (viewingItem) {
      setCurrentSlide((prev) => (prev + 1) % viewingItem.media.length);
    }
  };

  const prevSlide = () => {
    if (viewingItem) {
      setCurrentSlide((prev) => (prev - 1 + viewingItem.media.length) % viewingItem.media.length);
    }
  };

  if (!isLoggedIn || !user) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Войдите в аккаунт</h1>
          <p className="text-slate-600 mb-6">Чтобы увидеть портфолио, необходимо войти в систему.</p>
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
          <h1 className="text-3xl font-bold text-slate-900">Портфолио</h1>
          <p className="text-slate-600 mt-1">Управляйте своими работами и просматривайте статистику.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('works')}
            className={`px-6 py-3 text-sm font-medium transition-colors relative ${
              activeTab === 'works'
                ? 'text-sky-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Мои работы
            {activeTab === 'works' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-sky-600" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`px-6 py-3 text-sm font-medium transition-colors relative ${
              activeTab === 'stats'
                ? 'text-sky-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Статистика
            {activeTab === 'stats' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-sky-600" />
            )}
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'works' && (
          <div>
            {userPortfolio.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <p className="text-slate-600 mb-4">У вас пока нет работ в портфолио.</p>
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Загрузить работу
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {userPortfolio.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => openViewer(item)}
                    >
                      {/* Cover Image */}
                      <div className="aspect-video bg-slate-100 relative">
                        {item.coverImage ? (
                          <img
                            src={item.coverImage}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            Нет обложки
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-4">
                        <h3 className="text-base font-semibold text-slate-900 mb-1 truncate">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 mb-3">
                          {item.category} → {item.subcategory}
                        </p>

                        {/* Actions */}
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(item);
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-50 transition-colors"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            Изменить
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteItemId(item.id);
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-rose-600 text-sm bg-rose-50 hover:bg-rose-100 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Удалить
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => setShowUploadModal(true)}
                  className="w-full py-3 rounded-xl border-2 border-dashed border-slate-300 text-slate-600 hover:border-sky-400 hover:text-sky-700 hover:bg-sky-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Загрузить работу
                </button>
              </>
            )}
          </div>
        )}

        {deleteItemId && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
              <h2 className="text-xl font-semibold text-slate-900 mb-2">Удалить работу?</h2>
              <p className="text-slate-600 mb-6">
                Вы точно хотите удалить эту работу из портфолио? Действие нельзя отменить.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteItemId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors"
                >
                  Удалить
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Статистика</h2>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-600 mb-1">Предложений услуг</p>
                <p className="text-3xl font-bold text-slate-900">{visibleOffersSubmitted}</p>
                <p className="text-xs text-slate-500 mt-2">Как фрилансер</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-600 mb-1">Размещено заказов</p>
                <p className="text-3xl font-bold text-slate-900">{visibleOrdersCreated}</p>
                <p className="text-xs text-slate-500 mt-2">Как покупатель</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-600 mb-1">Просмотров профиля</p>
                <p className="text-3xl font-bold text-slate-900">{stats.profileViews}</p>
                <p className="text-xs text-slate-500 mt-2">За все время</p>
              </div>
            </div>

            {/* Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-4">Активность</h3>
              {activityRows.length > 0 ? (
                <div className="space-y-2">
                  {activityRows
                    .map(([date, count]) => {
                      const percentage = (count / maxActivityCount) * 100;
                      return (
                        <div key={date} className="flex items-center gap-3">
                          <span className="text-xs text-slate-500 w-24">{date}</span>
                          <div className="flex-1 h-8 bg-slate-100 rounded-lg overflow-hidden">
                            <div
                              className="h-full bg-sky-500"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm font-semibold text-slate-900 w-12 text-right">{count}</span>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <p className="text-slate-500 text-center py-8">Накопите данные, чтобы увидеть статистику</p>
              )}
            </div>
          </div>
        )}

        {/* Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black/50 flex items-start sm:items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 my-4 sm:my-8 max-h-[calc(100vh-2rem)] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-slate-900">
                  {editingItem ? 'Изменить работу' : 'Загрузить работу'}
                </h2>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5 text-slate-600" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Название работы
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value.slice(0, 40))}
                    placeholder="Например: Дизайн мобильного приложения"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                  />
                  <p className="text-xs text-slate-500 mt-1">{title.length} / 40</p>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Категория
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setSubcategory('');
                    }}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                  >
                    <option value="">Выберите категорию</option>
                    {ORDER_CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat.category} value={cat.category}>
                        {cat.category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Subcategory */}
                {category && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Подкатегория
                    </label>
                    <select
                      value={subcategory}
                      onChange={(e) => setSubcategory(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                    >
                      <option value="">Выберите подкатегорию</option>
                      {availableSubcategories.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Existing Media */}
                {existingMedia.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-2">Текущие материалы</p>
                    <div className="space-y-2">
                      {existingMedia.map((media) => (
                        <div
                          key={media.id}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200"
                        >
                          <span className="text-sm text-slate-700 truncate">{media.name}</span>
                          <button
                            onClick={() => removeExistingMedia(media.id)}
                            className="ml-2 w-6 h-6 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center transition-colors"
                          >
                            <X className="w-4 h-4 text-slate-600" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Media Files */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Загрузить изображение или видео
                    <span className="text-slate-400 ml-2">(макс. 50 МБ)</span>
                  </label>
                  <label className="w-full flex flex-col items-center justify-center px-4 py-8 rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-400 cursor-pointer transition-colors">
                    <Upload className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="text-sm text-slate-600">Нажмите для выбора файлов</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      onChange={handleMediaChange}
                      className="hidden"
                    />
                  </label>

                  {mediaFiles.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {mediaFiles.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200"
                        >
                          <span className="text-sm text-slate-700 truncate">{file.name}</span>
                          <button
                            onClick={() => removeMediaFile(index)}
                            className="ml-2 w-6 h-6 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center transition-colors"
                          >
                            <X className="w-4 h-4 text-slate-600" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Cover Image */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Обложка работы
                    <span className="text-slate-400 ml-2">(опционально)</span>
                  </label>
                  <label className="w-full flex flex-col items-center justify-center px-4 py-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-400 cursor-pointer transition-colors">
                    <ImageIcon className="w-6 h-6 text-slate-400 mb-2" />
                    <span className="text-sm text-slate-600">
                      {coverFile ? coverFile.name : 'Выбрать обложку'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverChange}
                      className="hidden"
                    />
                  </label>
                  {coverPreview && !coverRemoved && !coverFile && (
                    <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <span className="text-sm text-slate-700">Текущая обложка установлена</span>
                      <button
                        onClick={() => setCoverRemoved(true)}
                        className="text-xs text-rose-600 hover:text-rose-700"
                      >
                        Удалить обложку
                      </button>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <button
                    onClick={handleSubmit}
                    className="w-full sm:flex-1 px-4 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors font-medium"
                  >
                    Сохранить
                  </button>
                  <button
                    onClick={() => setShowUploadModal(false)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Portfolio Viewer Modal */}
        {viewingItem && (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
            <button
              onClick={closeViewer}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <X className="w-6 h-6 text-white" />
            </button>

            <div className="max-w-5xl w-full">
              {/* Title and Info */}
              <div className="text-center mb-4">
                <h2 className="text-2xl font-bold text-white mb-2">{viewingItem.title}</h2>
                <p className="text-slate-300">
                  {viewingItem.category} → {viewingItem.subcategory}
                </p>
              </div>

              {/* Slider */}
              <div className="relative">
                {/* Media Display */}
                <div className="bg-black rounded-2xl overflow-hidden">
                  {viewingItem.media[currentSlide]?.dataUrl ? (
                    viewingItem.media[currentSlide].type === 'video' ? (
                      <video
                        src={viewingItem.media[currentSlide].dataUrl}
                        controls
                        className="w-full max-h-[70vh] object-contain"
                      />
                    ) : (
                      <img
                        src={viewingItem.media[currentSlide].dataUrl}
                        alt={viewingItem.media[currentSlide].name}
                        className="w-full max-h-[70vh] object-contain"
                      />
                    )
                  ) : (
                    <div className="w-full h-96 flex items-center justify-center text-slate-400">
                      Медиа недоступно
                    </div>
                  )}
                </div>

                {/* Navigation Arrows */}
                {viewingItem.media.length > 1 && (
                  <>
                    <button
                      onClick={prevSlide}
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-6 h-6 text-white" />
                    </button>
                    <button
                      onClick={nextSlide}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-6 h-6 text-white" />
                    </button>
                  </>
                )}
              </div>

              {/* Slide Counter */}
              {viewingItem.media.length > 1 && (
                <div className="text-center mt-4">
                  <p className="text-white text-sm">
                    {currentSlide + 1} / {viewingItem.media.length}
                  </p>
                </div>
              )}

              {/* Thumbnails */}
              {viewingItem.media.length > 1 && (
                <div className="flex gap-2 mt-4 justify-center overflow-x-auto pb-2">
                  {viewingItem.media.map((media, index) => (
                    <button
                      key={media.id}
                      onClick={() => setCurrentSlide(index)}
                      className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                        index === currentSlide
                          ? 'border-sky-500'
                          : 'border-transparent hover:border-white/30'
                      }`}
                    >
                      {media.dataUrl && media.type === 'image' ? (
                        <img
                          src={media.dataUrl}
                          alt={media.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-slate-700 flex items-center justify-center text-white text-xs">
                          Video
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
