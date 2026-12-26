import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Paperclip,
  Plus,
  Reply,
  Search,
  Send,
  Smile,
  Sticker,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost, tokenStore } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useAppUploadThing } from '@/lib/uploadthing';
import {
  disconnectChatSocket,
  ensureChatSocket,
  subscribeChatEvent,
} from '@/lib/chatSocket';
import { notificationFeedKey } from '../NotificationDrawer';

interface ChatUserLite {
  id: string;
  name: string;
  img?: string | null;
  role: string;
}

interface ChatMember {
  id: string;
  name: string;
  email: string;
  role: string;
  img?: string | null;
  classId?: string | null;
  className?: string | null;
  admissionNumber?: string | null;
  staffCode?: string | null;
  department?: string | null;
  statuses?: string[];
}

interface ChatParticipant {
  id: string;
  userId: string;
  role: string;
  lastReadAt?: string | null;
  lastReadMessageId?: string | null;
  user: ChatUserLite;
}

interface ChatConversation {
  id: string;
  type: string;
  title?: string | null;
  description?: string | null;
  classId?: string | null;
  class?: { id: string; name: string } | null;
  readOnlyForMembers: boolean;
  lastMessageAt?: string | null;
  lastMessagePreview?: string | null;
  createdAt: string;
  participants: ChatParticipant[];
  myRole: string;
  unreadCount: number;
}

interface ChatAttachment {
  id?: string;
  url: string;
  name: string;
  mimeType?: string | null;
  sizeBytes?: number | null;
  width?: number | null;
  height?: number | null;
  thumbnailUrl?: string | null;
}

interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  sender: ChatUserLite;
  kind: string;
  body: string;
  metadata?: Record<string, any> | null;
  replyTo?: {
    id: string;
    body: string;
    kind: string;
    sender: { id: string; name: string };
  } | null;
  attachments: ChatAttachment[];
  reactions: Array<{ emoji: string; userId: string; userName: string }>;
  mentions: Array<{ userId: string; name: string }>;
  editedAt?: string | null;
  deletedAt?: string | null;
  createdAt: string;
}

const EMOJIS = [
  '😀','😁','😂','🤣','😊','😍','🤩','😎','🤔','🙏','👍','👏','🎉','🔥','💯','❤️','💚','💙','💰','📚','📝','🎓','🏫','📣','✅','⏰','😅','😢','😡','🤝','👌','💪','✨','🌟','🎯','📌','📎','🖼️','🎵','⚽',
];

const STICKERS = [
  { id: 'graduate', emoji: '🎓', label: 'Congratulations!' },
  { id: 'books', emoji: '📚', label: 'Study time' },
  { id: 'note', emoji: '📝', label: 'Noted' },
  { id: 'fees', emoji: '💰', label: 'Fee reminder' },
  { id: 'done', emoji: '✅', label: 'Done' },
  { id: 'reminder', emoji: '⏰', label: 'Don’t forget' },
  { id: 'thanks', emoji: '🙏', label: 'Thank you' },
  { id: 'celebrate', emoji: '🎉', label: 'Well done!' },
  { id: 'school', emoji: '🏫', label: 'School news' },
  { id: 'announce', emoji: '📣', label: 'Announcement' },
];

