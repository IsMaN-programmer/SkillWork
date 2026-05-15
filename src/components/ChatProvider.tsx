import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { checkModeration } from '@/lib/moderation';

export interface ChatAttachment {
  id: string;
  name: string;
  size: number;
  dataUrl?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  attachments: ChatAttachment[];
  createdAt: string;
  updatedAt?: string;
  isEdited?: boolean;
  kind?: 'user' | 'system';
}

export interface ChatTypingState {
  userId: string;
  updatedAt: string;
}

export interface ChatConversation {
  id: string;
  orderId: string;
  orderTitle: string;
  buyerId: string;
  buyerEmail: string;
  freelancerId: string;
  freelancerEmail: string;
  createdAt: string;
  lastMessageAt: string;
  blockedBy: string[];
  typing: ChatTypingState[];
}

interface EnsureConversationPayload {
  orderId: string;
  orderTitle: string;
  buyerId: string;
  buyerEmail: string;
  freelancerId: string;
  freelancerEmail: string;
}

interface SendMessagePayload {
  text: string;
  attachments: Array<Pick<ChatAttachment, 'name' | 'size' | 'dataUrl'>>;
}

type ChatActionResult = { ok: true } | { ok: false; error: string };

interface ChatContextType {
  conversations: ChatConversation[];
  messages: ChatMessage[];
  presence: Record<string, string>;
  ensureConversation: (payload: EnsureConversationPayload) => ChatConversation;
  sendMessage: (conversationId: string, senderId: string, payload: SendMessagePayload) => ChatActionResult;
  sendSystemMessage: (conversationId: string, text: string) => ChatActionResult;
  editMessage: (messageId: string, senderId: string, newText: string) => ChatActionResult;
  deleteMessage: (messageId: string, senderId: string) => ChatActionResult;
  toggleBlock: (conversationId: string, blockerId: string) => ChatActionResult;
  setTyping: (conversationId: string, userId: string, isTyping: boolean) => void;
  heartbeat: (userId: string) => void;
  removeUserChatData: (userId: string) => void;
}

const CONVERSATIONS_KEY = 'skillwork.local.chat.conversations';
const MESSAGES_KEY = 'skillwork.local.chat.messages';
const PRESENCE_KEY = 'skillwork.local.chat.presence';

const ChatContext = createContext<ChatContextType | undefined>(undefined);

function makeConversationId(orderId: string, buyerId: string, freelancerId: string): string {
  return `${orderId}:${buyerId}:${freelancerId}`;
}

function normalizeAttachment(input: Partial<ChatAttachment>): ChatAttachment | null {
  if (!input?.id || !input?.name) return null;
  return {
    id: input.id,
    name: input.name,
    size: Number(input.size) || 0,
    dataUrl: typeof input.dataUrl === 'string' ? input.dataUrl : undefined,
  };
}

function normalizeConversation(input: Partial<ChatConversation>): ChatConversation | null {
  if (!input?.id || !input?.orderId || !input?.buyerId || !input?.freelancerId) {
    return null;
  }

  const blockedBy = Array.isArray(input.blockedBy)
    ? Array.from(new Set(input.blockedBy.filter((id): id is string => typeof id === 'string' && id.length > 0)))
    : [];

  const typing = Array.isArray(input.typing)
    ? input.typing
        .filter((item) => !!item?.userId)
        .map((item) => ({
          userId: item.userId,
          updatedAt: item.updatedAt || new Date().toISOString(),
        }))
    : [];

  return {
    id: input.id,
    orderId: input.orderId,
    orderTitle: typeof input.orderTitle === 'string' && input.orderTitle ? input.orderTitle : 'Заказ',
    buyerId: input.buyerId,
    buyerEmail: typeof input.buyerEmail === 'string' && input.buyerEmail ? input.buyerEmail : 'buyer@local',
    freelancerId: input.freelancerId,
    freelancerEmail:
      typeof input.freelancerEmail === 'string' && input.freelancerEmail ? input.freelancerEmail : 'freelancer@local',
    createdAt: input.createdAt || new Date().toISOString(),
    lastMessageAt: input.lastMessageAt || input.createdAt || new Date().toISOString(),
    blockedBy,
    typing,
  };
}

function normalizeMessage(input: Partial<ChatMessage>): ChatMessage | null {
  if (!input?.id || !input?.conversationId || !input?.senderId) return null;

  const attachments = Array.isArray(input.attachments)
    ? input.attachments
        .map((file) => normalizeAttachment(file as Partial<ChatAttachment>))
        .filter((file): file is ChatAttachment => file !== null)
    : [];

  return {
    id: input.id,
    conversationId: input.conversationId,
    senderId: input.senderId,
    text: typeof input.text === 'string' ? input.text : '',
    attachments,
    createdAt: input.createdAt || new Date().toISOString(),
    updatedAt: input.updatedAt,
    isEdited: input.isEdited || false,
    kind: input.kind === 'system' ? 'system' : 'user',
  };
}

