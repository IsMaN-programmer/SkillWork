import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  ChevronLeft,
  CreditCard,
  FileText,
  MoreVertical,
  Paperclip,
  SendHorizontal,
  ShieldCheck,
  Star,
  UploadCloud,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/AuthProvider';
import {
  type DealContract,
  type DealSource,
  type OfferDurationUnit,
  DURATION_OPTIONS,
  PRICE_MAX,
  PRICE_MIN,
  ATTACHMENT_MAX_SIZE_BYTES,
  ATTACHMENT_MAX_SIZE_MB,
  useOrders,
} from '@/components/OrdersProvider';
import { useChat } from '@/components/ChatProvider';
import { useUserSettings } from '@/components/UserSettingsProvider';
import { getProfileAvatar, getProfileDisplayName } from '@/lib/userProfile';

const paymentQrImage = new URL('../../../qr1.PNG', import.meta.url).href;

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatLastSeen(value?: string): string {
  if (!value) return 'не в сети';

  const deltaMs = Date.now() - new Date(value).getTime();
  if (deltaMs < 2 * 60 * 1000) return 'онлайн';

  const minutes = Math.max(1, Math.floor(deltaMs / 60000));
  if (minutes < 60) return `был онлайн ${minutes} мин назад`;

  const hours = Math.floor(minutes / 60);
  return `был онлайн ${hours} ч назад`;
}

function formatPrice(value: number): string {
  return `${value.toLocaleString('ru-RU')} сум`;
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

function formatCardNumber(value?: string): string {
  if (!value) return 'Не указана';
  return value.replace(/\D/g, '').replace(/(\d{4})/g, '$1 ').trim();
}

function calculatePayout(value: number): number {
  return Math.max(0, Math.floor(value * 0.9));
}

function calculateRefund(value: number): number {
  return Math.max(0, Math.floor(value * 0.98));
}

function validatePrice(price: string): { ok: boolean; error?: string } {
  const num = Number(price.replace(/\D/g, ''));
  if (!Number.isFinite(num) || num === 0) return { ok: false, error: 'Введите цену' };
  if (num < PRICE_MIN) return { ok: false, error: `Минимальная цена: ${PRICE_MIN.toLocaleString('ru-RU')} сум` };
  if (num > PRICE_MAX) return { ok: false, error: `Максимальная цена: ${PRICE_MAX.toLocaleString('ru-RU')} сум` };
  return { ok: true };
}

function normalizeDurationSelection(unit: OfferDurationUnit, value: string | number): string {
  const normalized = Math.floor(Number(value));
  const options = DURATION_OPTIONS[unit];
  return options.includes(normalized) ? String(normalized) : String(options[0]);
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
      return 'Заказ завершен';
    case 'cancel_requested':
      return 'Запрошена отмена';
    case 'cancelled':
      return 'Заказ отменен';
    default:
      return '—';
  }
}

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

function selectFilesWithinLimit(fileList: FileList | null, input?: HTMLInputElement): File[] {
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
}

const CONTRACT_SENT_SYSTEM_TEXT = 'Фрилансер отправил договор на проверку.';
const DELIVERY_SENT_SYSTEM_TEXT = 'Фрилансер отправил окончательную работу.';
const BUYER_CANCEL_REQUEST_SYSTEM_TEXT = 'Покупатель предложил отменить заказ.';
const FREELANCER_CANCEL_REQUEST_SYSTEM_TEXT = 'Фрилансер предложил отменить заказ.';