const QUICK_REACTIONS = ['👍', '❤️', '😂', '🎉', '🙏', '👏'];

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((part) => part.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'LW';

const timeOf = (iso?: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const roleTone = (role: string) =>
  role === 'ADMIN' || role === 'OWNER'
    ? 'bg-brand-900 text-lime-accent'
    : role === 'MEMBER'
      ? 'bg-sky-100 text-sky-800'
      : role === 'TEACHER'
        ? 'bg-violet-100 text-violet-800'
        : role === 'STUDENT'
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-cream text-muted';

const conversationTitle = (conv: ChatConversation, userId?: string) => {
  if (conv.type === 'DM') {
    const other = conv.participants.find((participant) => participant.userId !== userId);
    return other?.user.name ?? conv.title ?? 'Direct message';
  }
  return conv.title || conv.class?.name || (conv.type === 'ANNOUNCEMENT' ? 'Announcements' : 'Group chat');
};

const conversationAvatar = (conv: ChatConversation, userId?: string) => {
  if (conv.type === 'DM') {
    const other = conv.participants.find((participant) => participant.userId !== userId);
    return { name: other?.user.name ?? 'DM', img: other?.user.img ?? null };
  }
  return { name: conv.title || conv.class?.name || 'Group', img: null };
};

const MessageAvatar = ({ name, img, size = 8 }: { name: string; img?: string | null; size?: number }) =>
  img ? (
    <img
      src={img}
      alt=""
      className={`h-${size} w-${size} shrink-0 rounded-full border border-line object-cover`}
      style={{ height: size * 4, width: size * 4 }}
    />
  ) : (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-brand-900 text-[10px] font-extrabold text-lime-accent"
      style={{ height: size * 4, width: size * 4 }}
    >
      {initialsOf(name)}
    </span>
  );

export const ChatDock = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [tab, setTab] = useState<'chats' | 'members'>('chats');
  const [memberSearch, setMemberSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeConversation, setActiveConversation] = useState<ChatConversation | null>(null);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  const [typingByConversation, setTypingByConversation] = useState<Record<string, Record<string, string>>>({});
  const [mentionNotice, setMentionNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingDirectId, setLoadingDirectId] = useState<string | null>(null);

  // composer state
  const [input, setInput] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<ChatAttachment[]>([]);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [mentionIds, setMentionIds] = useState<string[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [olderBusy, setOlderBusy] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupType, setGroupType] = useState('GROUP');
  const [groupClassId, setGroupClassId] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);
  const [groupMemberSearch, setGroupMemberSearch] = useState('');
  const [groupBusy, setGroupBusy] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [manageSearch, setManageSearch] = useState('');
  const [manageBusy, setManageBusy] = useState<string | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef<string | null>(null);
  const typingRef = useRef(false);
  const typingTimerRef = useRef<number | null>(null);
  activeIdRef.current = activeId;

  const conversations = useQuery({
    queryKey: ['chat-conversations', user?.id],
    queryFn: async () => (await apiGet<ChatConversation[]>('/chat/conversations')).data,
    enabled: Boolean(user),
    refetchInterval: 90_000,
    retry: false,
  });

  const canCreateGroups = !['STUDENT', 'PARENT'].includes(String(user?.role ?? ''));

  const members = useQuery({
    queryKey: ['chat-members', user?.id],
    queryFn: async () => (await apiGet<ChatMember[]>('/chat/members')).data,
    enabled: Boolean(user) && open,
    staleTime: 60_000,
    retry: false,
  });

  const classOptions = useQuery({
    queryKey: ['chat-class-options'],
    queryFn: async () =>
      (await apiGet<Array<{ id: string; name: string }>>('/classes', { limit: 200 })).data,
    enabled: Boolean(user) && canCreateGroups && groupOpen,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const currentConversation = useMemo(() => {
    const fromList = conversations.data?.find((item) => item.id === activeId);
    if (fromList) return fromList;
    if (activeConversation && activeConversation.id === activeId) return activeConversation;
    return null;
  }, [conversations.data, activeConversation, activeId]);

  const messagesQueryKey = useMemo(() => ['chat-messages', activeId], [activeId]);
  const messagesQuery = useQuery({
    queryKey: messagesQueryKey,
    queryFn: async () =>
      (
        await apiGet<{ messages: ChatMessage[]; nextCursor: string | null }>(
          `/chat/conversations/${activeId}/messages`,
          { limit: 40 },
        )
      ).data,
    enabled: Boolean(activeId),
    staleTime: 0,
    retry: false,
  });

  const messages = messagesQuery.data?.messages ?? [];
  const totalUnread = (conversations.data ?? []).reduce((sum, conv) => sum + (conv.unreadCount ?? 0), 0);

  const scrollToBottom = useCallback(() => {
    window.setTimeout(() => {
      const node = scrollRef.current;
      if (node) node.scrollTop = node.scrollHeight;
    }, 40);
  }, []);

  const markConversationRead = useCallback(
    async (conversationId: string, lastMessageId?: string | null) => {
      try {
        await apiPost(`/chat/conversations/${conversationId}/read`, {
          lastMessageId: lastMessageId ?? undefined,
        });
        qc.setQueryData<ChatConversation[]>(['chat-conversations', user?.id], (old) =>
          old?.map((conv) => (conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv)),
        );
      } catch {
        /* best effort */
      }
    },
    [qc, user?.id],
  );

  // Realtime subscription: chat messages, presence, typing, mentions and notifications.
  useEffect(() => {
    if (!user?.id) {
      disconnectChatSocket();
      return;
    }
    ensureChatSocket();
    const unsubs = [
      subscribeChatEvent('presence:snapshot', (payload: any) => {
        setOnlineIds(new Set<string>((payload?.userIds ?? []).map(String)));
      }),
      subscribeChatEvent('presence:update', (payload: any) => {
        if (!payload?.userId) return;
        setOnlineIds((prev) => {
          const next = new Set(prev);
          if (payload.online) next.add(String(payload.userId));
          else next.delete(String(payload.userId));
          return next;
        });
      }),
      subscribeChatEvent('message:new', (payload: any) => {
        const incoming = payload?.message as ChatMessage | undefined;
        const conversationId = String(payload?.conversationId ?? incoming?.conversationId ?? '');
        if (!incoming || !conversationId) return;
        qc.invalidateQueries({ queryKey: ['chat-conversations', user.id] });
        if (activeIdRef.current === conversationId) {
          qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
            ['chat-messages', conversationId],
            (old) => {
              if (!old) return old;
              if (old.messages.some((message) => message.id === incoming.id)) return old;
              return { ...old, messages: [...old.messages, incoming] };
            },
          );
          scrollToBottom();
          if (incoming.senderId !== user.id) {
            void markConversationRead(conversationId, incoming.id);
          }
        }
      }),
      subscribeChatEvent('message:updated', (payload: any) => {
        const updated = payload?.message as ChatMessage | undefined;
        if (!updated) return;
        qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
          ['chat-messages', updated.conversationId],
          (old) =>
            old
              ? {
                  ...old,
                  messages: old.messages.map((message) =>
                    message.id === updated.id ? updated : message,
                  ),
                }
              : old,
        );
        qc.invalidateQueries({ queryKey: ['chat-conversations', user.id] });
      }),
      subscribeChatEvent('conversation:new', () => {
        qc.invalidateQueries({ queryKey: ['chat-conversations', user.id] });
      }),
      subscribeChatEvent('conversation:updated', (payload: any) => {
        qc.invalidateQueries({ queryKey: ['chat-conversations', user.id] });
        if (activeIdRef.current && payload?.conversationId === activeIdRef.current) {
          qc.invalidateQueries({ queryKey: ['chat-messages', payload.conversationId] });
        }
      }),
      subscribeChatEvent('conversation:read', (payload: any) => {
        if (!payload?.conversationId || !payload?.userId) return;
        qc.setQueryData<ChatConversation[]>(['chat-conversations', user.id], (old) =>
          old?.map((conv) =>
            conv.id === payload.conversationId
              ? {
                  ...conv,
                  participants: conv.participants.map((participant) =>
                    participant.userId === payload.userId
                      ? {
                          ...participant,
                          lastReadAt: payload.lastReadAt ?? participant.lastReadAt,
                          lastReadMessageId: payload.lastReadMessageId ?? participant.lastReadMessageId,
                        }
                      : participant,
                  ),
                }
              : conv,
          ),
        );
      }),
      subscribeChatEvent('typing:update', (payload: any) => {
        const conversationId = String(payload?.conversationId ?? '');
        const userId = String(payload?.userId ?? '');
        if (!conversationId || !userId) return;
        setTypingByConversation((prev) => {
          const current = { ...(prev[conversationId] ?? {}) };
          if (payload.typing) current[userId] = String(payload.name || 'Someone');
          else delete current[userId];
          return { ...prev, [conversationId]: current };
        });
      }),
      subscribeChatEvent('mention:new', (payload: any) => {
        setMentionNotice(
          `${payload?.fromName ?? 'Someone'} mentioned you: ${String(payload?.preview ?? '').slice(0, 140)}`,
        );
        window.setTimeout(() => setMentionNotice(null), 8000);
      }),
      subscribeChatEvent('notification:new', () => {
        qc.invalidateQueries({ queryKey: notificationFeedKey(user.id) });
        qc.invalidateQueries({ queryKey: ['dashboard-notifications', user.id] });
      }),
      subscribeChatEvent('notification:updated', () => {
        qc.invalidateQueries({ queryKey: notificationFeedKey(user.id) });
        qc.invalidateQueries({ queryKey: ['dashboard-notifications', user.id] });
      }),
    ];
    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [user?.id, qc, scrollToBottom, markConversationRead]);

  useEffect(() => () => disconnectChatSocket(), []);

  useEffect(() => {
    setActiveId(null);
    setActiveConversation(null);
    setManageOpen(false);
    setOpen(false);
  }, [user?.id]);

  // Mark active conversation read whenever new messages are loaded/received.
  useEffect(() => {
    if (!activeId || !messagesQuery.data) return;
    const last = messagesQuery.data.messages[messagesQuery.data.messages.length - 1];
    void markConversationRead(activeId, last?.id ?? null);
  }, [activeId, messagesQuery.data, markConversationRead]);

  useEffect(() => {
    scrollToBottom();
  }, [activeId, messages.length, scrollToBottom]);

  useEffect(() => {
    if (!activeId) return;
    return () => {
      if (typingRef.current) {
        ensureChatSocket()?.emit('typing:stop', { conversationId: activeId });
        typingRef.current = false;
      }
    };
  }, [activeId]);

  const {
    startUpload,
    isUploading,
  } = useAppUploadThing('chatUploader' as any, {
    headers: () => {
      const token = tokenStore.get();
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
    onUploadError: (uploadError: any) =>
      setError(uploadError?.message ?? 'File upload failed'),
  } as any);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return (members.data ?? []).filter((member) => {
      if (!q) return true;
      return [member.name, member.email, member.role, member.className ?? '', member.admissionNumber ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [members.data, memberSearch]);

  const groupCandidates = useMemo(() => {
    const q = groupMemberSearch.trim().toLowerCase();
    return (members.data ?? []).filter((member) => {
      if (member.id === user?.id) return false;
      if (!q) return true;
      return [member.name, member.role, member.className ?? '', member.admissionNumber ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [members.data, groupMemberSearch, user?.id]);

  const openConversation = (conversation: ChatConversation) => {
    setActiveId(conversation.id);
    setActiveConversation(conversation);
    setOpen(true);
    setPanelCollapsed(false);
    setTab('chats');
    setManageOpen(false);
    setEditingId(null);
    setReplyingTo(null);
    setPendingAttachments([]);
    setInput('');
    setEmojiOpen(false);
    setStickerOpen(false);
    setError(null);
    qc.setQueryData<ChatConversation[]>(['chat-conversations', user?.id], (old) =>
      old?.map((conv) => (conv.id === conversation.id ? { ...conv, unreadCount: 0 } : conv)),
    );
  };

  const openDirect = async (member: ChatMember) => {
    if (!user) return;
    setLoadingDirectId(member.id);
    setError(null);
    try {
      const response = await apiPost<ChatConversation>('/chat/conversations/direct', {
        userId: member.id,
      });
      qc.invalidateQueries({ queryKey: ['chat-conversations', user.id] });
      openConversation(response.data);
    } catch (err: any) {
      setError(err?.message ?? 'Could not open direct chat');
    } finally {
      setLoadingDirectId(null);
    }
  };

  const createGroup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!groupTitle.trim()) {
      setError('Enter a name for the group.');
      return;
    }
    setGroupBusy(true);
    setError(null);
    try {
      const response = await apiPost<ChatConversation>('/chat/conversations', {
        type: groupType,
        title: groupTitle.trim(),
        description: groupDescription.trim() || undefined,
        classId: groupType === 'CLASS' && groupClassId ? groupClassId : undefined,
        memberIds: groupMemberIds,
      });
      setGroupOpen(false);
      setGroupTitle('');
      setGroupType('GROUP');
      setGroupClassId('');
      setGroupDescription('');
      setGroupMemberIds([]);
      setGroupMemberSearch('');
      qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
      openConversation(response.data);
    } catch (err: any) {
      setError(err?.message ?? 'Could not create group');
    } finally {
      setGroupBusy(false);
    }
  };

  const loadOlder = async () => {
    if (!activeId || !messagesQuery.data?.nextCursor || olderBusy) return;
    setOlderBusy(true);
    try {
      const response = await apiGet<{ messages: ChatMessage[]; nextCursor: string | null }>(
        `/chat/conversations/${activeId}/messages`,
        { limit: 40, cursor: messagesQuery.data.nextCursor },
      );
      qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
        ['chat-messages', activeId],
        (old) => ({
          messages: [...response.data.messages, ...(old?.messages ?? [])],
          nextCursor: response.data.nextCursor,
        }),
      );
    } catch (err: any) {
      setError(err?.message ?? 'Could not load older messages');
    } finally {
      setOlderBusy(false);
    }
  };

  const emitTyping = (typing: boolean) => {
    if (!activeId) return;
    if (typing === typingRef.current) return;
    typingRef.current = typing;
    ensureChatSocket()?.emit(typing ? 'typing:start' : 'typing:stop', { conversationId: activeId });
  };

  const onInputChange = (value: string) => {
    setInput(value);
    if (!activeId) return;
    if (value.trim()) {
      emitTyping(true);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => emitTyping(false), 1800);
    } else {
      emitTyping(false);
    }
  };

  const uploadChatFiles = async (files: File[]) => {
    const chosen = files.slice(0, Math.max(0, 8 - pendingAttachments.length));
    if (!chosen.length) return;
    setError(null);
    setUploading(true);
    try {
      const uploaded = await startUpload(chosen);
      const mapped = (uploaded ?? [])
        .map((file: any, index: number) => ({
          url: file?.ufsUrl ?? file?.url ?? '',
          name: chosen[index]?.name ?? file?.name ?? 'Attachment',
          mimeType: chosen[index]?.type ?? file?.type ?? '',
          sizeBytes: chosen[index]?.size ?? file?.size ?? null,
        }))
        .filter((item: ChatAttachment) => /^https?:\/\//i.test(item.url));
      setPendingAttachments((prev) => [...prev, ...mapped]);
    } catch (err: any) {
      setError(err?.message ?? 'File upload failed');
    } finally {
      setUploading(false);
    }
  };

  const sendMessage = async (opts?: {
    sticker?: (typeof STICKERS)[number];
    body?: string;
    kind?: string;
  }) => {
    if (!activeId || sending) return;
    const kind = opts?.kind ?? (opts?.sticker ? 'STICKER' : 'TEXT');
    const body = (opts?.body ?? input).trim();
    if (!body && !pendingAttachments.length) return;
    if (kind === 'STICKER' && !body) return;
    setSending(true);
    setError(null);
    try {
      const response = await apiPost<ChatMessage>(`/chat/conversations/${activeId}/messages`, {
        body: body || '📎 Attachment',
        kind,
        metadata: opts?.sticker
          ? { stickerId: opts.sticker.id, emoji: opts.sticker.emoji }
          : undefined,
        replyToId: replyingTo?.id ?? undefined,
        attachments: pendingAttachments,
        mentionIds,
      });
      qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
        ['chat-messages', activeId],
        (old) => {
          if (!old) return { messages: [response.data], nextCursor: null };
          if (old.messages.some((message) => message.id === response.data.id)) return old;
          return { ...old, messages: [...old.messages, response.data] };
        },
      );
      qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
      setInput('');
      setPendingAttachments([]);
      setReplyingTo(null);
      setMentionIds([]);
      setEmojiOpen(false);
      setStickerOpen(false);
      emitTyping(false);
      scrollToBottom();
      inputRef.current?.focus();
    } catch (err: any) {
      setError(err?.message ?? 'Could not send message');
    } finally {
      setSending(false);
    }
  };

  const addGroupMember = async (memberId: string) => {
    if (!activeId) return;
    setManageBusy(memberId);
    setError(null);
    try {
      await apiPost(`/chat/conversations/${activeId}/members`, { userId: memberId });
      await qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not add member');
    } finally {
      setManageBusy(null);
    }
  };

  const removeGroupMember = async (memberId: string) => {
    if (!activeId) return;
    if (memberId === user?.id && !window.confirm('Leave this group chat?')) return;
    setManageBusy(memberId);
    setError(null);
    try {
      await apiDelete(`/chat/conversations/${activeId}/members/${memberId}`);
      if (memberId === user?.id) {
        setActiveId(null);
        setActiveConversation(null);
        setManageOpen(false);
      }
      await qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not remove member');
    } finally {
      setManageBusy(null);
    }
  };

  const saveEdit = async (message: ChatMessage) => {
    const body = editBody.trim();
    if (!body) return;
    try {
      const response = await apiPatch<ChatMessage>(`/chat/messages/${message.id}`, { body });
      qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
        ['chat-messages', message.conversationId],
        (old) =>
          old
            ? {
                ...old,
                messages: old.messages.map((row) =>
                  row.id === message.id ? response.data : row,
                ),
              }
            : old,
      );
      setEditingId(null);
      setEditBody('');
    } catch (err: any) {
      setError(err?.message ?? 'Could not edit message');
    }
  };

  const deleteMessage = async (message: ChatMessage) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      const response = await apiDelete<ChatMessage>(`/chat/messages/${message.id}`);
      qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
        ['chat-messages', message.conversationId],
        (old) =>
          old
            ? {
                ...old,
                messages: old.messages.map((row) =>
                  row.id === message.id ? response.data : row,
                ),
              }
            : old,
      );
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete message');
    }
  };

  const reactTo = async (message: ChatMessage, emoji: string) => {
    try {
      const response = await apiPost<ChatMessage>(`/chat/messages/${message.id}/reactions`, {
        emoji,
      });
      qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
        ['chat-messages', message.conversationId],
        (old) =>
          old
            ? {
                ...old,
                messages: old.messages.map((row) =>
                  row.id === message.id ? response.data : row,
                ),
              }
            : old,
      );
    } catch (err: any) {
      setError(err?.message ?? 'Could not react');
    }
  };

  const mentionMatch = input.match(/@([^\s@]*)$/);
  const mentionCandidates = useMemo(() => {
    if (!mentionMatch) return [];
    const q = mentionMatch[1].toLowerCase();
    return (currentConversation?.participants ?? [])
      .filter(
        (participant) =>
          participant.userId !== user?.id &&
          participant.user.name.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [mentionMatch, currentConversation?.participants, user?.id]);

  const applyMention = (participant: ChatParticipant) => {
    setInput((prev) => prev.replace(/@([^\s@]*)$/, `@${participant.user.name} `));
    setMentionIds((prev) => [...new Set([...prev, participant.userId])]);
    inputRef.current?.focus();
  };

  const typingNames =
    activeId && typingByConversation[activeId]
      ? Object.values(typingByConversation[activeId]).filter(Boolean)
      : [];

  const panelVisible = open && !panelCollapsed;
  const listTitle = currentConversation
    ? conversationTitle(currentConversation, user?.id)
    : 'Chats';
  const listAvatar = currentConversation ? conversationAvatar(currentConversation, user?.id) : null;
  const canPost =
    !currentConversation?.readOnlyForMembers ||
    ['ADMIN', 'OWNER'].includes(String(user?.role ?? '')) ||
    currentConversation?.myRole === 'ADMIN';

  const otherParticipants = (currentConversation?.participants ?? []).filter(
    (participant) => participant.userId !== user?.id,
  );

  return (
    <>
      {mentionNotice && (
        <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded border border-brand-300 bg-brand-900 px-4 py-2.5 text-sm font-bold text-white shadow-xl">
          {mentionNotice}
          <button
            type="button"
            onClick={() => setMentionNotice(null)}
            className="ml-3 text-white/70 hover:text-white"
            aria-label="Dismiss mention notice"
          >
            ×
          </button>
        </div>
      )}

      {/* Chat panel (left of list panel) */}
      {activeId && (
        <section
          className="fixed inset-y-0 right-12 z-50 flex w-[min(100vw-3rem,410px)] flex-col border-l border-line bg-white shadow-2xl lg:static lg:z-auto lg:h-screen lg:w-[390px] lg:shadow-none"
          aria-label="Chat conversation"
        >
          <header className="flex items-center justify-between gap-2 border-b border-line bg-brand-900 px-3 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2">
              <MessageAvatar name={listAvatar?.name ?? 'Chat'} img={listAvatar?.img} size={8} />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">{listTitle}</p>
                <p className="truncate text-[10px] text-white/60">
                  {currentConversation?.type === 'DM'
                    ? 'Direct message'
                    : `${otherParticipants.length + 1} member(s)${currentConversation?.readOnlyForMembers ? ' · read-only announcements' : ''}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {currentConversation && currentConversation.type !== 'DM' && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setManageOpen(true);
                    setManageSearch('');
                  }}
                  title="Group members"
                  aria-label="Group members"
                  className="flex h-9 w-9 items-center justify-center rounded text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <Users size={16} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(true)}
                title="Chat list"
                aria-label="Open chat list"
                className="flex h-9 w-9 items-center justify-center rounded text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
              >
                <MessageCircle size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setManageOpen(false);
                  setActiveId(null);
                  setActiveConversation(null);
                }}
                aria-label="Close conversation"
                className="flex h-9 w-9 items-center justify-center rounded text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-cream/60 px-3 py-4">
            {messagesQuery.isPending ? (
              <div className="space-y-3">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="h-16 animate-pulse rounded bg-white" />
                ))}
              </div>
            ) : messagesQuery.isError ? (
              <div className="rounded border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                Could not load messages.{' '}
                <button
                  type="button"
                  onClick={() => void messagesQuery.refetch()}
                  className="font-bold underline"
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                {messagesQuery.data?.nextCursor && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => void loadOlder()}
                      disabled={olderBusy}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-bold text-brand-700 hover:border-brand-500 disabled:opacity-50"
                    >
                      {olderBusy ? 'Loading…' : 'Load older messages'}
                    </button>
                  </div>
                )}
                {messages.length === 0 && (
                  <p className="rounded border border-line bg-white px-4 py-6 text-center text-xs text-muted">
                    No messages yet. Say hello 👋
                  </p>
                )}
                {messages.map((message) => {
                  const mine = message.senderId === user?.id;
                  const deleted = Boolean(message.deletedAt);
                  const reactionEmojis = Object.keys(
                    message.reactions.reduce<Record<string, number>>((acc, reaction) => {
                      acc[reaction.emoji] = (acc[reaction.emoji] ?? 0) + 1;
                      return acc;
                    }, {}),
                  );
                  const allRead =
                    mine &&
                    otherParticipants.length > 0 &&
                    otherParticipants.every(
                      (participant) =>
                        participant.lastReadAt &&
                        new Date(participant.lastReadAt).getTime() >=
                          new Date(message.createdAt).getTime(),
                    );
                  return (
                    <div
                      key={message.id}
                      className={`group flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      {!mine && <MessageAvatar name={message.sender.name} img={message.sender.img} size={7} />}
                      <div className={`max-w-[86%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                        {!mine && currentConversation?.type !== 'DM' && (
                          <span className="mb-1 text-[10px] font-bold text-muted">
                            {message.sender.name}
                          </span>
                        )}
                        {message.replyTo && !deleted && (
                          <div className="mb-1 max-w-full truncate rounded border-l-2 border-brand-500 bg-white/80 px-2.5 py-1.5 text-[11px] text-muted">
                            <span className="font-bold text-ink">{message.replyTo.sender.name}: </span>
                            {message.replyTo.body.slice(0, 120)}
                          </div>
                        )}
                        <div
                          className={`relative rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                            mine
                              ? 'rounded-br-md bg-brand-900 text-white'
                              : 'rounded-bl-md border border-line bg-white text-ink'
                          } ${deleted ? 'italic opacity-70' : ''}`}
                        >
                          {editingId === message.id ? (
                            <div className="space-y-2">
                              <textarea
                                value={editBody}
                                onChange={(event) => setEditBody(event.target.value)}
                                rows={2}
                                className="w-full rounded bg-white px-2 py-1.5 text-xs text-ink outline-none"
                              />
                              <div className="flex gap-2 text-[11px] font-bold">
                                <button
                                  type="button"
                                  onClick={() => void saveEdit(message)}
                                  className="rounded bg-lime-accent px-2.5 py-1 text-brand-900"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(null);
                                    setEditBody('');
                                  }}
                                  className="rounded bg-white/15 px-2.5 py-1 text-white"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : message.kind === 'STICKER' ? (
                            <div className="text-center">
                              <div className="text-4xl leading-none">
                                {message.metadata?.emoji ?? '🎓'}
                              </div>
                              <div
                                className={`mt-1 text-xs font-bold ${mine ? 'text-white' : 'text-brand-800'}`}
                              >
                                {message.body}
                              </div>
                            </div>
                          ) : (
                            <div className="whitespace-pre-wrap break-words leading-relaxed">
                              {message.body.split(/(@[A-Za-z0-9._-]+)/g).map((part, index) =>
                                part.startsWith('@') ? (
                                  <span
                                    key={`${part}-${index}`}
                                    className={mine ? 'font-extrabold text-lime-accent' : 'font-extrabold text-brand-700'}
                                  >
                                    {part}
                                  </span>
                                ) : (
                                  <span key={`${part}-${index}`}>{part}</span>
                                ),
                              )}
                            </div>
                          )}

                          {!deleted && message.attachments.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {message.attachments.map((attachment) => {
                                const isImage =
                                  String(attachment.mimeType ?? '').startsWith('image/') ||
                                  /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(attachment.url);
                                return isImage ? (
                                  <a
                                    key={attachment.id ?? attachment.url}
                                    href={attachment.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block"
                                  >
                                    <img
                                      src={attachment.url}
                                      alt={attachment.name}
                                      className="max-h-60 max-w-full rounded-lg border border-white/20 object-cover"
                                    />
                                  </a>
                                ) : (
                                  <a
                                    key={attachment.id ?? attachment.url}
                                    href={attachment.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`flex items-center gap-2 rounded border px-2.5 py-2 text-xs font-semibold ${
                                      mine
                                        ? 'border-white/20 bg-white/10 text-white'
                                        : 'border-line bg-cream text-brand-800'
                                    }`}
                                  >
                                    <FileText size={14} className="shrink-0" />
                                    <span className="min-w-0 flex-1 truncate">{attachment.name}</span>
                                    <Download size={13} className="shrink-0" />
                                  </a>
                                );
                              })}
                            </div>
                          )}

                          {!deleted && reactionEmojis.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {reactionEmojis.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => void reactTo(message, emoji)}
                                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                                    mine ? 'bg-white/15 text-white' : 'border border-line bg-cream text-ink'
                                  }`}
                                >
                                  {emoji}{' '}
                                  {message.reactions.filter((reaction) => reaction.emoji === emoji).length}
                                </button>
                              ))}
                            </div>
                          )}

                          <div
                            className={`mt-1 flex items-center justify-end gap-1.5 text-[9px] ${
                              mine ? 'text-white/60' : 'text-muted'
                            }`}
                          >
                            {message.editedAt && !deleted && <span>edited</span>}
                            <span>{timeOf(message.createdAt)}</span>
                            {mine && !deleted && <span>{allRead ? '✓✓ Read' : '✓ Sent'}</span>}
                          </div>
                        </div>

                        {!deleted && (
                          <div
                            className={`mt-1 hidden items-center gap-1 group-hover:flex ${
                              mine ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            {QUICK_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => void reactTo(message, emoji)}
                                title={`React ${emoji}`}
                                className="rounded-full border border-line bg-white px-1.5 py-0.5 text-[11px] hover:border-brand-500"
                              >
                                {emoji}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingTo(message);
                                inputRef.current?.focus();
                              }}
                              title="Reply"
                              className="rounded-full border border-line bg-white p-1 text-muted hover:border-brand-500 hover:text-brand-700"
                            >
                              <Reply size={11} />
                            </button>
                            {mine && message.kind === 'TEXT' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(message.id);
                                  setEditBody(message.body);
                                }}
                                title="Edit"
                                className="rounded-full border border-line bg-white p-1 text-muted hover:border-brand-500 hover:text-brand-700"
                              >
                                <Edit3 size={11} />
                              </button>
                            )}
                            {(mine || ['ADMIN', 'OWNER'].includes(String(user?.role ?? ''))) && (
                              <button
                                type="button"
                                onClick={() => void deleteMessage(message)}
                                title="Delete"
                                className="rounded-full border border-line bg-white p-1 text-rose-600 hover:border-rose-300"
                              >
                                <Trash2 size={11} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
            {typingNames.length > 0 && (
              <p className="px-2 text-[11px] font-semibold italic text-muted">
                {typingNames.join(', ')} {typingNames.length === 1 ? 'is' : 'are'} typing…
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="border-t border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {error}
            </p>
          )}

          {canPost ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                void uploadChatFiles(Array.from(event.dataTransfer.files ?? []));
              }}
              className="relative border-t border-line bg-white p-2.5"
            >
              {replyingTo && (
                <div className="mb-2 flex items-start justify-between gap-2 rounded border-l-2 border-brand-500 bg-cream px-2.5 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-brand-800">Replying to {replyingTo.sender.name}</p>
                    <p className="truncate text-muted">{replyingTo.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    aria-label="Cancel reply"
                    className="text-muted hover:text-ink"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {pendingAttachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {pendingAttachments.map((attachment, index) => (
                    <span
                      key={`${attachment.url}-${index}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] font-bold text-brand-800"
                    >
                      {String(attachment.mimeType ?? '').startsWith('image/') ? (
                        <ImageIcon size={12} />
                      ) : (
                        <FileText size={12} />
                      )}
                      <span className="max-w-[130px] truncate">{attachment.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingAttachments((prev) => prev.filter((_, idx) => idx !== index))
                        }
                        aria-label={`Remove ${attachment.name}`}
                        className="text-muted hover:text-rose-700"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {mentionCandidates.length > 0 && (
                <div className="absolute bottom-full left-2 right-2 z-20 mb-1 overflow-hidden rounded border border-line bg-white shadow-lg">
                  {mentionCandidates.map((participant) => (
                    <button
                      key={participant.userId}
                      type="button"
                      onClick={() => applyMention(participant)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold hover:bg-brand-50"
                    >
                      <MessageAvatar name={participant.user.name} img={participant.user.img} size={6} />
                      <span>{participant.user.name}</span>
                      <span className="ml-auto text-[10px] text-muted">{participant.user.role}</span>
                    </button>
                  ))}
                </div>
              )}

              {emojiOpen && (
                <div className="absolute bottom-full left-2 right-2 z-20 mb-1 grid max-h-44 grid-cols-8 gap-1 overflow-y-auto rounded border border-line bg-white p-2 shadow-lg">
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        onInputChange(input + emoji);
                        inputRef.current?.focus();
                      }}
                      className="flex h-8 items-center justify-center rounded text-lg hover:bg-brand-50"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {stickerOpen && (
                <div className="absolute bottom-full left-2 right-2 z-20 mb-1 grid grid-cols-2 gap-2 rounded border border-line bg-white p-2 shadow-lg sm:grid-cols-3">
                  {STICKERS.map((sticker) => (
                    <button
                      key={sticker.id}
                      type="button"
                      onClick={() =>
                        void sendMessage({
                          sticker,
                          kind: 'STICKER',
                          body: `${sticker.emoji} ${sticker.label}`,
                        })
                      }
                      className="rounded border border-line bg-cream px-2 py-2 text-center hover:border-brand-500"
                    >
                      <span className="block text-2xl">{sticker.emoji}</span>
                      <span className="mt-1 block text-[10px] font-bold text-ink">{sticker.label}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-end gap-1.5">
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = '';
                    void uploadChatFiles(files);
                  }}
                />
                <button
                  type="button"
                  title="Attach files"
                  disabled={uploading || isUploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex h-10 w-9 shrink-0 items-center justify-center rounded border border-line text-muted hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
                >
                  <Paperclip size={16} />
                </button>
                <button
                  type="button"
                  title="Emoji"
                  onClick={() => {
                    setEmojiOpen((value) => !value);
                    setStickerOpen(false);
                  }}
                  className={`flex h-10 w-9 shrink-0 items-center justify-center rounded border ${
                    emojiOpen ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-line text-muted hover:text-brand-700'
                  }`}
                >
                  <Smile size={16} />
                </button>
                <button
                  type="button"
                  title="Stickers"
                  onClick={() => {
                    setStickerOpen((value) => !value);
                    setEmojiOpen(false);
                  }}
                  className={`flex h-10 w-9 shrink-0 items-center justify-center rounded border ${
                    stickerOpen ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-line text-muted hover:text-brand-700'
                  }`}
                >
                  <Sticker size={16} />
                </button>
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => onInputChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      void sendMessage();
                    }
                  }}
                  rows={1}
                  placeholder="Type a message… use @ to mention"
                  className="max-h-28 min-h-10 min-w-0 flex-1 resize-y rounded border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <button
                  type="submit"
                  disabled={sending || uploading || (!input.trim() && !pendingAttachments.length)}
                  aria-label="Send message"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-500 text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </div>
              <p className="mt-1 px-1 text-[10px] text-muted">
                Enter sends · Shift+Enter new line · drag files or images to attach
              </p>
            </form>
          ) : (
            <p className="border-t border-line bg-cream px-3 py-3 text-center text-xs font-semibold text-muted">
              Only school admins can post in this announcement channel.
            </p>
          )}
        </section>
      )}

      {/* Chat list / member list panel */}
      {panelVisible && (
        <section
          className={`fixed inset-y-0 right-12 z-40 flex w-[min(100vw-3rem,350px)] flex-col border-l border-line bg-white shadow-2xl lg:static lg:z-auto lg:h-screen lg:w-[330px] lg:shadow-none ${
            activeId ? 'hidden lg:flex' : 'flex'
          }`}
          aria-label="Chats and members"
        >
          <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">
                School Chat
              </p>
              <h2 className="truncate font-display text-base font-extrabold text-ink">
                {tab === 'chats' ? 'Conversations' : 'Members'}
              </h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPanelCollapsed(true)}
                title="Collapse panel"
                className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </header>

          {error && !activeId && (
            <p role="alert" className="border-b border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-1 border-b border-line bg-cream p-1.5">
            <button
              type="button"
              onClick={() => setTab('chats')}
              className={`flex min-h-9 items-center justify-center gap-1.5 rounded text-xs font-bold ${
                tab === 'chats' ? 'bg-brand-900 text-white' : 'text-muted hover:text-ink'
              }`}
            >
              <MessageCircle size={14} /> Chats
              {totalUnread > 0 && (
                <span className="rounded-full bg-lime-accent px-1.5 text-[10px] text-brand-900">
                  {totalUnread}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('members')}
              className={`flex min-h-9 items-center justify-center gap-1.5 rounded text-xs font-bold ${
                tab === 'members' ? 'bg-brand-900 text-white' : 'text-muted hover:text-ink'
              }`}
            >
              <Users size={14} /> Members
            </button>
          </div>

          {tab === 'chats' ? (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
                <span className="text-xs font-semibold text-muted">
                  {(conversations.data ?? []).length} conversation(s)
                </span>
                {canCreateGroups && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setGroupOpen(true);
                      setGroupMemberSearch('');
                    }}
                    className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-2.5 text-xs font-bold text-brand-700 hover:border-brand-500"
                  >
                    <Plus size={13} /> New group
                  </button>
                )}
              </div>
              <div className="flex-1 overflow-y-auto">
                {conversations.isPending ? (
                  <div className="space-y-3 p-4">
                    {[0, 1, 2].map((index) => (
                      <div key={index} className="h-14 animate-pulse rounded bg-brand-50" />
                    ))}
                  </div>
                ) : conversations.isError ? (
                  <div className="p-4 text-xs font-semibold text-rose-700">
                    Could not load chats.{' '}
                    <button
                      type="button"
                      onClick={() => void conversations.refetch()}
                      className="underline"
                    >
                      Retry
                    </button>
                  </div>
                ) : (conversations.data ?? []).length === 0 ? (
                  <p className="p-6 text-center text-xs leading-relaxed text-muted">
                    No conversations yet. Open the Members tab and click a member or create a group.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {(conversations.data ?? []).map((conv) => {
                      const avatar = conversationAvatar(conv, user?.id);
                      const title = conversationTitle(conv, user?.id);
                      const active = conv.id === activeId;
                      return (
                        <li key={conv.id}>
                          <button
                            type="button"
                            onClick={() => openConversation(conv)}
                            className={`flex w-full items-start gap-3 px-3 py-3 text-left transition ${
                              active ? 'bg-brand-50' : 'hover:bg-brand-50/60'
                            }`}
                          >
                            <MessageAvatar name={avatar.name} img={avatar.img} size={9} />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2">
                                <span className="truncate text-sm font-bold text-ink">{title}</span>
                                {conv.type !== 'DM' && (
                                  <span className="rounded-full bg-cream px-1.5 py-0.5 text-[9px] font-bold uppercase text-muted">
                                    {conv.type === 'ANNOUNCEMENT' ? 'Notice' : conv.type === 'CLASS' ? 'Class' : 'Group'}
                                  </span>
                                )}
                                {conv.unreadCount > 0 && (
                                  <span className="ml-auto shrink-0 rounded-full bg-brand-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                    {conv.unreadCount}
                                  </span>
                                )}
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-muted">
                                {conv.lastMessagePreview || 'No messages yet'}
                              </span>
                            </span>
                            <span className="shrink-0 text-[9px] text-muted">
                              {timeOf(conv.lastMessageAt ?? conv.createdAt)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-line p-2.5">
                <label className="relative block">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    value={memberSearch}
                    onChange={(event) => setMemberSearch(event.target.value)}
                    placeholder="Search members by name or role…"
                    className="min-h-10 w-full rounded border border-line bg-white pl-8 pr-2 text-sm outline-none focus:border-brand-500"
                  />
                </label>
              </div>
              <div className="flex-1 overflow-y-auto">
                {members.isPending ? (
                  <div className="space-y-3 p-4">
                    {[0, 1, 2, 3].map((index) => (
                      <div key={index} className="h-14 animate-pulse rounded bg-brand-50" />
                    ))}
                  </div>
                ) : members.isError ? (
                  <div className="p-4 text-xs font-semibold text-rose-700">
                    Could not load members.{' '}
                    <button type="button" onClick={() => void members.refetch()} className="underline">
                      Retry
                    </button>
                  </div>
                ) : filteredMembers.length === 0 ? (
                  <p className="p-6 text-center text-xs text-muted">No members match this search.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {filteredMembers.map((member) => {
                      const online = onlineIds.has(member.id);
                      const isSelf = member.id === user?.id;
                      return (
                        <li key={member.id}>
                          <button
                            type="button"
                            disabled={isSelf || loadingDirectId === member.id}
                            onClick={() => void openDirect(member)}
                            className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-brand-50/60 disabled:cursor-default disabled:opacity-60"
                          >
                            <span className="relative shrink-0">
                              <MessageAvatar name={member.name} img={member.img} size={9} />
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${
                                  online ? 'bg-emerald-500' : 'bg-stone-300'
                                }`}
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5">
                                <span className="truncate text-sm font-bold text-ink">
                                  {member.name}
                                  {isSelf ? ' (You)' : ''}
                                </span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${roleTone(member.role)}`}
                                >
                                  {member.role}
                                </span>
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] text-muted">
                                {member.statuses?.length
                                  ? member.statuses.join(', ')
                                  : member.className || member.department || member.email}
                              </span>
                            </span>
                            {loadingDirectId === member.id && (
                              <span className="shrink-0 text-[10px] text-muted">Opening…</span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {/* Right utility rail */}
      <aside
        className={`sticky top-0 z-50 flex h-screen w-12 shrink-0 flex-col items-center gap-2 border-l border-white/10 bg-brand-900 py-4 text-white lg:z-30 lg:w-14 ${
          !panelVisible && activeId ? 'lg:border-l' : ''
        }`}
        aria-label="School chat and members"
      >
        <button
          type="button"
          onClick={() => {
            if (open && tab === 'chats' && !panelCollapsed) {
              setPanelCollapsed(true);
            } else {
              setTab('chats');
              setOpen(true);
              setPanelCollapsed(false);
            }
          }}
          title="Chats"
          aria-label="Open chats"
          className="relative flex h-10 w-10 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white"
        >
          <MessageCircle size={19} />
          {totalUnread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-lime-accent px-1 text-[9px] font-extrabold text-brand-900">
              {totalUnread > 9 ? '9+' : totalUnread}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('members');
            setOpen(true);
            setPanelCollapsed(false);
          }}
          title="Members"
          aria-label="Open member list"
          className={`flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10 hover:text-white ${
            open && tab === 'members' ? 'bg-white/15 text-white' : 'text-white/75'
          }`}
        >
          <Users size={19} />
        </button>
        <button
          type="button"
          onClick={() => {
            setPanelCollapsed(false);
            setManageOpen(false);
            setOpen(false);
            setActiveId(null);
            setActiveConversation(null);
          }}
          title="Close chat panels"
          aria-label="Close chat panels"
          className="mt-auto flex h-9 w-9 items-center justify-center rounded-lg text-white/55 hover:bg-white/10 hover:text-white"
        >
          <ChevronLeft size={17} />
        </button>
      </aside>

      {/* Group member management */}
      {manageOpen && currentConversation && currentConversation.type !== 'DM' && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Manage group members"
        >
          <button
            type="button"
            aria-label="Close group member dialog"
            onClick={() => setManageOpen(false)}
            className="absolute inset-0 bg-brand-900/60"
          />
          <div className="relative max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h3 className="font-display text-lg font-extrabold text-ink">Group members</h3>
                <p className="text-xs text-muted">{listTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setManageOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4 p-5">
              {error && (
                <p role="alert" className="rounded border-l-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {error}
                </p>
              )}
              <section>
                <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">
                  Current members ({currentConversation.participants.length})
                </p>
                <ul className="mt-2 max-h-56 divide-y divide-line overflow-y-auto rounded border border-line">
                  {currentConversation.participants.map((participant) => (
                    <li key={participant.userId} className="flex items-center gap-2 px-3 py-2.5">
                      <MessageAvatar name={participant.user.name} img={participant.user.img} size={7} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-ink">
                          {participant.user.name}
                          {participant.userId === user?.id ? ' (You)' : ''}
                        </span>
                        <span className="block text-[10px] text-muted">
                          {participant.user.role}
                          {participant.role === 'ADMIN' ? ' · chat admin' : ''}
                        </span>
                      </span>
                      <button
                        type="button"
                        disabled={manageBusy === participant.userId}
                        onClick={() => void removeGroupMember(participant.userId)}
                        className="rounded border border-rose-200 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        {participant.userId === user?.id ? 'Leave' : 'Remove'}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">
                  Add members
                </p>
                <label className="relative mt-2 block">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={manageSearch}
                    onChange={(event) => setManageSearch(event.target.value)}
                    placeholder="Search members to add…"
                    className="min-h-10 w-full rounded border border-line pl-8 pr-3 text-sm outline-none focus:border-brand-500"
                  />
                </label>
                <ul className="mt-2 max-h-52 divide-y divide-line overflow-y-auto rounded border border-line">
                  {(members.data ?? [])
                    .filter(
                      (member) =>
                        !currentConversation.participants.some(
                          (participant) => participant.userId === member.id,
                        ) &&
                        [member.name, member.role, member.className ?? '']
                          .join(' ')
                          .toLowerCase()
                          .includes(manageSearch.trim().toLowerCase()),
                    )
                    .slice(0, 40)
                    .map((member) => (
                      <li key={member.id} className="flex items-center gap-2 px-3 py-2">
                        <MessageAvatar name={member.name} img={member.img} size={7} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-ink">{member.name}</span>
                          <span className="block truncate text-[10px] text-muted">{member.role}</span>
                        </span>
                        <button
                          type="button"
                          disabled={manageBusy === member.id}
                          onClick={() => void addGroupMember(member.id)}
                          className="rounded border border-line px-2 py-1 text-[11px] font-bold text-brand-700 hover:border-brand-500 disabled:opacity-50"
                        >
                          Add
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* New group modal */}
      {groupOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Create group chat">
          <button
            type="button"
            aria-label="Close new group dialog"
            onClick={() => setGroupOpen(false)}
            className="absolute inset-0 bg-brand-900/60"
          />
          <form
            onSubmit={createGroup}
            className="relative max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded border border-line bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h3 className="font-display text-lg font-extrabold text-ink">New group chat</h3>
                <p className="text-xs text-muted">Create a staff group, class group or read-only announcement channel.</p>
              </div>
              <button
                type="button"
                onClick={() => setGroupOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <label className="block text-sm font-semibold">
                Group name
                <input
                  value={groupTitle}
                  onChange={(event) => setGroupTitle(event.target.value)}
                  required
                  placeholder="e.g. Staff Room, JSS 1A Parents & Pupils"
                  className="mt-1.5 min-h-11 w-full rounded border border-line px-3 text-sm outline-none focus:border-brand-500"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Type
                  <select
                    value={groupType}
                    onChange={(event) => setGroupType(event.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="GROUP">Group chat</option>
                    <option value="CLASS">Class group</option>
                    <option value="ANNOUNCEMENT">Announcement channel</option>
                  </select>
                </label>
                <label className="block text-sm font-semibold">
                  Class (optional)
                  <select
                    value={groupClassId}
                    onChange={(event) => setGroupClassId(event.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="">No class</option>
                    {(classOptions.data ?? []).map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block text-sm font-semibold">
                Description (optional)
                <input
                  value={groupDescription}
                  onChange={(event) => setGroupDescription(event.target.value)}
                  placeholder="What is this chat for?"
                  className="mt-1.5 min-h-11 w-full rounded border border-line px-3 text-sm outline-none focus:border-brand-500"
                />
              </label>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">Add members ({groupMemberIds.length} selected)</span>
                  {groupMemberIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setGroupMemberIds([])}
                      className="text-xs font-bold text-brand-700 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <label className="relative mt-2 block">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={groupMemberSearch}
                    onChange={(event) => setGroupMemberSearch(event.target.value)}
                    placeholder="Search members by name or role…"
                    className="min-h-10 w-full rounded border border-line pl-8 pr-3 text-sm outline-none focus:border-brand-500"
                  />
                </label>
                <ul className="mt-2 max-h-56 divide-y divide-line overflow-y-auto rounded border border-line">
                  {groupCandidates.map((member) => {
                    const checked = groupMemberIds.includes(member.id);
                    return (
                      <li key={member.id}>
                        <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-brand-50/60">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setGroupMemberIds((prev) =>
                                prev.includes(member.id)
                                  ? prev.filter((id) => id !== member.id)
                                  : [...prev, member.id],
                              )
                            }
                            className="h-4 w-4 accent-brand-700"
                          />
                          <MessageAvatar name={member.name} img={member.img} size={7} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-ink">{member.name}</span>
                            <span className="block truncate text-[10px] text-muted">
                              {member.role}
                              {member.className ? ` · ${member.className}` : ''}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                {groupType === 'CLASS' && (
                  <p className="mt-2 text-[11px] text-muted">
                    Creating a class group automatically adds active pupils in the selected class if you pick one below.
                  </p>
                )}
              </div>
              {error && (
                <p role="alert" className="rounded border-l-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {error}
                </p>
              )}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setGroupOpen(false)}
                  className="min-h-11 flex-1 rounded border border-line text-sm font-bold text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={groupBusy}
                  className="min-h-11 flex-1 rounded bg-brand-500 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {groupBusy ? 'Creating…' : 'Create group'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