function readConversations(): ChatConversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<ChatConversation>>;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item) => normalizeConversation(item))
      .filter((item): item is ChatConversation => item !== null)
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  } catch {
    return [];
  }
}

function readMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<ChatMessage>>;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item) => normalizeMessage(item))
      .filter((item): item is ChatMessage => item !== null)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  } catch {
    return [];
  }
}

function readPresence(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PRESENCE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};

    return Object.entries(parsed).reduce<Record<string, string>>((acc, [userId, value]) => {
      if (typeof value === 'string' && value.length > 0) {
        acc[userId] = value;
      }
      return acc;
    }, {});
  } catch {
    return {};
  }
}

function writeConversations(conversations: ChatConversation[]): void {
  localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
}

function writeMessages(messages: ChatMessage[]): void {
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
}

function writePresence(presence: Record<string, string>): void {
  localStorage.setItem(PRESENCE_KEY, JSON.stringify(presence));
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [conversations, setConversations] = useState<ChatConversation[]>(() => readConversations());
  const [messages, setMessages] = useState<ChatMessage[]>(() => readMessages());
  const [presence, setPresence] = useState<Record<string, string>>(() => readPresence());



  useEffect(() => {
    writeConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    writeMessages(messages);
  }, [messages]);

  useEffect(() => {
    writePresence(presence);
  }, [presence]);

  const removeUserChatData = useCallback(
    (userId: string) => {
      const removedConversationIds = new Set(
        conversations
          .filter((conversation) => conversation.buyerId === userId || conversation.freelancerId === userId)
          .map((conversation) => conversation.id)
      );

      if (removedConversationIds.size > 0) {
        setConversations((prev) => prev.filter((conversation) => !removedConversationIds.has(conversation.id)));
        setMessages((prev) => prev.filter((message) => !removedConversationIds.has(message.conversationId)));
      }

      setPresence((prev) => {
        const { [userId]: _removed, ...rest } = prev;
        return rest;
      });
    },
    [conversations]
  );

  const ensureConversation = (payload: EnsureConversationPayload): ChatConversation => {
    const id = makeConversationId(payload.orderId, payload.buyerId, payload.freelancerId);
    const existing = conversations.find((item) => item.id === id);
    if (existing) return existing;

    const created: ChatConversation = {
      id,
      orderId: payload.orderId,
      orderTitle: payload.orderTitle,
      buyerId: payload.buyerId,
      buyerEmail: payload.buyerEmail,
      freelancerId: payload.freelancerId,
      freelancerEmail: payload.freelancerEmail,
      createdAt: new Date().toISOString(),
      lastMessageAt: new Date().toISOString(),
      blockedBy: [],
      typing: [],
    };

    setConversations((prev) => [created, ...prev]);
    return created;
  };

  const sendMessage = (conversationId: string, senderId: string, payload: SendMessagePayload): ChatActionResult => {
    const conversation = conversations.find((item) => item.id === conversationId);
    if (!conversation) return { ok: false, error: 'Диалог не найден.' };

    const isParticipant = conversation.buyerId === senderId || conversation.freelancerId === senderId;
    if (!isParticipant) return { ok: false, error: 'Нет доступа к этому диалогу.' };

    const receiverId = conversation.buyerId === senderId ? conversation.freelancerId : conversation.buyerId;
    if (conversation.blockedBy.includes(senderId)) {
      return { ok: false, error: 'Вы заблокировали пользователя. Разблокируйте его, чтобы снова писать.' };
    }
    if (conversation.blockedBy.includes(receiverId)) {
      return { ok: false, error: 'Пользователь вас заблокировал. Отправка недоступна.' };
    }

    const text = payload.text.trim();
    if (!text && payload.attachments.length === 0) {
      return { ok: false, error: 'Введите сообщение или прикрепите файл.' };
    }

    const message: ChatMessage = {
      id: crypto.randomUUID(),
      conversationId,
      senderId,
      text,
      attachments: payload.attachments.map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        dataUrl: file.dataUrl,
      })),
      createdAt: new Date().toISOString(),
      kind: 'user',
    };

    const now = new Date().toISOString();
    setMessages((prev) => [...prev, message]);
    setConversations((prev) =>
      prev
        .map((item) =>
          item.id === conversationId
            ? {
                ...item,
                lastMessageAt: now,
                typing: item.typing.filter((state) => state.userId !== senderId),
              }
            : item
        )
        .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime())
    );

    if (text) {
      void (async () => {
        try {
          const isClean = await checkModeration(text);
          
          // If explicitly flagged as UNSAFE by Gemini
          if (isClean === false) {
            console.warn('[Chat Moderation] VIOLATION FOUND! Deleting message and injecting alert.');

            // 1. Atomic atomic deletion and alert injection
            setMessages((current) => {
              const filtered = current.filter((m) => m.id !== message.id);
              const systemAlert: ChatMessage = {
                id: crypto.randomUUID(),
                conversationId,
                senderId: 'system',
                text: 'Сообщение удалено за нарушение правил (недопустимый контент).',
                attachments: [],
                createdAt: new Date().toISOString(),
                kind: 'system',
              };
              return [...filtered, systemAlert];
            });

            // 2. Update conversation timestamp
            setConversations((prev) =>
              prev.map((item) =>
                item.id === conversationId
                  ? { ...item, lastMessageAt: new Date().toISOString() }
                  : item
              )
            );
          }
        } catch (err) {
          console.error('[Chat Moderation] Error during inline check:', err);
        }
      })();
    }

    return { ok: true };
  };

  const sendSystemMessage = (conversationId: string, text: string): ChatActionResult => {
    const conversation = conversations.find((item) => item.id === conversationId);
    if (!conversation) return { ok: false, error: 'Диалог не найден.' };

    const trimmedText = text.trim();
    if (!trimmedText) {
      return { ok: false, error: 'Сообщение не может быть пустым.' };
    }

    const message: ChatMessage = {
      id: crypto.randomUUID(),
      conversationId,
      senderId: 'system',
      text: trimmedText,
      attachments: [],
      createdAt: new Date().toISOString(),
      kind: 'system',
    };

    const now = new Date().toISOString();
    setMessages((prev) => [...prev, message]);
    setConversations((prev) =>
      prev
        .map((item) =>
          item.id === conversationId
            ? {
                ...item,
                lastMessageAt: now,
              }
            : item
        )
        .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime())
    );

    return { ok: true };
  };

  const editMessage = (messageId: string, senderId: string, newText: string): ChatActionResult => {
    const message = messages.find((item) => item.id === messageId);
    if (!message) return { ok: false, error: 'Сообщение не найдено.' };

    if (message.senderId !== senderId) {
      return { ok: false, error: 'Вы можете редактировать только свои сообщения.' };
    }

    const trimmedText = newText.trim();
    if (!trimmedText) {
      return { ok: false, error: 'Сообщение не может быть пустым.' };
    }

    setMessages((prev) =>
      prev.map((item) =>
        item.id === messageId
          ? {
              ...item,
              text: trimmedText,
              updatedAt: new Date().toISOString(),
              isEdited: true,
            }
          : item
      )
    );

    return { ok: true };
  };

  const deleteMessage = (messageId: string, senderId: string): ChatActionResult => {
    const message = messages.find((item) => item.id === messageId);
    if (!message) return { ok: false, error: 'Сообщение не найдено.' };

    if (message.senderId !== senderId) {
      return { ok: false, error: 'Вы можете удалять только свои сообщения.' };
    }

    setMessages((prev) => prev.filter((item) => item.id !== messageId));

    return { ok: true };
  };

  const toggleBlock = (conversationId: string, blockerId: string): ChatActionResult => {
    const conversation = conversations.find((item) => item.id === conversationId);
    if (!conversation) return { ok: false, error: 'Диалог не найден.' };

    const isParticipant = conversation.buyerId === blockerId || conversation.freelancerId === blockerId;
    if (!isParticipant) return { ok: false, error: 'Нет доступа к этому диалогу.' };

    setConversations((prev) =>
      prev.map((item) => {
        if (item.id !== conversationId) return item;

        const blocked = item.blockedBy.includes(blockerId)
          ? item.blockedBy.filter((id) => id !== blockerId)
          : [...item.blockedBy, blockerId];

        return {
          ...item,
          blockedBy: blocked,
          typing: item.typing.filter((state) => state.userId !== blockerId),
        };
      })
    );

    return { ok: true };
  };

  const setTyping = useCallback((conversationId: string, userId: string, isTyping: boolean) => {
    setConversations((prev) => {
      let changed = false;

      const next = prev.map((item) => {
        if (item.id !== conversationId) return item;

        if (!isTyping) {
          if (!item.typing.some((state) => state.userId === userId)) {
            return item;
          }

          changed = true;
          return {
            ...item,
            typing: item.typing.filter((state) => state.userId !== userId),
          };
        }

        const existing = item.typing.find((state) => state.userId === userId);
        if (existing && Date.now() - new Date(existing.updatedAt).getTime() < 1000) {
          return item;
        }

        changed = true;
        const nextTyping = item.typing.filter((state) => state.userId !== userId);
        nextTyping.push({ userId, updatedAt: new Date().toISOString() });

        return {
          ...item,
          typing: nextTyping,
        };
      });

      return changed ? next : prev;
    });
  }, []);

  const heartbeat = useCallback((userId: string) => {
    if (!userId) return;

    setPresence((prev) => {
      const last = prev[userId];
      if (last && Date.now() - new Date(last).getTime() < 10_000) {
        return prev;
      }

      return {
        ...prev,
        [userId]: new Date().toISOString(),
      };
    });
  }, []);

  const value = useMemo(
    () => ({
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
      removeUserChatData,
    }),
    [conversations, messages, presence, removeUserChatData]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return context;
}