export default function ChatPage() {
  const { user, isLoggedIn, getUserById } = useAuth();

  const isBanned = user?.bannedUntil && new Date(user.bannedUntil) > new Date();

  if (isBanned) {
    const timeLeft = user.bannedUntil ? Math.ceil((new Date(user.bannedUntil).getTime() - new Date().getTime()) / 60000) : 0;
    
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-red-200 p-8 text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Ban className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Доступ ограничен</h1>
          <p className="text-gray-600 mb-6">
            Ваш доступ к чату временно заблокирован за нарушение правил платформы. 
            Пожалуйста, соблюдайте правила общения и не используйте запрещенные слова или внешние ссылки.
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

  const {
    orders,
    requestContract,
    sendContract,
    requestContractChange,
    acceptContract,
    submitPayment,
    submitDelivery,
    completeDeal,
    requestCancel,
    respondCancel,
    addReview,
  } = useOrders();
  const { getSettings, updateSettings } = useUserSettings();
  const {
    conversations,
    messages,
    presence,
    ensureConversation,
    sendMessage,
    sendSystemMessage,
    editMessage,
    deleteMessage,
    toggleBlock,
    setTyping,
    heartbeat,
  } = useChat();
  const [searchParams] = useSearchParams();

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [messageFiles, setMessageFiles] = useState<File[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [showMobileConversationList, setShowMobileConversationList] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [showContractReadModal, setShowContractReadModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [contractSource, setContractSource] = useState<DealSource>('existing');
  const [contractTitle, setContractTitle] = useState('');
  const [contractDescription, setContractDescription] = useState('');
  const [contractOfferDescription, setContractOfferDescription] = useState('');
  const [contractPrice, setContractPrice] = useState('');
  const [contractDurationValue, setContractDurationValue] = useState('1');
  const [contractDurationUnit, setContractDurationUnit] = useState<OfferDurationUnit>('day');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [deliveryLink, setDeliveryLink] = useState('');
  const [deliveryFiles, setDeliveryFiles] = useState<File[]>([]);

  const menuRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  useEffect(() => {
    if (!user) return;
    heartbeat(user.id);
    const timer = window.setInterval(() => heartbeat(user.id), 20000);
    return () => window.clearInterval(timer);
  }, [user, heartbeat]);

  useEffect(() => {
    if (!user) return;

    const orderId = searchParams.get('orderId');
    const withUserId = searchParams.get('with');
    if (!orderId || !withUserId) return;

    const order = orders.find((item) => item.id === orderId);
    if (!order) return;

    if (user.isAdmin === true) {
      if (withUserId === user.id) return;
      
      // Определяем, кто является покупателем и фрилансером в сделке
      const deal = order.deal;
      if (!deal) return;
      
      const buyerId = deal.buyerId;
      const freelancerId = deal.freelancerId;
      
      // Проверяем, что withUserId соответствует одному из участников сделки
      if (withUserId !== buyerId && withUserId !== freelancerId) return;
      
      const buyerEmail = order.createdBy.email;
      const freelancerEmail = order.offers.find((offer) => offer.userId === freelancerId)?.userEmail || 'freelancer@local';

      const conversation = ensureConversation({
        orderId: order.id,
        orderTitle: order.title,
        buyerId,
        buyerEmail,
        freelancerId,
        freelancerEmail,
      });

      setSelectedConversationId(conversation.id);
      return;
    }

    const buyerId = order.createdBy.id;
    const buyerEmail = order.createdBy.email;

    let freelancerId = withUserId;
    let freelancerEmail = order.offers.find((offer) => offer.userId === withUserId)?.userEmail || 'freelancer@local';

    if (user.id !== buyerId) {
      freelancerId = user.id;
      freelancerEmail = user.email;
    }

    if (buyerId === freelancerId) return;
    if (user.id !== buyerId && user.id !== freelancerId) return;

    const conversation = ensureConversation({
      orderId: order.id,
      orderTitle: order.title,
      buyerId,
      buyerEmail,
      freelancerId,
      freelancerEmail,
    });

    setSelectedConversationId(conversation.id);
  }, [searchParams, orders, user, ensureConversation, getUserById]);

  const userConversations = useMemo(() => {
    if (!user) return [];

    return conversations
      .filter((item) => {
        const isParticipant = item.buyerId === user.id || item.freelancerId === user.id;
        
        // Администратор видит чаты, в которых он отправил хотя бы одно сообщение
        if (user.isAdmin === true && !isParticipant) {
          return messages.some((message) => message.conversationId === item.id && message.senderId === user.id);
        }
        
        if (!isParticipant) return false;

        // Freelancer sees buyer chat only after first buyer message in that dialog.
        if (item.freelancerId === user.id) {
          return messages.some(
            (message) => message.conversationId === item.id && message.senderId === item.buyerId
          );
        }

        return true;
      })
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  }, [conversations, messages, user]);

  useEffect(() => {
    if (!userConversations.length) {
      // Для администратора не сбрасываем selectedConversationId
      if (user?.isAdmin === true && selectedConversationId) {
        return;
      }
      setSelectedConversationId(null);
      setShowMobileConversationList(false);
      return;
    }

    if (!selectedConversationId) {
      setSelectedConversationId(userConversations[0].id);
      return;
    }

    // Для администратора не сбрасываем выбор, если чат существует в conversations
    if (user?.isAdmin === true) {
      const existsInAllConversations = conversations.some((item) => item.id === selectedConversationId);
      if (existsInAllConversations) {
        return;
      }
    }

    if (!userConversations.some((item) => item.id === selectedConversationId)) {
      setSelectedConversationId(userConversations[0].id);
    }
  }, [selectedConversationId, userConversations, user, conversations]);

  const openConversation = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    setShowMobileConversationList(false);
  };

  const selectedConversation = useMemo(
    () => {
      // Сначала ищем в userConversations
      const found = userConversations.find((item) => item.id === selectedConversationId);
      if (found) return found;
      
      // Если не найден и пользователь администратор, ищем во всех conversations
      if (user?.isAdmin === true) {
        return conversations.find((item) => item.id === selectedConversationId) ?? null;
      }
      
      return null;
    },
    [userConversations, selectedConversationId, user, conversations]
  );

  const conversationMessages = useMemo(() => {
    if (!selectedConversation) return [];
    return messages.filter((item) => item.conversationId === selectedConversation.id);
  }, [messages, selectedConversation]);

  const lastMessageMap = useMemo(() => {
    const map = new Map<string, string>();
    const sorted = [...messages].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    sorted.forEach((message) => {
      if (message.text.trim()) {
        map.set(message.conversationId, message.text.trim());
      } else if (message.attachments.length > 0) {
        map.set(message.conversationId, `Файлов: ${message.attachments.length}`);
      }
    });

    return map;
  }, [messages]);

  const counterpartId = useMemo(() => {
    if (!selectedConversation || !user) return null;
    
    // Для администратора используем параметр 'with' из URL
    if (user.isAdmin === true) {
      const withUserId = searchParams.get('with');
      return withUserId || null;
    }
    
    return selectedConversation.buyerId === user.id ? selectedConversation.freelancerId : selectedConversation.buyerId;
  }, [selectedConversation, user, searchParams]);

  const counterpartEmail = useMemo(() => {
    if (!selectedConversation || !user) return '';
    return selectedConversation.buyerId === user.id
      ? selectedConversation.freelancerEmail
      : selectedConversation.buyerEmail;
  }, [selectedConversation, user]);

  const counterpartUser = counterpartId ? getUserById(counterpartId) : null;
  const counterpartSettings = counterpartId ? getSettings(counterpartId) : null;
  const counterpartName = counterpartEmail ? getProfileDisplayName(counterpartEmail, counterpartSettings) : '';
  const counterpartLastSeen = counterpartId ? presence[counterpartId] : undefined;

  const isCounterpartTyping = useMemo(() => {
    if (!selectedConversation || !counterpartId) return false;
    const typing = selectedConversation.typing.find((item) => item.userId === counterpartId);
    if (!typing) return false;
    return Date.now() - new Date(typing.updatedAt).getTime() < 5000;
  }, [selectedConversation, counterpartId]);

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedConversation?.orderId) ?? null,
    [orders, selectedConversation?.orderId]
  );

  const deal = selectedOrder?.deal;
  const isAdminUser = user?.isAdmin === true;
  const isBuyer = !!user && selectedConversation?.buyerId === user.id;
  const isFreelancer = !!user && selectedConversation?.freelancerId === user.id;
  const buyerSettings = selectedConversation ? getSettings(selectedConversation.buyerId) : null;
  const freelancerSettings = selectedConversation ? getSettings(selectedConversation.freelancerId) : null;
  const buyerHasCard = !!buyerSettings?.cardNumber;
  const freelancerHasCard = !!freelancerSettings?.cardNumber;

  const freelancerOffer = useMemo(() => {
    if (!selectedOrder || !selectedConversation) return null;
    return selectedOrder.offers.find((offer) => offer.userId === selectedConversation.freelancerId) ?? null;
  }, [selectedOrder, selectedConversation]);

  const canRestartAfterSettlement = deal?.phase === 'completed' && !!deal?.admin?.payoutConfirmedAt;
  const canRestartAfterRefund = deal?.phase === 'cancelled' && !!deal?.admin?.refundConfirmedAt;
  const buyerAccepted = !!deal?.acceptedBy?.includes(deal.buyerId);
  const freelancerAccepted = !!deal?.acceptedBy?.includes(deal.freelancerId);
  const canRequestContract =
    !!selectedOrder &&
    isBuyer &&
    !isAdminUser &&
    (!deal || canRestartAfterSettlement || canRestartAfterRefund);
  const canComposeContract =
    !!selectedOrder &&
    isFreelancer &&
    !isAdminUser &&
    (deal?.phase === 'draft' || canRestartAfterSettlement || canRestartAfterRefund);
  const canReadContract =
    !isAdminUser &&
    !!deal?.contract &&
    ['sent', 'accepted', 'payment_submitted', 'payment_confirmed', 'delivered', 'completed', 'cancel_requested'].includes(deal.phase);
  const canAcceptContract = !isAdminUser && (deal?.phase === 'sent' || deal?.phase === 'accepted');
  const canOrder =
    !isAdminUser &&
    isBuyer &&
    !!deal?.contract &&
    buyerAccepted &&
    freelancerAccepted &&
    (deal.phase === 'sent' || deal.phase === 'accepted');
  const canSubmitDelivery = !isAdminUser && isFreelancer && deal?.phase === 'payment_confirmed';
  const canCompleteOrder = !isAdminUser && isBuyer && deal?.phase === 'delivered';
  const canRequestCancel =
    !isAdminUser && (isBuyer || isFreelancer) && (deal?.phase === 'payment_confirmed' || deal?.phase === 'delivered');
  const cancelRequestedByMe = !isAdminUser && deal?.phase === 'cancel_requested' && deal?.cancel?.requestedBy === user?.id;
  const canRespondCancel = !isAdminUser && deal?.phase === 'cancel_requested' && deal?.cancel?.requestedBy !== user?.id;
  const latestContractSentMessageId = useMemo(() => {
    if (!deal?.contract) return null;
    const sentMessages = conversationMessages.filter(
      (message) => message.kind === 'system' && message.text === CONTRACT_SENT_SYSTEM_TEXT
    );
    return sentMessages.length > 0 ? sentMessages[sentMessages.length - 1].id : null;
  }, [conversationMessages, deal?.contract]);
  const latestDeliverySentMessageId = useMemo(() => {
    if (!deal?.delivery) return null;
    const sentMessages = conversationMessages.filter(
      (message) => message.kind === 'system' && message.text === DELIVERY_SENT_SYSTEM_TEXT
    );
    return sentMessages.length > 0 ? sentMessages[sentMessages.length - 1].id : null;
  }, [conversationMessages, deal?.delivery]);
  const latestCancelRequestMessageId = useMemo(() => {
    if (!canRespondCancel) return null;
    const sentMessages = conversationMessages.filter(
      (message) =>
        message.kind === 'system' &&
        (message.text === BUYER_CANCEL_REQUEST_SYSTEM_TEXT || message.text === FREELANCER_CANCEL_REQUEST_SYSTEM_TEXT)
    );
    return sentMessages.length > 0 ? sentMessages[sentMessages.length - 1].id : null;
  }, [canRespondCancel, conversationMessages]);

  const blockedByMe = !!(selectedConversation && user && selectedConversation.blockedBy.includes(user.id));
  const blockedByOther = !!(
    selectedConversation && counterpartId && selectedConversation.blockedBy.includes(counterpartId)
  );
  const canSend = !!selectedConversation && !!user && !blockedByMe && !blockedByOther;
  const selectedConversationKey = selectedConversation?.id ?? null;
  const currentUserId = user?.id ?? null;

  useEffect(() => {
    if (!currentUserId || !selectedConversationKey) return;

    const shouldSetTyping = messageText.trim().length > 0;
    setTyping(selectedConversationKey, currentUserId, shouldSetTyping);
  }, [messageText, selectedConversationKey, currentUserId, setTyping]);

  useEffect(() => {
    if (!currentUserId || !selectedConversationKey) return;

    const conversationId = selectedConversationKey;
    const userId = currentUserId;
    return () => {
      setTyping(conversationId, userId, false);
    };
  }, [selectedConversationKey, currentUserId, setTyping]);

  useEffect(() => {
    if (!messagesRef.current) return;
    messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
  }, [conversationMessages.length, selectedConversationId]);

  // Автоматически показываем модальное окно оценки после подтверждения выплаты администратором
  useEffect(() => {
    if (!user || !deal || isAdminUser) return;
    
    // Проверяем, что выплата подтверждена администратором
    const payoutConfirmed = deal.phase === 'completed' && !!deal.admin?.payoutConfirmedAt;
    if (!payoutConfirmed) return;
    
    // Проверяем, оставил ли текущий пользователь уже отзыв
    const hasReviewed = deal.reviews?.some((review) => review.reviewerId === user.id);
    if (hasReviewed) return;
    
    // Показываем модальное окно оценки
    setShowReviewModal(true);
  }, [deal, user, isAdminUser]);

  const handleSend = async () => {
    if (!user || !selectedConversation) return;

    const attachments = await Promise.all(
      messageFiles.map(async (file) => ({
        name: file.name,
        size: file.size,
        dataUrl: await readFileAsDataUrl(file),
      }))
    );

    const result = sendMessage(selectedConversation.id, user.id, {
      text: messageText,
      attachments,
    });

    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    setMessageText('');
    setMessageFiles([]);
    setTyping(selectedConversation.id, user.id, false);
  };

  const handleToggleBlock = () => {
    if (!selectedConversation || !user) return;

    const result = toggleBlock(selectedConversation.id, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    toast.success(blockedByMe ? 'Пользователь разблокирован.' : 'Пользователь заблокирован.');
    setMenuOpen(false);
  };

  const handleEditMessage = (messageId: string, currentText: string) => {
    setEditingMessageId(messageId);
    setEditingText(currentText);
    setSelectedMessageId(null);
  };

  const handleSaveEdit = () => {
    if (!user || !editingMessageId) return;

    const result = editMessage(editingMessageId, user.id, editingText);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    setEditingMessageId(null);
    setEditingText('');
    toast.success('Сообщение отредактировано.');
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditingText('');
  };

  const handleDeleteMessage = (messageId: string) => {
    if (!user) return;

    const result = deleteMessage(messageId, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    setSelectedMessageId(null);
    toast.success('Сообщение удалено.');
  };

  const prefillContractForm = (source: DealSource, existing?: DealContract | null) => {
    if (!selectedOrder) return;

    if (existing) {
      setContractSource(existing.source);
      setContractTitle(existing.title);
      setContractDescription(existing.description);
      setContractOfferDescription(existing.offerDescription);
      setContractPrice(String(existing.price));
      const existingUnit = existing.durationUnit;
      setContractDurationUnit(existingUnit);
      setContractDurationValue(normalizeDurationSelection(existingUnit, existing.durationValue));
      return;
    }

    if (source === 'existing' && selectedOrder) {
      const offer = freelancerOffer;
      setContractSource('existing');
      setContractTitle(selectedOrder.title);
      setContractDescription(selectedOrder.description);
      setContractOfferDescription(offer?.description || '');
      const basePrice = selectedOrder.priceType === 'final'
        ? selectedOrder.price
        : offer?.price || selectedOrder.price;
      setContractPrice(String(basePrice));
      const offerUnit = offer?.durationUnit || 'day';
      setContractDurationUnit(offerUnit);
      setContractDurationValue(normalizeDurationSelection(offerUnit, offer?.durationValue || DURATION_OPTIONS[offerUnit][0]));
      return;
    }

    setContractSource('new');
    setContractTitle('');
    setContractDescription('');
    setContractOfferDescription('');
    setContractPrice('');
    setContractDurationUnit('day');
    setContractDurationValue(String(DURATION_OPTIONS.day[0]));
  };

  const openContractComposer = () => {
    if (!selectedOrder || !selectedConversation || !user) return;
    if (!buyerHasCard || !freelancerHasCard) {
      toast.error('Чтобы составить договор, обе стороны должны указать карту в настройках.');
      return;
    }

    const existingContract = deal?.contract || null;
    const defaultSource: DealSource = freelancerOffer ? 'existing' : 'new';
    const source = existingContract?.source || defaultSource;
    prefillContractForm(source, existingContract);
    setShowContractModal(true);
  };

  const handleRequestContract = () => {
    if (!selectedOrder || !selectedConversation || !user) return;
    if (!buyerHasCard || !freelancerHasCard) {
      toast.error('Чтобы составить договор, обе стороны должны указать карту в настройках.');
      return;
    }

    const result = requestContract(selectedOrder.id, user.id, selectedConversation.freelancerId);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    sendSystemMessage(selectedConversation.id, 'Покупатель хочет составить договор. Нажмите «Составить договор», чтобы заполнить данные.');
    toast.success('Запрос на договор отправлен.');
  };

  const handleSendContract = () => {
    if (!selectedOrder || !selectedConversation || !user) return;
    if (!buyerHasCard || !freelancerHasCard) {
      toast.error('Чтобы отправить договор, обе стороны должны указать карту в настройках.');
      return;
    }

    const priceValidation = validatePrice(contractPrice);
    if (!contractTitle.trim() || !contractDescription.trim()) {
      toast.error('Заполните название и описание договора.');
      return;
    }
    if (!priceValidation.ok) {
      toast.error(priceValidation.error);
      return;
    }

    const durationValue = Math.floor(Number(contractDurationValue));
    if (!DURATION_OPTIONS[contractDurationUnit].includes(durationValue)) {
      toast.error('Укажите срок из доступного списка.');
      return;
    }

    const contract: DealContract = {
      source: contractSource,
      title: contractTitle.trim(),
      description: contractDescription.trim(),
      offerDescription: contractOfferDescription.trim(),
      price: Math.floor(Number(contractPrice.replace(/\D/g, ''))),
      priceType: contractSource === 'existing' ? selectedOrder.priceType : 'final',
      durationValue,
      durationUnit: contractDurationUnit,
      commissionRate: 0.1,
      createdAt: new Date().toISOString(),
      createdBy: user.id,
    };

    const result = sendContract(selectedOrder.id, user.id, contract);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    sendSystemMessage(selectedConversation.id, CONTRACT_SENT_SYSTEM_TEXT);
    toast.success('Договор отправлен.');
    setShowContractModal(false);
  };

  const handleAcceptContract = () => {
    if (!selectedOrder || !user || !selectedConversation) return;
    const result = acceptContract(selectedOrder.id, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    sendSystemMessage(selectedConversation.id, isBuyer ? 'Покупатель принял договор.' : 'Фрилансер принял договор.');
    toast.success('Договор принят.');
    setShowContractReadModal(false);
  };

  const handleRequestChange = () => {
    if (!selectedOrder || !user || !selectedConversation) return;
    const result = requestContractChange(selectedOrder.id, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    sendSystemMessage(selectedConversation.id, isBuyer ? 'Покупатель просит изменить договор.' : 'Фрилансер просит изменить договор.');
    toast.success('Запрос на изменение отправлен.');
    setShowContractReadModal(false);
  };

  const handleSubmitPayment = () => {
    if (!selectedOrder || !user || !selectedConversation) return;
    const result = submitPayment(selectedOrder.id, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    sendSystemMessage(selectedConversation.id, 'Покупатель отправил оплату на проверку.');
    toast.success('Оплата отправлена на проверку.');
    setShowPaymentModal(false);
  };

  const handleSubmitDelivery = async () => {
    if (!selectedOrder || !user || !selectedConversation) return;
    const attachments = await Promise.all(
      deliveryFiles.map(async (file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        dataUrl: await readFileAsDataUrl(file),
      }))
    );

    const result = submitDelivery(selectedOrder.id, user.id, {
      attachments,
      note: deliveryNote.trim() || undefined,
      link: deliveryLink.trim() || undefined,
      submittedAt: new Date().toISOString(),
    });

    if (result.ok === false) {
      toast.error(result.error);
      return;
    }

    sendSystemMessage(selectedConversation.id, DELIVERY_SENT_SYSTEM_TEXT);
    toast.success('Работа отправлена.');
    setShowDeliveryModal(false);
    setDeliveryNote('');
    setDeliveryLink('');
    setDeliveryFiles([]);
  };

  const handleCompleteOrder = () => {
    if (!selectedOrder || !user || !selectedConversation) return;
    const result = completeDeal(selectedOrder.id, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    sendSystemMessage(selectedConversation.id, 'Покупатель завершил заказ.');
    toast.success('Заказ завершен. Администратор проверит выплату, после чего вы сможете оставить отзыв.');
  };

  const handleRequestCancel = () => {
    if (!selectedOrder || !user || !selectedConversation) return;
    const result = requestCancel(selectedOrder.id, user.id);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    const systemText = isBuyer ? BUYER_CANCEL_REQUEST_SYSTEM_TEXT : FREELANCER_CANCEL_REQUEST_SYSTEM_TEXT;
    sendSystemMessage(selectedConversation.id, systemText);
    toast.success('Запрос на отмену отправлен.');
    setShowCancelConfirmModal(false);
  };

  const handleRespondCancel = (accept: boolean) => {
    if (!selectedOrder || !user || !selectedConversation) return;
    const result = respondCancel(selectedOrder.id, user.id, accept);
    if (result.ok === false) {
      toast.error(result.error);
      return;
    }
    if (accept) {
      sendSystemMessage(selectedConversation.id, 'Отмена заказа согласована. Ожидаем подтверждения возврата от администратора.');
      toast.success('Отмена согласована.');
    } else {
      sendSystemMessage(selectedConversation.id, 'Запрос на отмену отклонен. Работа продолжается.');
      toast.success('Запрос на отмену отклонен.');
    }
  };

  if (!isLoggedIn || !user) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20 px-6 pb-10">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Войдите в аккаунт</h1>
          <p className="text-slate-600 mb-6">Чтобы открыть чат и переписываться по предложениям, войдите в систему.</p>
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
    <>
      <div className="min-h-screen bg-background text-foreground md:pt-20 md:px-6 md:pb-10 pt-16 md:h-screen md:overflow-hidden">
      <div className="max-w-[1440px] mx-auto md:h-[calc(100vh-7rem)] h-[calc(100vh-4rem)] min-h-[560px] md:rounded-2xl md:border md:border-slate-200 md:bg-white md:shadow-sm overflow-hidden dark:border-slate-700 dark:bg-slate-950/95 dark:shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <div className="h-full grid grid-cols-1 md:grid-cols-[320px_1fr]">
          <aside className={`border-r border-slate-200 h-full flex flex-col bg-white dark:bg-slate-950 dark:border-slate-700 ${
            selectedConversation && !showMobileConversationList ? 'max-md:hidden' : ''
          }`}>
            <div className="p-4 border-b border-slate-200 bg-white dark:bg-slate-950 dark:border-slate-700">
              <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">Чаты</h1>
              <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">Пользователи, с которыми вы переписывались</p>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {userConversations.length === 0 ? (
                <div className="p-4 text-sm text-slate-500 dark:text-slate-400">Диалогов пока нет. Откройте предложение во вкладке Проекты.</div>
              ) : (
                userConversations.map((conversation) => {
                  const isSelected = conversation.id === selectedConversationId;
                  const partnerId = conversation.buyerId === user.id ? conversation.freelancerId : conversation.buyerId;
                  const partnerUser = getUserById(partnerId);
                  const partnerEmail = partnerUser?.email || (conversation.buyerId === user.id ? conversation.freelancerEmail : conversation.buyerEmail);
                  const partnerSettings = getSettings(partnerId);
                  const partnerName = getProfileDisplayName(partnerEmail, partnerSettings);
                  const preview = lastMessageMap.get(conversation.id) || 'Нет сообщений';

                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      onClick={() => openConversation(conversation.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors ${
                        isSelected
                          ? 'border-sky-300 bg-sky-50 dark:border-cyan-400/50 dark:bg-cyan-400/10'
                          : 'border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Link
                          to={`/profile/${partnerId}`}
                          onClick={(event) => event.stopPropagation()}
                          className="shrink-0"
                        >
                          <img src={getProfileAvatar(partnerEmail, partnerSettings)} alt={partnerName} className="w-10 h-10 rounded-full object-cover" />
                        </Link>
                        <div className="min-w-0">
                          <span
                            className="block text-sm font-semibold text-slate-900 truncate dark:text-slate-50"
                          >
                            {partnerName}
                          </span>
                          <p className="text-xs text-slate-500 truncate dark:text-slate-400">{conversation.orderTitle}</p>
                          <p className="text-xs text-slate-500 truncate mt-1 dark:text-slate-400">{preview}</p>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <section className={`h-full flex flex-col overflow-hidden ${
            !selectedConversation || showMobileConversationList ? 'max-md:hidden' : ''
          }`}>
            {!selectedConversation ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm px-6 text-center dark:bg-slate-950 dark:text-slate-400">
                Выберите чат слева или откройте предложение во вкладке Проекты.
              </div>
            ) : (
              <>
                <div className="border-b border-slate-200 p-4 flex items-start justify-between gap-3 flex-shrink-0 bg-white dark:bg-slate-950 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setShowMobileConversationList(true)}
                    className="md:hidden w-9 h-9 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 flex items-center justify-center dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                    aria-label="Назад к списку чатов"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="flex items-center gap-3 min-w-0">
                    <Link to={counterpartId ? `/profile/${counterpartId}` : '/profile'} className="shrink-0">
                      <img
                        src={getProfileAvatar(counterpartUser?.email || counterpartEmail, counterpartSettings)}
                        alt={counterpartName}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate dark:text-slate-50">{counterpartName}</p>
                      <p className="text-xs text-slate-500 truncate dark:text-slate-400">
                        {isCounterpartTyping ? 'печатает...' : formatLastSeen(counterpartLastSeen)}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5 dark:text-slate-400">Заказ: {selectedConversation.orderTitle}</p>
                      {selectedOrder && (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          {canRequestContract && (
                            <button
                              type="button"
                              onClick={handleRequestContract}
                              className="text-[11px] text-sky-700 hover:text-sky-800 underline underline-offset-2"
                            >
                              Составить договор
                            </button>
                          )}
                          {canComposeContract && (
                            <button
                              type="button"
                              onClick={openContractComposer}
                              className="text-[11px] text-sky-700 hover:text-sky-800 underline underline-offset-2"
                            >
                              Составить договор
                            </button>
                          )}
                          {!canRequestContract && !canComposeContract && deal?.contract && (
                            <span className="text-[11px] text-slate-500">Договор: {formatDealPhase(deal.phase)}</span>
                          )}
                          {isBuyer && deal?.phase === 'draft' && !deal?.contract && (
                            <span className="text-[11px] text-amber-600">Ожидаем договор от фрилансера</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="relative" ref={menuRef}>
                    <button
                      type="button"
                      onClick={() => setMenuOpen((prev) => !prev)}
                      className="w-9 h-9 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                      aria-label="Меню диалога"
                    >
                      <MoreVertical className="w-4 h-4 mx-auto" />
                    </button>

                    {menuOpen && (
                      <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white shadow-lg p-2 z-20 dark:border-slate-700 dark:bg-slate-950">
                        <button
                          type="button"
                          onClick={handleToggleBlock}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                            blockedByMe
                              ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                              : 'text-rose-700 bg-rose-50 hover:bg-rose-100'
                          }`}
                        >
                          {blockedByMe ? (
                            <span className="inline-flex items-center gap-2">
                              <ShieldCheck className="w-4 h-4" />
                              Разблокировать
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-2">
                              <Ban className="w-4 h-4" />
                              Заблокировать
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div ref={messagesRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 min-h-0 dark:bg-slate-900/80">
                  {conversationMessages.length === 0 && (
                    <div className="text-center text-sm text-slate-500 py-8 dark:text-slate-400">Сообщений пока нет. Начните диалог.</div>
                  )}

                  {conversationMessages.map((message) => {
                    if (message.kind === 'system') {
                      const showContractCard =
                        !!deal?.contract && message.id === latestContractSentMessageId;
                      const showDeliveryCard =
                        !!deal?.delivery && message.id === latestDeliverySentMessageId;
                      const showCancelResponseCard =
                        canRespondCancel && message.id === latestCancelRequestMessageId;
                      return (
                        <div key={message.id} className="space-y-2">
                          <div className="flex justify-center">
                            <div className="px-4 py-2 rounded-full bg-slate-200 text-slate-700 text-xs dark:bg-slate-800 dark:text-slate-200">
                              {message.text}
                            </div>
                          </div>

                          {showContractCard && deal?.contract && (
                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-950">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-xs uppercase tracking-wide text-slate-500">Договор</p>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 dark:text-slate-100">{deal.contract.title}</p>
                                  <p className="text-xs text-slate-500 mt-1">Статус: {formatDealPhase(deal.phase)}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{formatPrice(deal.contract.price)}</p>
                                  <p className="text-xs text-slate-500">Срок: {formatDuration(deal.contract.durationValue, deal.contract.durationUnit)}</p>
                                </div>
                              </div>

                              <div className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                                Комиссия 10%: фрилансер получит {formatPrice(calculatePayout(deal.contract.price))}
                              </div>
                              <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                Подтверждение: Покупатель {buyerAccepted ? '✓' : '○'} · Фрилансер {freelancerAccepted ? '✓' : '○'}
                              </div>

                              <div className="mt-4 flex flex-wrap gap-2">
                                {canReadContract && (
                                  <button
                                    type="button"
                                    onClick={() => setShowContractReadModal(true)}
                                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-900"
                                  >
                                    Прочитать
                                  </button>
                                )}
                                {canOrder && (
                                  <button
                                    type="button"
                                    onClick={() => setShowPaymentModal(true)}
                                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm hover:bg-emerald-700"
                                  >
                                    Заказать
                                  </button>
                                )}
                                {deal.phase === 'payment_submitted' && (
                                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs border border-amber-200">
                                    Оплата на проверке
                                  </span>
                                )}
                                {deal.phase === 'payment_confirmed' && (
                                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs border border-emerald-200">
                                    Оплата подтверждена
                                  </span>
                                )}
                                {deal.phase === 'delivered' && (
                                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 text-xs border border-orange-200">
                                    Работа отправлена
                                  </span>
                                )}
                                {deal.phase === 'cancel_requested' && (
                                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs border border-rose-200">
                                    Запрошена отмена
                                  </span>
                                )}
                              </div>
                            </div>
                          )}

                          {showDeliveryCard && deal?.delivery && (
                            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
                              <p className="font-semibold">Фрилансер отправил окончательную работу</p>
                              {deal.delivery.note && <p className="mt-2 text-sm text-orange-900">{deal.delivery.note}</p>}
                              {deal.delivery.link && (
                                <a
                                  href={deal.delivery.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-2 inline-block text-sm text-orange-700 underline underline-offset-2"
                                >
                                  {deal.delivery.link}
                                </a>
                              )}
                              {deal.delivery.attachments.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {deal.delivery.attachments.map((file) => (
                                    <a
                                      key={file.id}
                                      href={file.dataUrl}
                                      download={file.name}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-orange-200 text-orange-700 text-xs"
                                    >
                                      <UploadCloud className="w-3 h-3" />
                                      {file.name}
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {showCancelResponseCard && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                              <div className="flex items-start gap-2">
                                <AlertTriangle className="w-4 h-4 mt-0.5" />
                                <div>
                                  <p>Вторая сторона предлагает отменить заказ.</p>
                                  <div className="mt-3 flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleRespondCancel(true)}
                                      className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs hover:bg-rose-700 transition-colors"
                                    >
                                      Согласиться
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRespondCancel(false)}
                                      className="px-4 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs bg-white hover:bg-rose-100 transition-colors"
                                    >
                                      Отказать
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }
                    const isMine = message.senderId === user.id;
                    const isEditing = editingMessageId === message.id;
                    const isSelected = selectedMessageId === message.id;
                    return (
                      <div key={message.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'} group`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm relative ${
                            isMine ? 'bg-sky-600 text-white dark:bg-cyan-600' : 'bg-white border border-slate-200 text-slate-800 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100'
                          }`}
                        >
                          {isMine && !isEditing && isSelected && (
                            <div className="absolute -top-10 right-0 flex gap-1 bg-white rounded-lg shadow-lg p-1 border border-slate-200 dark:bg-slate-950 dark:border-slate-700">
                              <button
                                type="button"
                                onClick={() => handleEditMessage(message.id, message.text)}
                                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 text-xs dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                              >
                                ✎ Изменить
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMessage(message.id)}
                                className="px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center gap-1 text-xs"
                              >
                                ✕ Удалить
                              </button>
                            </div>
                          )}

                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    if (editingText.trim()) handleSaveEdit();
                                  } else if (e.key === 'Escape') {
                                    handleCancelEdit();
                                  }
                                }}
                                className="w-full min-h-[60px] px-3 py-2 rounded-lg border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none resize-y text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-cyan-500/20"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveEdit}
                                  className="px-3 py-1 rounded-lg bg-sky-600 text-white text-xs hover:bg-sky-700"
                                >
                                  Сохранить
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="px-3 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                                >
                                  Отмена
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div onClick={() => isMine && setSelectedMessageId(isSelected ? null : message.id)} className={isMine ? 'cursor-pointer' : ''}>
                              {!!message.text && <p className="text-sm whitespace-pre-wrap">{message.text}</p>}

                              {!!message.attachments.length && (
                                <div className={`${message.text ? 'mt-2' : ''} flex flex-wrap gap-2`}>
                                  {message.attachments.map((file) =>
                                    file.dataUrl ? (
                                      <a
                                        key={file.id}
                                        href={file.dataUrl}
                                        download={file.name}
                                        target="_blank"
                                        rel="noreferrer"
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs ${
                                          isMine
                                            ? 'bg-sky-500 text-white hover:bg-sky-400'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                                        } transition-colors`}
                                      >
                                        <Paperclip className="w-3 h-3" />
                                        {file.name}
                                      </a>
                                    ) : (
                                      <span
                                        key={file.id}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs ${
                                          isMine ? 'bg-sky-500 text-white/85' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300'
                                        }`}
                                      >
                                        <Paperclip className="w-3 h-3" />
                                        {file.name}
                                      </span>
                                    )
                                  )}
                                </div>
                              )}

                              <p className={`text-[11px] mt-2 ${isMine ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'}`}>
                                {formatDateTime(message.createdAt)}
                                {message.isEdited && <span className="ml-2">(изменено)</span>}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-200 p-4 space-y-3 flex-shrink-0 bg-white dark:bg-slate-950 dark:border-slate-700">
                  {blockedByMe && (
                    <div className="text-xs rounded-lg border border-amber-200 bg-amber-50 text-amber-700 px-3 py-2">
                      Вы заблокировали пользователя. Разблокируйте его, чтобы снова писать.
                    </div>
                  )}

                  {blockedByOther && (
                    <div className="text-xs rounded-lg border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2">
                      Пользователь вас заблокировал. Вы не можете отправлять сообщения.
                    </div>
                  )}

                  {deal?.contract && (
                    <div className="flex flex-wrap gap-2">
                      {canSubmitDelivery && (
                        <button
                          type="button"
                          onClick={() => setShowDeliveryModal(true)}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-sky-600 text-white text-xs hover:bg-sky-700"
                        >
                          <UploadCloud className="w-4 h-4" />
                          Сдать окончательную работу
                        </button>
                      )}
                      {canCompleteOrder && (
                        <button
                          type="button"
                          onClick={handleCompleteOrder}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs hover:bg-emerald-700"
                        >
                          <FileText className="w-4 h-4" />
                          Закрыть заказ
                        </button>
                      )}
                      {canRequestCancel && (
                        <button
                          type="button"
                          onClick={() => setShowCancelConfirmModal(true)}
                          disabled={cancelRequestedByMe}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-rose-200 text-rose-600 text-xs bg-rose-50 hover:bg-rose-100 disabled:opacity-60"
                        >
                          <AlertTriangle className="w-4 h-4" />
                          {cancelRequestedByMe ? 'Запрос на отмену отправлен' : 'Предложить отмену'}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex items-start gap-2">
                    <textarea
                      value={messageText}
                      onChange={(event) => setMessageText(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault();
                          if (canSend && (messageText.trim() || messageFiles.length > 0)) {
                            handleSend();
                          }
                        }
                      }}
                      placeholder="Введите сообщение"
                      disabled={!canSend}
                      className="flex-1 min-h-[84px] px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none resize-y disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/20 dark:disabled:bg-slate-900/60"
                    />

                    <div className="flex flex-col gap-2">
                      <label className="w-10 h-10 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 cursor-pointer flex items-center justify-center dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900">
                        <Paperclip className="w-4 h-4" />
                        <input
                          type="file"
                          multiple
                          disabled={!canSend}
                          onChange={(event) => setMessageFiles(selectFilesWithinLimit(event.target.files, event.currentTarget))}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleSend}
                        disabled={!canSend}
                        className="w-10 h-10 rounded-xl bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        aria-label="Отправить"
                      >
                        <SendHorizontal className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {!!messageFiles.length && (
                    <div className="flex flex-wrap gap-2">
                      {messageFiles.map((file, index) => (
                        <span
                          key={`${file.name}-${file.size}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs relative group dark:bg-slate-800 dark:text-slate-100"
                        >
                          <Paperclip className="w-3 h-3" />
                          {file.name}
                          <button
                            type="button"
                            onClick={() => setMessageFiles(messageFiles.filter((_, i) => i !== index))}
                            className="ml-1 w-4 h-4 rounded-full bg-slate-300 hover:bg-slate-400 text-slate-600 hover:text-slate-800 flex items-center justify-center transition-colors dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                            aria-label="Удалить файл"
                          >
                            <span className="text-xs leading-none">×</span>
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>

    {showContractModal && selectedOrder && (
      <div className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Составить договор</h2>
              <p className="text-sm text-slate-600 mt-1">Выберите существующий заказ или создайте новый.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowContractModal(false)}
              className="w-9 h-9 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
              aria-label="Закрыть"
            >
              <X className="w-4 h-4 mx-auto" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="radio"
                  name="contractSource"
                  checked={contractSource === 'existing'}
                  onChange={() => prefillContractForm('existing', null)}
                  disabled={!freelancerOffer}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-medium text-slate-800">Существующий заказ</p>
                  <p className="text-xs text-slate-500">Берем данные из заказа и отклика.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="radio"
                  name="contractSource"
                  checked={contractSource === 'new'}
                  onChange={() => prefillContractForm('new', null)}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-medium text-slate-800">Новый заказ</p>
                  <p className="text-xs text-slate-500">Для постоянного покупателя или фрилансера.</p>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-sm text-slate-700 mb-1.5">Название заказа</label>
                <input
                  value={contractTitle}
                  onChange={(e) => setContractTitle(e.target.value)}
                  disabled={contractSource === 'existing'}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1.5">Описание заказа</label>
                <textarea
                  value={contractDescription}
                  onChange={(e) => setContractDescription(e.target.value)}
                  disabled={contractSource === 'existing'}
                  className="w-full min-h-[120px] px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none resize-y disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1.5">
                  {contractSource === 'existing' ? 'Описание заявки' : 'Описание услуги'}
                </label>
                <textarea
                  value={contractOfferDescription}
                  onChange={(e) => setContractOfferDescription(e.target.value)}
                  disabled={contractSource === 'existing'}
                  className="w-full min-h-[100px] px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none resize-y disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-start">
              <div>
                <label className="block text-sm text-slate-700 mb-1.5">Цена (сум)</label>
                <input
                  value={contractPrice}
                  onChange={(e) => setContractPrice(e.target.value.replace(/[^0-9]/g, ''))}
                  disabled={contractSource === 'existing' && selectedOrder.priceType === 'final'}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none disabled:bg-slate-100"
                  placeholder={`${PRICE_MIN} - ${PRICE_MAX}`}
                />
                {contractPrice && (
                  <p className="text-xs text-slate-500 mt-1">{formatPrice(Number(contractPrice.replace(/\D/g, '')))}</p>
                )}
              </div>
              <div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm text-slate-700 mb-1.5">Срок</label>
                    <select
                      value={contractDurationValue}
                      onChange={(e) => setContractDurationValue(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                    >
                      {DURATION_OPTIONS[contractDurationUnit].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-700 mb-1.5">Единица времени</label>
                    <select
                      value={contractDurationUnit}
                      onChange={(e) => {
                        const unit = e.target.value as OfferDurationUnit;
                        setContractDurationUnit(unit);
                        setContractDurationValue(String(DURATION_OPTIONS[unit][0]));
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
                    >
                      <option value="day">Дни</option>
                      <option value="week">Недели</option>
                      <option value="month">Месяцы</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
            {contractSource === 'existing' && selectedOrder.priceType === 'final' && (
              <p className="text-xs text-slate-500 -mt-1">Цена окончательная, изменить нельзя.</p>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Комиссия Skillwork 10%. Фрилансер получит {formatPrice(calculatePayout(Number(contractPrice) || 0))}.
            </div>
          </div>

          <div className="p-5 border-t border-slate-200 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={() => setShowContractModal(false)}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={handleSendContract}
              className="px-5 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
            >
              Предложить услугу
            </button>
          </div>
        </div>
      </div>
    )}

    {showContractReadModal && deal?.contract && (
      <div className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Договор</h2>
              <p className="text-sm text-slate-600 mt-1">Проверьте данные договора и условия платформы.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowContractReadModal(false)}
              className="w-9 h-9 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
              aria-label="Закрыть"
            >
              <X className="w-4 h-4 mx-auto" />
            </button>
          </div>

          <div className="p-5 space-y-4 text-sm text-slate-700 max-h-[70vh] overflow-y-auto">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">{deal.contract.title}</p>
              <p className="text-xs text-slate-500 mt-1">Сумма: {formatPrice(deal.contract.price)}</p>
              <p className="text-xs text-slate-500">Срок: {formatDuration(deal.contract.durationValue, deal.contract.durationUnit)}</p>
              <p className="text-xs text-slate-500">Фрилансер получит: {formatPrice(calculatePayout(deal.contract.price))}</p>
              <p className="text-xs text-slate-500 mt-2">Описание: {deal.contract.description}</p>
              {deal.contract.offerDescription && (
                <p className="text-xs text-slate-500 mt-2">Заявка: {deal.contract.offerDescription}</p>
              )}
            </div>

            <div className="space-y-2">
              <p>Обе стороны могут отменить заказ при взаимном согласии. Рейтинг при отмене не изменится.</p>
              <p>Покупатель оплачивает полную сумму на Skillwork. Деньги хранятся у Skillwork до завершения заказа.</p>
              <p>После подтверждения результата деньги перечисляются фрилансеру и возврат невозможен.</p>
              <p>При отмене заказа по взаимному согласию покупателю возвращается 98% суммы, 2% забирает компания Skillwork.</p>
              <p>Комиссия Skillwork для фрилансера составляет 10%.</p>
              <p>Запрещено переводить общение в сторонние соцсети (Telegram, Facebook, Instagram и др.) — нарушение ведет к бану.</p>
              <p>Нажимая «Принять», вы подтверждаете доверие и согласие на условия договора.</p>
            </div>
          </div>

          <div className="p-5 border-t border-slate-200 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={handleRequestChange}
              className="px-5 py-2.5 rounded-xl border border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors"
            >
              Отправить на изменение
            </button>
            <button
              type="button"
              onClick={handleAcceptContract}
              disabled={!canAcceptContract}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Принять
            </button>
          </div>
        </div>
      </div>
    )}

    {showPaymentModal && deal?.contract && (
      <div className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Оплата заказа</h2>
              <p className="text-sm text-slate-600 mt-1">Оплатите сумму и отправьте на проверку.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowPaymentModal(false)}
              className="w-9 h-9 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
              aria-label="Закрыть"
            >
              <X className="w-4 h-4 mx-auto" />
            </button>
          </div>

          <div className="p-5 space-y-4 text-sm text-slate-700">
            <div className="flex flex-col items-center gap-3">
              <div className="w-44 h-44 rounded-2xl bg-white border border-slate-200 p-2">
                <img src={paymentQrImage} alt="QR код для оплаты Skillwork" className="w-full h-full object-contain rounded-xl" />
              </div>
              <p className="text-sm font-semibold text-slate-900">Skillwork</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              Покупатель оплачивает {formatPrice(deal.contract.price)} на Skillwork. Деньги будут храниться до завершения заказа.
              При отмене заказа покупателю возвращается {formatPrice(calculateRefund(deal.contract.price))} (98%), 2% забирает компания Skillwork.
            </div>
          </div>

          <div className="p-5 border-t border-slate-200 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={() => setShowPaymentModal(false)}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={handleSubmitPayment}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
            >
              Отправить на проверку
            </button>
          </div>
        </div>
      </div>
    )}

    {showDeliveryModal && (
      <div className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Сдать окончательную работу</h2>
              <p className="text-sm text-slate-600 mt-1">Выберите один из трех способов отправки работы (или все сразу).</p>
            </div>
            <button
              type="button"
              onClick={() => setShowDeliveryModal(false)}
              className="w-9 h-9 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
              aria-label="Закрыть"
            >
              <X className="w-4 h-4 mx-auto" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <label className="block text-sm text-slate-700 mb-1.5">Файлы</label>
              <input
                type="file"
                multiple
                onChange={(event) => setDeliveryFiles(selectFilesWithinLimit(event.target.files, event.currentTarget))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 file:cursor-pointer file:underline file:underline-offset-2 file:decoration-slate-500"
              />
              <p className="text-xs text-slate-500 mt-1">Максимальный размер файла: {ATTACHMENT_MAX_SIZE_MB} МБ.</p>
              {!!deliveryFiles.length && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {deliveryFiles.map((file) => (
                    <span key={`${file.name}-${file.size}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs">
                      {file.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm text-slate-700 mb-1.5">Ссылка на работу</label>
              <input
                value={deliveryLink}
                onChange={(event) => setDeliveryLink(event.target.value)}
                placeholder="https://..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 mb-1.5">Комментарий</label>
              <textarea
                value={deliveryNote}
                onChange={(event) => setDeliveryNote(event.target.value)}
                className="w-full min-h-[120px] px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none resize-y"
              />
            </div>
          </div>

          <div className="p-5 border-t border-slate-200 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={() => setShowDeliveryModal(false)}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={handleSubmitDelivery}
              disabled={!deliveryFiles.length && !deliveryLink.trim() && !deliveryNote.trim()}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Сдать заказ
            </button>
          </div>
        </div>
      </div>
    )}

    {showCancelConfirmModal && (
      <div className="fixed inset-0 z-[85] bg-slate-950/45 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-md mx-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">Подтвердить отмену</h2>
            <p className="text-sm text-slate-600 mt-1">Вы точно хотите отправить запрос на отмену заказа?</p>
          </div>
          <div className="p-5 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={() => setShowCancelConfirmModal(false)}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
            >
              Нет
            </button>
            <button
              type="button"
              onClick={handleRequestCancel}
              className="px-5 py-2.5 rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors"
            >
              Да, отправить
            </button>
          </div>
        </div>
      </div>
    )}

    {showReviewModal && (
      <div className="fixed inset-0 z-[85] bg-slate-950/70 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto flex items-center justify-center">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">Оцените сотрудничество</h2>
            <p className="text-sm text-slate-600 mt-1">Как прошла работа с {isBuyer ? 'фрилансером' : 'покупателем'}?</p>
            <p className="text-xs text-amber-600 mt-2">Оценка обязательна для продолжения работы в чате</p>
          </div>
          <div className="p-5">
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className="w-10 h-10"
                    style={{
                      color: star <= reviewRating ? '#f59e0b' : '#d1d5db',
                      fill: star <= reviewRating ? '#f59e0b' : 'none',
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="p-5 border-t border-slate-200 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={() => {
                if (!selectedOrder || !user) return;
                if (reviewRating === 0) {
                  toast.error('Выберите оценку от 1 до 5 звезд.');
                  return;
                }
                const result = addReview(selectedOrder.id, user.id, reviewRating);
                if (result.ok === false) {
                  toast.error(result.error);
                  return;
                }
                
                // Обновляем рейтинг оцениваемого пользователя
                const ratedUserId = isBuyer ? selectedConversation?.freelancerId : selectedConversation?.buyerId;
                if (ratedUserId) {
                  const ratedUserSettings = getSettings(ratedUserId);
                  const currentTotal = ratedUserSettings?.ratingTotal ?? 0;
                  const currentCount = ratedUserSettings?.ratingCount ?? 0;
                  updateSettings(ratedUserId, {
                    ratingTotal: currentTotal + reviewRating,
                    ratingCount: currentCount + 1,
                  });
                }
                
                toast.success('Спасибо за отзыв!');
                setShowReviewModal(false);
                setReviewRating(0);
              }}
              disabled={reviewRating === 0}
              className="px-5 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Отправить оценку
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
