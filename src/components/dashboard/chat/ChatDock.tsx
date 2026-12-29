import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';
import {
  ArrowDown,
  AtSign,
  Bell,
  BellOff,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  Forward,
  Loader2,
  MessageCircle,
  Mic,
  MoreVertical,
  Paperclip,
  Pin,
  PinOff,
  Plus,
  Printer,
  RefreshCw,
  Reply,
  Search,
  Send,
  Settings,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { UploadButton } from '@/lib/uploadthing';
import {
  disconnectChatSocket,
  ensureChatSocket,
  subscribeChatEvent,
} from '@/lib/chatSocket';
import { notificationFeedKey } from '../NotificationDrawer';
import { TwemojiChar, TwemojiText } from './Twemoji';
import {
  AttachmentPreviewDialog,
  attachmentKind,
  downloadAttachmentFile,
  type PreviewAttachment,
} from './AttachmentPreviewDialog';
import { UploadJobTile, type PendingUploadJob } from './UploadJobTile';
import { ChatPollCard } from './ChatPollCard';
import { ChatQuizCard } from './ChatQuizCard';
import { ChatPollBuilderDialog, type PollDraft } from './ChatPollBuilderDialog';
import { ChatQuizBuilderDialog, type QuizDraft } from './ChatQuizBuilderDialog';
import { ChatTagComposerDialog } from './ChatTagComposerDialog';
import { ChatActionTagCard, type ActionTag } from './ChatActionTagCard';
import { ChatAiMessage } from './ChatAiMessage';
import {
  LinkPreviewCard,
  LinkPreviewSkeleton,
  extractFirstLink,
  useLinkPreview,
  type LinkPreviewData,
} from './chatLinks';
import { RichText } from './richText';
import {
  TagPreviewOverlay,
  type TagPreviewAnchor,
  type TagPreviewTarget,
} from './TagPreviewOverlay';
import {
  ChatGroupSettingsDialog,
  resolveAiSettings,
  type ChatAiGroupSettings,
} from './ChatGroupSettingsDialog';

interface ChatUserLite {
  id: string;
  name: string;
  img?: string | null;
  role: string;
  isAiAssistant?: boolean;
  statusLabel?: string | null;
}

interface ChatMember {
  id: string;
  name: string;
  email: string;
  role: string;
  statusLabel?: string | null;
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
  avatarUrl?: string | null;
  createdById?: string | null;
  classId?: string | null;
  class?: { id: string; name: string } | null;
  readOnlyForMembers: boolean;
  lastMessageAt?: string | null;
  lastMessagePreview?: string | null;
  createdAt: string;
  participants: ChatParticipant[];
  myRole: string;
  unreadCount: number;
  mutedUntil?: string | null;
  pinnedAt?: string | null;
  settings?: { ai?: Partial<ChatAiGroupSettings> | null } | null;
}

interface ChatPinnedMessage {
  id: string;
  body: string;
  kind: string;
  pinnedAt?: string | null;
  pinnedById?: string | null;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    img?: string | null;
    isAiAssistant?: boolean;
  };
}

interface ChatTag {
  id: string;
  raw: string;
  action: string;
  targetUserId: string;
  targetName: string;
  targetImg?: string | null;
  targetRole?: string | null;
  studentId?: string | null;
  studentName?: string | null;
  studentImg?: string | null;
  studentClass?: string | null;
  studentAdmissionNumber?: string | null;
  subjectId?: string | null;
  subjectName?: string | null;
  classId?: string | null;
  examId?: string | null;
  questionNo?: number | null;
  href: string;
  startIndex: number;
  endIndex: number;
  openedAt?: string | null;
  openedById?: string | null;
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
    sender: { id: string; name: string; img?: string | null; statusLabel?: string | null };
  } | null;
  localStatus?: 'sending' | 'failed';
  clientNonce?: string;
  attachments: ChatAttachment[];
  reactions: Array<{ emoji: string; userId: string; userName: string }>;
  mentions: Array<{ userId: string; name: string }>;
  tags?: ChatTag[];
  pinnedAt?: string | null;
  pinnedById?: string | null;
  forwardedFrom?: {
    messageId: string;
    senderId: string;
    senderName: string;
    conversationId?: string;
    forwardedAt?: string;
  } | null;
  editedAt?: string | null;
  deletedAt?: string | null;
  createdAt: string;
}

const EMOJIS = [
  '😀','😁','😂','🤣','😊','😍','🤩','😎','🤔','🙏','👍','👏','🎉','🔥','💯','❤️','💚','💙','💰','📚','📝','🎓','🏫','📣','✅','⏰','😅','😢','😡','🤝','👌','💪','✨','🌟','🎯','📌','📎','🖼️','🎵','⚽',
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

const memberLabelOf = (user: {
  role?: string | null;
  statusLabel?: string | null;
  isAiAssistant?: boolean;
}) =>
  user.isAiAssistant ? 'AI Assistant' : user.role === 'OWNER' ? 'Owner' : user.statusLabel || '';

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

const TypingDots = ({ className = '' }: { className?: string }) => (
  <span className={`inline-flex items-center gap-0.5 ${className}`} aria-hidden="true">
    {[0, 1, 2].map((index) => (
      <motion.span
        key={index}
        className="inline-block h-1.5 w-1.5 rounded-full bg-current"
        animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, delay: index * 0.15, ease: 'easeInOut' }}
      />
    ))}
  </span>
);

const typingLabelFor = (names: string[]) => {
  const clean = [...new Set(names.filter(Boolean))];
  if (!clean.length) return '';
  if (clean.length === 1) {
    if (clean[0] === 'LearnwithuncleteeAI') return 'LearnwithuncleteeAI is thinking';
    return `${clean[0]} is typing`;
  }
  if (clean.length === 2) return `${clean[0]} and ${clean[1]} are typing`;
  return 'Several people are typing';
};

const dayKeyOf = (iso?: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const dayLabelOf = (iso?: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const key = dayKeyOf(iso);
  if (key === dayKeyOf(now.toISOString())) return 'Today';
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (key === dayKeyOf(yesterday.toISOString())) return 'Yesterday';
  return date.toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
};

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
  return { name: conv.title || conv.class?.name || 'Group', img: conv.avatarUrl ?? null };
};

const ChatMessageBody = ({
  message,
  mine,
  searchQuery,
  searchActive,
}: {
  message: ChatMessage;
  mine: boolean;
  searchQuery?: string;
  searchActive?: boolean;
}) => {
  const body = message.body ?? '';
  const tags = [...(message.tags ?? [])]
    .filter((tag) => tag.startIndex >= 0 && tag.endIndex > tag.startIndex)
    .sort((a, b) => a.startIndex - b.startIndex);
  if (!tags.length) {
    if (!body) return null;
    return (
      <div className="whitespace-pre-wrap break-words leading-relaxed">
        <RichText text={body} mine={mine} query={searchQuery} active={searchActive} />
      </div>
    );
  }
  const segments: string[] = [];
  let cursor = 0;
  for (const tag of tags) {
    const start = Math.max(cursor, Math.min(tag.startIndex, body.length));
    const end = Math.max(start, Math.min(tag.endIndex, body.length));
    if (start > cursor) segments.push(body.slice(cursor, start));
    cursor = end;
  }
  if (cursor < body.length) segments.push(body.slice(cursor));
  const remaining = segments.join('').replace(/^\s+|\s+$/g, '');
  if (!remaining) return null;
  return (
    <div className="whitespace-pre-wrap break-words leading-relaxed">
      <RichText
        text={segments.join('').trim()}
        mine={mine}
        query={searchQuery}
        active={searchActive}
      />
    </div>
  );
};

/**
 * WhatsApp-style touch gesture row.
 *  - Swipe right: slides the row, reveals a reply arrow and triggers reply on release.
 *  - Long-press: selects the message (parent shows the reaction/action bar).
 *  - Double-tap: reacts with a heart.
 * Uses raw pointer events + `touch-action: pan-y` so vertical scrolling stays
 * native and horizontal swipes are never stolen by the browser. Mouse users
 * keep text selection; right-click / double-click are handled separately.
 */
const SwipeableRow = ({
  enabled,
  focused,
  selected,
  className,
  innerProps,
  onReply,
  onLongPress,
  onDoubleTap,
  children,
}: {
  enabled: boolean;
  focused?: boolean;
  selected?: boolean;
  className: string;
  innerProps: Record<string, any>;
  onReply: () => void;
  onLongPress: () => void;
  onDoubleTap: () => void;
  children: React.ReactNode;
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    axis: 'none' | 'x' | 'y';
    moved: boolean;
    longFired: boolean;
    timer: number | null;
    offset: number;
  } | null>(null);
  const armedRef = useRef(false);
  const lastTapRef = useRef(0);
  const [armed, setArmed] = useState(false);
  const [swiping, setSwiping] = useState(false);

  useEffect(
    () => () => {
      const gesture = gestureRef.current;
      if (gesture?.timer) window.clearTimeout(gesture.timer);
    },
    [],
  );

  const paintIcon = (offset: number) => {
    const icon = iconRef.current;
    if (!icon) return;
    const progress = Math.min(1, Math.max(0, offset / 58));
    icon.style.opacity = String(progress);
    icon.style.transform = `translateY(-50%) scale(${0.7 + progress * 0.3})`;
  };

  const resetRow = (animateBack: boolean) => {
    const row = rowRef.current;
    if (row) {
      row.style.transition = animateBack
        ? 'transform 220ms cubic-bezier(0.22, 0.8, 0.2, 1)'
        : 'none';
      row.style.transform = 'translate3d(0,0,0)';
    }
    paintIcon(0);
    armedRef.current = false;
    setArmed(false);
    setSwiping(false);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' || !enabled) return;
    if (gestureRef.current) return;
    const target = event.target as HTMLElement;
    if (
      target.closest(
        'button, a, audio, video, input, textarea, select, [data-message-actions], [data-no-swipe]',
      )
    ) {
      return;
    }
    const gesture = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      axis: 'none' as 'none' | 'x' | 'y',
      moved: false,
      longFired: false,
      timer: null as number | null,
      offset: 0,
    };
    gesture.timer = window.setTimeout(() => {
      if (gesture.axis !== 'none' || gesture.moved) return;
      gesture.longFired = true;
      gesture.timer = null;
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.(10);
      onLongPress();
    }, 460);
    gestureRef.current = gesture;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId || gesture.longFired) return;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (gesture.axis === 'none') {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      if (dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        gesture.axis = 'x';
        gesture.moved = true;
        if (gesture.timer) {
          window.clearTimeout(gesture.timer);
          gesture.timer = null;
        }
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* ignore */
        }
        setSwiping(true);
      } else {
        gesture.axis = 'y';
        gesture.moved = true;
        if (gesture.timer) {
          window.clearTimeout(gesture.timer);
          gesture.timer = null;
        }
        return;
      }
    }
    if (gesture.axis !== 'x') return;
    const offset = Math.min(96, Math.max(0, dx) <= 0 ? 0 : Math.min(96, Math.pow(dx, 0.92) * 0.98));
    gesture.offset = offset;
    const row = rowRef.current;
    if (row) {
      row.style.transition = 'none';
      row.style.transform = `translate3d(${offset}px,0,0)`;
    }
    paintIcon(offset);
    const nextArmed = offset >= 58;
    if (nextArmed !== armedRef.current) {
      armedRef.current = nextArmed;
      setArmed(nextArmed);
      if (nextArmed && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate?.(6);
      }
    }
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (gesture.timer) window.clearTimeout(gesture.timer);
    gestureRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* ignore */
    }
    if (gesture.axis === 'x') {
      const trigger = !cancelled && gesture.offset >= 58;
      resetRow(true);
      if (trigger) {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.(8);
        onReply();
      }
      return;
    }
    if (cancelled || gesture.moved || gesture.longFired) {
      resetRow(false);
      return;
    }
    // A clean tap on touch → double-tap detection.
    const now = Date.now();
    if (now - lastTapRef.current < 360) {
      lastTapRef.current = 0;
      onDoubleTap();
    } else {
      lastTapRef.current = now;
    }
  };

  return (
    <div
      className={`relative -mx-2 rounded-2xl px-2 py-1 transition-colors duration-300 ${
        selected ? 'bg-[#d9fdd3]' : ''
      } ${focused ? 'lw-message-focus' : ''}`}
    >
      <span
        ref={iconRef}
        aria-hidden="true"
        className={`pointer-events-none absolute left-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border shadow-none transition-colors ${
          armed ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-muted'
        }`}
        style={{ opacity: 0, transform: 'translateY(-50%) scale(0.7)' }}
      >
        <Reply size={16} />
      </span>
      <div
        ref={rowRef}
        {...innerProps}
        className={`will-change-transform ${className} ${swiping ? 'select-none' : ''}`}
        style={{ touchAction: 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finishPointer(event, false)}
        onPointerCancel={(event) => finishPointer(event, true)}
      >
        {children}
      </div>
    </div>
  );
};

/** Audio playback with 1× / 1.5× / 2× speed toggle (message voice notes). */
const AudioAttachmentPlayer = ({
  url,
  className = '',
}: {
  url: string;
  className?: string;
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [speed, setSpeed] = useState(1);
  const cycleSpeed = () => {
    const next = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };
  return (
    <div className={`mt-1.5 flex items-center gap-2 ${className}`}>
      <audio
        ref={audioRef}
        controls
        preload="metadata"
        src={url}
        className="min-w-0 flex-1"
        onLoadedMetadata={(event) => {
          event.currentTarget.playbackRate = speed;
        }}
      />
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          cycleSpeed();
        }}
        title="Playback speed"
        aria-label={`Playback speed ${speed}x`}
        className="flex h-8 shrink-0 items-center justify-center rounded-full border border-current/25 px-2 text-[10px] font-extrabold tabular-nums hover:bg-white/10"
      >
        {speed}×
      </button>
    </div>
  );
};

/** Stored preview (from metadata) or a lazily fetched one for older messages. */
const MessageLinkPreview = ({
  message,
  mine,
}: {
  message: ChatMessage;
  mine: boolean;
}) => {
  const stored = message.metadata?.linkPreview as LinkPreviewData | undefined;
  const storedPreview =
    stored && typeof stored === 'object' && typeof stored.url === 'string' ? stored : null;
  const bodyLink = message.kind === 'TEXT' && !message.deletedAt ? extractFirstLink(message.body) : null;
  const query = useLinkPreview(!storedPreview && bodyLink ? bodyLink : null);
  const preview = storedPreview ?? query.data ?? null;
  if (!preview) return null;
  return <LinkPreviewCard preview={preview} dark={mine} className="mt-2" />;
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
  const navigate = useNavigate();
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
  const [uploadJobs, setUploadJobs] = useState<PendingUploadJob[]>([]);
  const [previewAttachment, setPreviewAttachment] = useState<PreviewAttachment | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [mentionIds, setMentionIds] = useState<string[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [olderBusy, setOlderBusy] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupType, setGroupType] = useState('GROUP');
  const [groupClassId, setGroupClassId] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupAvatarUrl, setGroupAvatarUrl] = useState('');
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);
  const [groupMemberSearch, setGroupMemberSearch] = useState('');
  const [groupBusy, setGroupBusy] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [manageSearch, setManageSearch] = useState('');
  const [manageBusy, setManageBusy] = useState<string | null>(null);
  const [pollOpen, setPollOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [builderBusy, setBuilderBusy] = useState(false);
  const [builderError, setBuilderError] = useState<string | null>(null);
  const [tagOpen, setTagOpen] = useState(false);
  const [openingTagId, setOpeningTagId] = useState<string | null>(null);
  const [menuState, setMenuState] = useState<{
    message: ChatMessage;
    x: number;
    y: number;
  } | null>(null);
  const [forwardSource, setForwardSource] = useState<ChatMessage | null>(null);
  const [forwardTargetId, setForwardTargetId] = useState('');
  const [forwardBusy, setForwardBusy] = useState(false);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [focusedMessageId, setFocusedMessageId] = useState<string | null>(null);
  const [showScrollPill, setShowScrollPill] = useState(false);
  const [newBelowCount, setNewBelowCount] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatchIds, setSearchMatchIds] = useState<string[]>([]);
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchJumping, setSearchJumping] = useState(false);
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null);
  const [jumpNotice, setJumpNotice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshDone, setRefreshDone] = useState(false);
  const [pullReady, setPullReady] = useState(false);
  const [draftLink, setDraftLink] = useState<string | null>(null);
  const [dismissedLink, setDismissedLink] = useState<string | null>(null);
  const [draftTags, setDraftTags] = useState<ChatTag[]>([]);
  const [draftTagsBusy, setDraftTagsBusy] = useState(false);
  const [tagPreview, setTagPreview] = useState<{
    target: TagPreviewTarget;
    anchor: TagPreviewAnchor;
  } | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [pinnedIndex, setPinnedIndex] = useState(0);
  const [pinsSheetOpen, setPinsSheetOpen] = useState(false);
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false);
  const [reactionDetails, setReactionDetails] = useState<ChatMessage | null>(null);
  const [chatListSearch, setChatListSearch] = useState('');
  const [chatFilter, setChatFilter] = useState<'all' | 'unread' | 'groups' | 'direct'>('all');
  const [prefsBusyId, setPrefsBusyId] = useState<string | null>(null);
  const [unreadAnchorId, setUnreadAnchorId] = useState<string | null>(null);
  const [unreadAnchorTick, setUnreadAnchorTick] = useState(0);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);
  const chatSearchRef = useRef<HTMLInputElement>(null);
  const refreshingRef = useRef(false);
  const lastAutoRefreshRef = useRef(0);
  const unreadPendingRef = useRef<number | null>(null);
  const draftTagRequestRef = useRef(0);
  const pullY = useMotionValue(0);
  const pullOpacity = useTransform(pullY, [0, 24, 70], [0, 0.5, 1]);
  const pullRotate = useTransform(pullY, [0, 70], [0, 180]);
  const activeIdRef = useRef<string | null>(null);
  const nearBottomRef = useRef(true);
  const typingTimersRef = useRef<Record<string, number>>({});
  const typingRef = useRef(false);
  const typingTimerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const discardRecordingRef = useRef(false);
  activeIdRef.current = activeId;

  const uploading = uploadJobs.some((job) => job.status === 'uploading');
  const readyAttachments = uploadJobs
    .filter((job) => job.status === 'done' && job.attachment)
    .map((job) => job.attachment!) as ChatAttachment[];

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
    nearBottomRef.current = true;
    setShowScrollPill(false);
    setNewBelowCount(0);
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
        const incomingNonce = String(incoming.metadata?.clientNonce ?? '');
        qc.invalidateQueries({ queryKey: ['chat-conversations', user.id] });
        if (activeIdRef.current === conversationId) {
          qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
            ['chat-messages', conversationId],
            (old) => {
              if (!old) return old;
              if (old.messages.some((message) => message.id === incoming.id)) return old;
              const optimisticIndex = incomingNonce
                ? old.messages.findIndex(
                    (message) =>
                      message.clientNonce === incomingNonce ||
                      String(message.metadata?.clientNonce ?? '') === incomingNonce,
                  )
                : -1;
              if (optimisticIndex >= 0) {
                const next = [...old.messages];
                next[optimisticIndex] = incoming;
                return { ...old, messages: next };
              }
              return { ...old, messages: [...old.messages, incoming] };
            },
          );
          if (incoming.senderId !== user.id && !nearBottomRef.current) {
            setShowScrollPill(true);
            setNewBelowCount((count) => count + 1);
          } else {
            scrollToBottom();
          }
          if (incoming.senderId !== user.id) {
            void markConversationRead(conversationId, incoming.id);
          }
        }
      }),
      subscribeChatEvent('message:updated', (payload: any) => {
        const updated = payload?.message as ChatMessage | undefined;
        if (!updated) return;
        const updatedNonce = String(updated.metadata?.clientNonce ?? '');
        qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
          ['chat-messages', updated.conversationId],
          (old) =>
            old
              ? {
                  ...old,
                  messages: old.messages.map((message) =>
                    message.id === updated.id ||
                    (updatedNonce &&
                      (message.clientNonce === updatedNonce ||
                        String(message.metadata?.clientNonce ?? '') === updatedNonce))
                      ? updated
                      : message,
                  ),
                }
              : old,
        );
        qc.invalidateQueries({ queryKey: ['chat-conversations', user.id] });
        qc.invalidateQueries({ queryKey: ['chat-pins', updated.conversationId] });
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
        if (!conversationId || !userId || userId === user.id) return;
        const timerKey = `${conversationId}:${userId}`;
        if (typingTimersRef.current[timerKey]) {
          window.clearTimeout(typingTimersRef.current[timerKey]);
          delete typingTimersRef.current[timerKey];
        }
        setTypingByConversation((prev) => {
          const current = { ...(prev[conversationId] ?? {}) };
          if (payload.typing) current[userId] = String(payload.name || 'Someone');
          else delete current[userId];
          return { ...prev, [conversationId]: current };
        });
        if (payload.typing) {
          const isAiThinking = String(payload.name || '') === 'LearnwithuncleteeAI';
          typingTimersRef.current[timerKey] = window.setTimeout(
            () => {
              delete typingTimersRef.current[timerKey];
              setTypingByConversation((prev) => {
                const current = { ...(prev[conversationId] ?? {}) };
                delete current[userId];
                return { ...prev, [conversationId]: current };
              });
            },
            isAiThinking ? 60_000 : 4_500,
          );
        }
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
      subscribeChatEvent('poll:updated', (payload: any) => {
        if (payload?.pollId) qc.invalidateQueries({ queryKey: ['chat-poll', String(payload.pollId)] });
      }),
      subscribeChatEvent('quiz:updated', (payload: any) => {
        if (payload?.quizId) {
          qc.invalidateQueries({ queryKey: ['chat-quiz', String(payload.quizId)] });
          qc.invalidateQueries({ queryKey: ['chat-quiz-responses', String(payload.quizId)] });
        }
      }),
    ];
    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [user?.id, qc, scrollToBottom, markConversationRead]);

  useEffect(() => () => disconnectChatSocket(), []);

  useEffect(
    () => () => {
      stopMediaTracks();
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          discardRecordingRef.current = true;
          mediaRecorderRef.current.stop();
        }
      } catch {
        /* ignore */
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    setActiveId(null);
    setActiveConversation(null);
    setManageOpen(false);
    setOpen(false);
    setMenuState(null);
    setForwardSource(null);
  }, [user?.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuState(null);
      if (!forwardBusy) setForwardSource(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [forwardBusy]);

  // Mark active conversation read whenever new messages are loaded/received.
  useEffect(() => {
    if (!activeId || !messagesQuery.data) return;
    const last = messagesQuery.data.messages[messagesQuery.data.messages.length - 1];
    void markConversationRead(activeId, last?.id ?? null);
  }, [activeId, messagesQuery.data, markConversationRead]);

  useEffect(() => {
    if (!activeId) return;
    if (nearBottomRef.current) scrollToBottom();
  }, [activeId, messages.length, scrollToBottom]);

  useEffect(() => {
    if (!jumpNotice) return;
    const timer = window.setTimeout(() => setJumpNotice(null), 2400);
    return () => window.clearTimeout(timer);
  }, [jumpNotice]);

  useEffect(() => {
    if (!activeId) return;
    return () => {
      if (typingRef.current) {
        ensureChatSocket()?.emit('typing:stop', { conversationId: activeId });
        typingRef.current = false;
      }
    };
  }, [activeId]);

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
    if (recording) stopRecording(true);
    setActiveId(conversation.id);
    setActiveConversation(conversation);
    setOpen(true);
    setPanelCollapsed(false);
    setTab('chats');
    setManageOpen(false);
    setEditingId(null);
    setReplyingTo(null);
    setMenuState(null);
    setForwardSource(null);
    setSelectedMessageId(null);
    setFocusedMessageId(null);
    setSearchOpen(false);
    setSearchQuery('');
    setSearchMatchIds([]);
    setActiveSearchId(null);
    setDraftTags([]);
    setDraftTagsBusy(false);
    setDraftLink(null);
    setDismissedLink(null);
    setTagPreview(null);
    setPinnedIndex(0);
    setPinsSheetOpen(false);
    setGroupSettingsOpen(false);
    setReactionDetails(null);
    setUnreadAnchorId(null);
    unreadPendingRef.current = conversation.unreadCount > 0 ? conversation.unreadCount : null;
    setUnreadAnchorTick((tick) => tick + 1);
    pullY.set(0);
    clearUploadJobs();
    let draft = '';
    try {
      draft = localStorage.getItem(`lwu_chat_draft_${user?.id ?? 'u'}_${conversation.id}`) ?? '';
    } catch {
      draft = '';
    }
    setInput(draft);
    nearBottomRef.current = true;
    setShowScrollPill(false);
    setNewBelowCount(0);
    setEmojiOpen(false);
    setError(null);
    window.setTimeout(() => scrollToBottom(), 40);
    qc.setQueryData<ChatConversation[]>(['chat-conversations', user?.id], (old) =>
      old?.map((conv) => (conv.id === conversation.id ? { ...conv, unreadCount: 0 } : conv)),
    );
  };

  const toggleConversationPreference = async (conv: ChatConversation, kind: 'pinned' | 'muted') => {
    if (!user || prefsBusyId === conv.id) return;
    setPrefsBusyId(conv.id);
    try {
      const isMuted = Boolean(conv.mutedUntil && new Date(conv.mutedUntil).getTime() > Date.now());
      const body = kind === 'pinned' ? { pinned: !conv.pinnedAt } : { muted: !isMuted };
      const res = await apiPatch<{ pinnedAt: string | null; mutedUntil: string | null }>(
        `/chat/conversations/${conv.id}/preferences`,
        body,
      );
      qc.setQueryData<ChatConversation[]>(['chat-conversations', user.id], (old) =>
        old?.map((row) =>
          row.id === conv.id
            ? { ...row, pinnedAt: res.data.pinnedAt, mutedUntil: res.data.mutedUntil }
            : row,
        ),
      );
      setActiveConversation((cur) =>
        cur && cur.id === conv.id
          ? { ...cur, pinnedAt: res.data.pinnedAt, mutedUntil: res.data.mutedUntil }
          : cur,
      );
      setMentionNotice(
        kind === 'pinned'
          ? body.pinned
            ? 'Chat pinned to top'
            : 'Chat unpinned'
          : (body as any).muted
            ? 'Chat muted — notifications paused'
            : 'Chat unmuted',
      );
    } catch (err: any) {
      setError(err?.message ?? 'Could not update chat preference');
    } finally {
      setPrefsBusyId(null);
    }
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
        avatarUrl: groupAvatarUrl || undefined,
        classId: groupType === 'CLASS' && groupClassId ? groupClassId : undefined,
        memberIds: groupMemberIds,
      });
      setGroupOpen(false);
      setGroupTitle('');
      setGroupType('GROUP');
      setGroupClassId('');
      setGroupDescription('');
      setGroupAvatarUrl('');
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
    try {
      const key = `lwu_chat_draft_${user?.id ?? 'u'}_${activeId}`;
      if (value.trim()) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    if (value.trim()) {
      emitTyping(true);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => emitTyping(false), 1800);
    } else {
      emitTyping(false);
    }
  };

  const updateUploadJob = (id: string, updater: (job: PendingUploadJob) => PendingUploadJob) => {
    setUploadJobs((prev) => prev.map((job) => (job.id === id ? updater(job) : job)));
  };

  const removeUploadJob = (id: string) => {
    setUploadJobs((prev) => {
      const job = prev.find((item) => item.id === id);
      if (job?.previewUrl) URL.revokeObjectURL(job.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const clearUploadJobs = () => {
    setUploadJobs((prev) => {
      for (const job of prev) {
        if (job.previewUrl) URL.revokeObjectURL(job.previewUrl);
      }
      return [];
    });
  };

  const addUploadFiles = (files: File[]) => {
    if (!files.length) return;
    setError(null);
    setUploadJobs((prev) => {
      const activeCount = prev.filter((job) => job.status !== 'error').length;
      const room = Math.max(0, 8 - activeCount);
      const chosen = files.slice(0, room);
      if (!chosen.length) {
        setError('You can attach up to 8 files at once.');
        return prev;
      }
      const nextJobs: PendingUploadJob[] = chosen.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : '',
        name: file.name || 'Attachment',
        size: file.size,
        mimeType: file.type || '',
        status: 'uploading',
        progress: 0,
      }));
      return [...prev, ...nextJobs];
    });
  };

  const stopMediaTracks = () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  };

  const startRecording = async () => {
    setError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError('Voice recording is not supported on this device.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      const mimeType = mimeCandidates.find((candidate) => MediaRecorder.isTypeSupported?.(candidate));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recordChunksRef.current = [];
      discardRecordingRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) recordChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || mimeType || 'audio/webm';
        const chunks = recordChunksRef.current;
        recordChunksRef.current = [];
        const discard = discardRecordingRef.current;
        discardRecordingRef.current = false;
        stopMediaTracks();
        setRecording(false);
        setRecordSeconds(0);
        if (discard || !chunks.length) return;
        const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunks, { type: mime });
        const file = new File([blob], `voice-note-${Date.now()}.${ext}`, { type: mime });
        addUploadFiles([file]);
      };
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => setRecordSeconds((seconds) => seconds + 1), 1000);
    } catch (err: any) {
      stopMediaTracks();
      setError(
        err?.name === 'NotAllowedError'
          ? 'Microphone permission was denied.'
          : err?.message ?? 'Could not start recording.',
      );
    }
  };

  const stopRecording = (discard = false) => {
    discardRecordingRef.current = discard;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        stopMediaTracks();
        setRecording(false);
      }
    } else {
      stopMediaTracks();
      setRecording(false);
    }
  };

  const appendMessageToCache = (message: ChatMessage) => {
    if (!activeId) return;
    qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
      ['chat-messages', activeId],
      (old) => {
        if (!old) return { messages: [message], nextCursor: null };
        if (old.messages.some((row) => row.id === message.id)) return old;
        return { ...old, messages: [...old.messages, message] };
      },
    );
    qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
    scrollToBottom();
  };

  const replaceOutgoingMessage = (nonce: string, replacement: ChatMessage) => {
    if (!activeId) return;
    qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
      ['chat-messages', activeId],
      (old) => {
        if (!old) return { messages: [replacement], nextCursor: null };
        const matchesRow = (row: ChatMessage) =>
          row.id === replacement.id ||
          Boolean(nonce) &&
            (row.clientNonce === nonce || String(row.metadata?.clientNonce ?? '') === nonce);
        let insertAt = -1;
        const next: ChatMessage[] = [];
        for (const row of old.messages) {
          if (matchesRow(row)) {
            if (insertAt === -1) insertAt = next.length;
            continue;
          }
          next.push(row);
        }
        if (insertAt === -1) next.push(replacement);
        else next.splice(insertAt, 0, replacement);
        return { ...old, messages: next };
      },
    );
  };

  const deliverMessage = async (outgoing: ChatMessage, payload: Record<string, any>) => {
    const nonce = outgoing.clientNonce ?? '';
    try {
      const response = await apiPost<ChatMessage>(
        `/chat/conversations/${outgoing.conversationId}/messages`,
        { ...payload, metadata: { ...(payload.metadata ?? {}), clientNonce: nonce } },
      );
      const delivered: ChatMessage = { ...response.data, clientNonce: nonce };
      replaceOutgoingMessage(nonce, delivered);
      qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
    } catch (err: any) {
      replaceOutgoingMessage(nonce, { ...outgoing, localStatus: 'failed' });
      setError(err?.message ?? 'Could not send message');
    }
  };

  const sendMessage = async (opts?: { body?: string }) => {
    if (!activeId || !user) return;
    if (uploadJobs.some((job) => job.status === 'uploading')) {
      setError('Wait for uploads to finish or cancel them before sending.');
      return;
    }
    const body = (opts?.body ?? input).trim();
    const failed = uploadJobs.filter((job) => job.status === 'error');
    if (failed.length) {
      setError('Remove failed uploads before sending.');
      return;
    }
    const attachments = readyAttachments;
    if (!body && !attachments.length) return;
    const hasAudio = attachments.some((attachment) => attachmentKind(attachment) === 'audio');
    const finalBody = body || (hasAudio ? '🎤 Voice note' : '📎 Attachment');
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const replySource = replyingTo;
    const mentionSnapshot = mentionIds;
    const linkPreviewSnapshot = composerLinkPreview;
    const optimisticMetadata: Record<string, any> = { clientNonce: nonce };
    if (linkPreviewSnapshot) optimisticMetadata.linkPreview = linkPreviewSnapshot;
    const senderImg =
      (user as any).img ??
      (user as any).student?.photoUrl ??
      (user as any).teacher?.photoUrl ??
      (user as any).admin?.photoUrl ??
      null;
    const optimistic: ChatMessage = {
      id: `temp-${nonce}`,
      conversationId: activeId,
      senderId: user.id,
      sender: {
        id: user.id,
        name: user.user_name,
        img: senderImg,
        role: user.role ?? 'MEMBER',
        isAiAssistant: false,
        statusLabel: user.role === 'OWNER' ? 'Owner' : '',
      },
      kind: 'TEXT',
      body: finalBody,
      metadata: optimisticMetadata,
      replyTo: replySource
        ? {
            id: replySource.id,
            body: replySource.body,
            kind: replySource.kind,
            sender: {
              id: replySource.sender.id,
              name: replySource.sender.name,
              img: replySource.sender.img ?? null,
              statusLabel: replySource.sender.statusLabel ?? '',
            },
          }
        : null,
      attachments,
      reactions: [],
      mentions: [],
      tags: [],
      localStatus: 'sending',
      clientNonce: nonce,
      editedAt: null,
      deletedAt: null,
      createdAt: new Date().toISOString(),
    };
    setError(null);
    replaceOutgoingMessage(nonce, optimistic);
    try {
      localStorage.removeItem(`lwu_chat_draft_${user.id}_${activeId}`);
    } catch {
      /* ignore */
    }
    setInput('');
    setDraftTags([]);
    setDraftLink(null);
    setDismissedLink(null);
    clearUploadJobs();
    setReplyingTo(null);
    setMentionIds([]);
    setEmojiOpen(false);
    emitTyping(false);
    scrollToBottom();
    inputRef.current?.focus();
    void deliverMessage(optimistic, {
      body: finalBody,
      kind: 'TEXT',
      replyToId: replySource?.id ?? undefined,
      attachments,
      mentionIds: mentionSnapshot,
      ...(linkPreviewSnapshot ? { metadata: { linkPreview: linkPreviewSnapshot } } : {}),
    });
  };

  const retryMessage = (message: ChatMessage) => {
    if (!message.clientNonce || message.localStatus !== 'failed') return;
    const retrying: ChatMessage = { ...message, localStatus: 'sending' };
    replaceOutgoingMessage(message.clientNonce, retrying);
    const storedPreview = message.metadata?.linkPreview;
    void deliverMessage(retrying, {
      body: message.body,
      kind: 'TEXT',
      replyToId: message.replyTo?.id ?? undefined,
      attachments: message.attachments,
      mentionIds: [],
      ...(storedPreview ? { metadata: { linkPreview: storedPreview } } : {}),
    });
  };

  /** Page backwards through history until a message id is in the cache. */
  const ensureMessageLoaded = async (messageId: string): Promise<boolean> => {
    if (!activeId) return false;
    const cacheKey = ['chat-messages', activeId] as const;
    let cached = qc.getQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(cacheKey);
    let found = Boolean(cached?.messages.some((row) => row.id === messageId));
    let cursor = cached?.nextCursor ?? null;
    let attempts = 0;
    // Allow a deeper walk when searching further back in a long thread.
    while (!found && cursor && attempts < 20) {
      attempts += 1;
      try {
        const response = await apiGet<{ messages: ChatMessage[]; nextCursor: string | null }>(
          `/chat/conversations/${activeId}/messages`,
          { limit: 40, cursor },
        );
        qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(cacheKey, (old) => {
          const existing = old?.messages ?? [];
          const known = new Set(existing.map((row) => row.id));
          const fresh = response.data.messages.filter((row) => !known.has(row.id));
          return {
            messages: [...fresh, ...existing],
            nextCursor: response.data.nextCursor,
          };
        });
        cached = {
          messages: [...response.data.messages, ...(cached?.messages ?? [])],
          nextCursor: response.data.nextCursor,
        };
        cursor = response.data.nextCursor;
        found =
          response.data.messages.some((row) => row.id === messageId) ||
          Boolean(cached.messages.some((row) => row.id === messageId));
      } catch {
        break;
      }
    }
    return found;
  };

  const jumpToMessage = async (messageId: string) => {
    if (!activeId) return;
    const found = await ensureMessageLoaded(messageId);
    if (!found) {
      setJumpNotice('That replied message is not available in loaded history.');
      return;
    }
    setSearchOpen(false);
    setSearchQuery('');
    setSearchMatchIds([]);
    setActiveSearchId(null);
    setSelectedMessageId(null);
    setFocusedMessageId(messageId);
    window.setTimeout(() => {
      document
        .querySelector<HTMLElement>(`[data-message-id="${messageId}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    window.setTimeout(() => {
      setFocusedMessageId((current) => (current === messageId ? null : current));
    }, 2800);
  };

  const jumpToPin = async (pin: ChatPinnedMessage, advance = true) => {
    if (!activeId) return;
    setPinsSheetOpen(false);
    const found = await ensureMessageLoaded(pin.id);
    if (!found) {
      setJumpNotice('That pinned message is too far back to load.');
      return;
    }
    closeSearch();
    setSelectedMessageId(null);
    setFocusedMessageId(pin.id);
    window.setTimeout(() => {
      document
        .querySelector<HTMLElement>(`[data-message-id="${pin.id}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    window.setTimeout(() => {
      setFocusedMessageId((current) => (current === pin.id ? null : current));
    }, 2800);
    if (advance && pinnedMessages.length > 1) {
      const current = pinnedMessages.findIndex((row) => row.id === pin.id);
      setPinnedIndex(((current >= 0 ? current : pinnedIndex) + 1) % pinnedMessages.length);
    }
  };

  const startReplyTo = (message: ChatMessage) => {
    setReplyingTo(message);
    setSelectedMessageId(null);
    setMenuState(null);
    window.setTimeout(() => {
      inputRef.current?.focus();
      composerRef.current?.scrollIntoView({ block: 'nearest' });
    }, 60);
  };

  /** Refresh the active conversation: latest page, merge without losing older history. */
  const refreshChat = useCallback(
    async (opts?: { fromPull?: boolean; silent?: boolean }) => {
      if (!activeId || refreshingRef.current) return;
      refreshingRef.current = true;
      setRefreshing(true);
      setRefreshDone(false);
      setError(null);
      const startedAt = Date.now();
      if (!opts?.silent) animate(pullY, 54, { duration: 0.18, ease: 'easeOut' });
      try {
        const response = await apiGet<{ messages: ChatMessage[]; nextCursor: string | null }>(
          `/chat/conversations/${activeId}/messages`,
          { limit: 40 },
        );
        const fetched = response.data.messages ?? [];
        let added = 0;
        qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
          ['chat-messages', activeId],
          (old) => {
            if (!old || !old.messages.length) {
              added = fetched.length;
              return { messages: fetched, nextCursor: response.data.nextCursor };
            }
            const byId = new Map(fetched.map((row) => [row.id, row]));
            const knownIds = new Set(old.messages.map((row) => row.id));
            const merged = old.messages.map((row) => byId.get(row.id) ?? row);
            const extras = fetched.filter((row) => !knownIds.has(row.id));
            added = extras.length;
            return { ...old, messages: [...merged, ...extras] };
          },
        );
        qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
        const last = fetched[fetched.length - 1];
        if (last) void markConversationRead(activeId, last.id);
        if (added > 0 && !nearBottomRef.current) {
          setShowScrollPill(true);
          setNewBelowCount((count) => count + added);
        }
        const elapsed = Date.now() - startedAt;
        if (!opts?.silent && elapsed < 420) {
          await new Promise((resolve) => window.setTimeout(resolve, 420 - elapsed));
        }
        if (!opts?.silent) {
          setRefreshDone(true);
          window.setTimeout(() => {
            setRefreshDone(false);
            animate(pullY, 0, { duration: 0.22, ease: 'easeInOut' });
          }, 1300);
        } else {
          animate(pullY, 0, { duration: 0.2 });
        }
        if (opts?.silent) setJumpNotice('Chat refreshed');
      } catch (err: any) {
        setError(err?.message ?? 'Could not refresh chat');
        animate(pullY, 0, { duration: 0.2 });
      } finally {
        refreshingRef.current = false;
        setRefreshing(false);
      }
    },
    [activeId, markConversationRead, pullY, qc, user?.id],
  );

  const slashCommands = useMemo(() => {
    const match = /^\/([a-z]*)$/i.exec(input.trim());
    if (!match) return [];
    const query = match[1].toLowerCase();
    const all = [
      { command: '/poll', label: 'Create a poll', adminOnly: true },
      { command: '/quiz', label: 'Create a quick quiz', adminOnly: true },
      { command: '/tag', label: 'Tag a teacher to an action', adminOnly: false },
      { command: '/summary', label: 'Ask LearnwithuncleteeAI to summarize this chat', adminOnly: false },
      { command: '/fillme', label: 'Ask LearnwithuncleteeAI to fill me in (chat summary)', adminOnly: false },
    ];
    const canManageNow = Boolean(
      currentConversation &&
        currentConversation.type !== 'DM' &&
        (['ADMIN', 'OWNER'].includes(String(user?.role ?? '')) ||
          currentConversation.myRole === 'ADMIN' ||
          currentConversation.createdById === user?.id),
    );
    return all.filter(
      (item) => (!item.adminOnly || canManageNow) && item.command.slice(1).startsWith(query),
    );
  }, [input, currentConversation, user?.role, user?.id]);

  const runSlashCommand = (command: string) => {
    if (!activeId || !user) return;
    try {
      localStorage.removeItem(`lwu_chat_draft_${user.id}_${activeId}`);
    } catch {
      /* ignore */
    }
    setInput('');
    if (command === '/poll') {
      setBuilderError(null);
      setPollOpen(true);
    } else if (command === '/quiz') {
      setBuilderError(null);
      setQuizOpen(true);
    } else if (command === '/tag') {
      setTagOpen(true);
    } else if (command === '/summary') {
      setInput('@LearnwithuncleteeAI summarize this ');
      inputRef.current?.focus();
    } else if (command === '/fillme') {
      setInput('@LearnwithuncleteeAI fill me in ');
      inputRef.current?.focus();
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

  const copyMessage = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.body);
    } catch {
      const area = document.createElement('textarea');
      area.value = message.body;
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopiedId(message.id);
    window.setTimeout(() => setCopiedId((id) => (id === message.id ? null : id)), 1500);
  };

  const openTag = async (tag: ChatTag, messageId: string) => {
    if (!activeId) return;
    setError(null);
    setOpeningTagId(tag.id);
    try {
      const response = await apiPost<{ href: string }>(`/chat/tags/${tag.id}/open`, {});
      qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null }>(
        ['chat-messages', activeId],
        (old) =>
          old
            ? {
                ...old,
                messages: old.messages.map((message) =>
                  message.id === messageId
                    ? {
                        ...message,
                        tags: (message.tags ?? []).map((item) =>
                          item.id === tag.id
                            ? {
                                ...item,
                                openedAt: new Date().toISOString(),
                                openedById: user?.id ?? null,
                              }
                            : item,
                        ),
                      }
                    : message,
                ),
              }
            : old,
      );
      navigate(response.data.href);
    } catch (err: any) {
      setError(err?.message ?? 'Could not open tag');
    } finally {
      setOpeningTagId(null);
    }
  };

  const openMessageMenu = (message: ChatMessage, x: number, y: number) => {
    const width = 220;
    const height = 440;
    const left = Math.max(8, Math.min(x, window.innerWidth - width - 8));
    const top = Math.max(8, Math.min(y, Math.max(8, window.innerHeight - height - 8)));
    setMenuState({ message, x: left, y: top });
  };

  const downloadChatAttachment = async (attachment: ChatAttachment) => {
    setError(null);
    try {
      await downloadAttachmentFile(attachment.url, attachment.name);
    } catch {
      setError('Could not download this attachment');
    }
  };

  const printMessage = (message: ChatMessage) => {
    const escapeHtml = (value: string) =>
      value.replace(/[&<>"']/g, (char) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] as string),
      );
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed';
    frame.style.right = '0';
    frame.style.bottom = '0';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    document.body.appendChild(frame);
    const doc = frame.contentWindow?.document;
    if (!doc) {
      frame.remove();
      return;
    }
    const attachments = (message.attachments ?? [])
      .map((attachment) => `<li>${escapeHtml(attachment.name)}</li>`)
      .join('');
    doc.open();
    doc.write(`<!doctype html><html><head><title>Print chat message</title><style>
      body{font-family:Arial,sans-serif;color:#15221a;padding:28px;line-height:1.55}
      h1{font-size:16px;margin:0 0 4px} .meta{color:#637067;font-size:11px;margin-bottom:18px}
      .body{white-space:pre-wrap;font-size:13px;border:1px solid #dde9e1;border-radius:10px;padding:14px}
      ul{font-size:12px;color:#374151} img{max-width:100%;max-height:420px;border-radius:8px;margin-top:10px}
    </style></head><body>
      <h1>${escapeHtml(message.sender?.name ?? 'Member')}</h1>
      <div class="meta">${escapeHtml(new Date(message.createdAt).toLocaleString())}</div>
      <div class="body">${escapeHtml(message.body ?? '')}</div>
      ${attachments ? `<ul>${attachments}</ul>` : ''}
      ${(message.attachments ?? [])
        .filter((att) => attachmentKind(att) === 'image')
        .map((att) => `<img src="${escapeHtml(att.url)}" alt="${escapeHtml(att.name)}" />`)
        .join('')}
    </body></html>`);
    doc.close();
    const cleanup = () => window.setTimeout(() => frame.remove(), 500);
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    cleanup();
  };

  const pinMessage = async (message: ChatMessage) => {
    setMenuState(null);
    setError(null);
    try {
      const response = await apiPost<ChatMessage>(`/chat/messages/${message.id}/pin`, {
        pinned: !message.pinnedAt,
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
      qc.invalidateQueries({ queryKey: ['chat-pins', message.conversationId] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not update pin');
    }
  };

  const submitForward = async () => {
    if (!forwardSource || !forwardTargetId) return;
    setForwardBusy(true);
    setError(null);
    try {
      await apiPost<ChatMessage>(`/chat/messages/${forwardSource.id}/forward`, {
        conversationId: forwardTargetId,
      });
      const target = (conversations.data ?? []).find((conv) => conv.id === forwardTargetId);
      setMentionNotice(`Message forwarded to ${target ? conversationTitle(target, user?.id) : 'chat'}`);
      window.setTimeout(() => setMentionNotice(null), 3000);
      setForwardSource(null);
      setForwardTargetId('');
      await qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not forward message');
    } finally {
      setForwardBusy(false);
    }
  };

  const saveGroupAvatar = async (url: string | null) => {
    if (!activeId) return;
    setManageBusy('avatar');
    setError(null);
    try {
      await apiPatch(`/chat/conversations/${activeId}`, { avatarUrl: url ?? '' });
      await qc.invalidateQueries({ queryKey: ['chat-conversations', user?.id] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not update group photo');
    } finally {
      setManageBusy(null);
    }
  };

  const createPoll = async (draft: PollDraft) => {
    if (!activeId) return;
    setBuilderBusy(true);
    setBuilderError(null);
    try {
      const response = await apiPost<{ message: ChatMessage }>(
        `/chat/conversations/${activeId}/polls`,
        draft,
      );
      appendMessageToCache(response.data.message);
      setPollOpen(false);
    } catch (err: any) {
      setBuilderError(err?.message ?? 'Could not create poll');
    } finally {
      setBuilderBusy(false);
    }
  };

  const createQuiz = async (draft: QuizDraft) => {
    if (!activeId) return;
    setBuilderBusy(true);
    setBuilderError(null);
    try {
      const response = await apiPost<{ message: ChatMessage }>(
        `/chat/conversations/${activeId}/quizzes`,
        draft,
      );
      appendMessageToCache(response.data.message);
      setQuizOpen(false);
    } catch (err: any) {
      setBuilderError(err?.message ?? 'Could not create quiz');
    } finally {
      setBuilderBusy(false);
    }
  };

  const mentionMatch = input.match(/(^|\s)@([^\s@]*)$/);
  const mentionCandidates = useMemo(() => {
    if (!mentionMatch) return [];
    const q = mentionMatch[2].toLowerCase();
    return (currentConversation?.participants ?? [])
      .filter(
        (participant) =>
          participant.userId !== user?.id &&
          participant.user.name.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [mentionMatch, currentConversation?.participants, user?.id]);

  const applyMention = (participant: ChatParticipant) => {
    setInput((prev) =>
      prev.replace(/(^|\s)@([^\s@]*)$/, (_match, lead: string) => `${lead}@${participant.user.name} `),
    );
    setMentionIds((prev) => [...new Set([...prev, participant.userId])]);
    inputRef.current?.focus();
  };

  const specialMentionOptions = useMemo(() => {
    if (!mentionMatch) return [] as Array<{ id: 'all' | 'teachers' | 'admins'; label: string; hint: string }>;
    const q = mentionMatch[2].toLowerCase();
    const all: Array<{ id: 'all' | 'teachers' | 'admins'; label: string; hint: string }> = [
      { id: 'all', label: '@all', hint: 'Notify everyone in this chat' },
      { id: 'teachers', label: '@teachers', hint: 'Notify teachers in this chat' },
      { id: 'admins', label: '@admins', hint: 'Notify admins in this chat' },
    ];
    return all.filter((item) => item.id.startsWith(q));
  }, [mentionMatch]);

  const applySpecialMention = (kind: 'all' | 'teachers' | 'admins') => {
    const pool = (currentConversation?.participants ?? []).filter((participant) => {
      if (participant.userId === user?.id || participant.user.isAiAssistant) return false;
      const role = String(participant.user.role ?? '').toUpperCase();
      if (kind === 'teachers') return role === 'TEACHER';
      if (kind === 'admins') return role === 'ADMIN' || role === 'OWNER';
      return true;
    });
    const ids = pool.map((participant) => participant.userId);
    if (!ids.length) {
      setJumpNotice(
        kind === 'teachers'
          ? 'No teachers in this chat yet.'
          : kind === 'admins'
            ? 'No admins in this chat yet.'
            : 'No one else to mention.',
      );
      return;
    }
    setInput((prev) => prev.replace(/(^|\s)@([^\s@]*)$/, (_m, lead: string) => `${lead}@${kind} `));
    setMentionIds((prev) => [...new Set([...prev, ...ids])]);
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
  const canManageCurrent = Boolean(
    currentConversation &&
      currentConversation.type !== 'DM' &&
      (['ADMIN', 'OWNER'].includes(String(user?.role ?? '')) ||
        currentConversation.myRole === 'ADMIN' ||
        currentConversation.createdById === user?.id),
  );
  const canTagActions = Boolean(
    currentConversation &&
      currentConversation.type !== 'DM' &&
      ['ADMIN', 'OWNER', 'TEACHER', 'MEMBER'].includes(String(user?.role ?? '')),
  );

  const canPinMessages =
    ['ADMIN', 'OWNER'].includes(String(user?.role ?? '')) ||
    currentConversation?.myRole === 'ADMIN' ||
    currentConversation?.createdById === user?.id;

  const otherParticipants = (currentConversation?.participants ?? []).filter(
    (participant) => participant.userId !== user?.id,
  );
  const otherHumanParticipants = otherParticipants.filter(
    (participant) => !participant.user.isAiAssistant,
  );
  const hasAiAssistant = otherParticipants.some((participant) => participant.user.isAiAssistant);
  const aiSettings = resolveAiSettings(currentConversation?.settings?.ai);
  const pinsQuery = useQuery({
    queryKey: ['chat-pins', activeId],
    queryFn: async () =>
      (await apiGet<{ pins: ChatPinnedMessage[] }>(`/chat/conversations/${activeId}/pins`)).data.pins,
    enabled: Boolean(activeId),
    staleTime: 10_000,
    retry: false,
  });
  const pinnedMessages = pinsQuery.data ?? [];
  const currentPin = pinnedMessages.length
    ? pinnedMessages[Math.min(pinnedIndex, pinnedMessages.length - 1)]
    : null;
  const typingText = typingLabelFor(typingNames);
  const canDraftTags = Boolean(
    activeId &&
      currentConversation &&
      currentConversation.type !== 'DM' &&
      ['ADMIN', 'OWNER', 'TEACHER', 'MEMBER'].includes(String(user?.role ?? '')),
  );
  const searchTrimmed = searchQuery.trim();
  const searchIndex = activeSearchId ? searchMatchIds.indexOf(activeSearchId) : -1;
  const selectedMessage = selectedMessageId
    ? messages.find((message) => message.id === selectedMessageId) ?? null
    : null;
  const mobileKeyboardOpen = keyboardHeight > 60;

  const visibleConversations = useMemo(() => {
    const q = chatListSearch.trim().toLowerCase();
    const list = (conversations.data ?? []).filter((conv) => {
      if (chatFilter === 'unread' && !(conv.unreadCount > 0)) return false;
      if (chatFilter === 'groups' && conv.type === 'DM') return false;
      if (chatFilter === 'direct' && conv.type !== 'DM') return false;
      if (q) {
        const title = conversationTitle(conv, user?.id).toLowerCase();
        const preview = (conv.lastMessagePreview ?? '').toLowerCase();
        if (!title.includes(q) && !preview.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const ap = a.pinnedAt ? new Date(a.pinnedAt).getTime() : 0;
      const bp = b.pinnedAt ? new Date(b.pinnedAt).getTime() : 0;
      if (ap !== bp) return bp - ap;
      return (
        new Date(b.lastMessageAt ?? b.createdAt).getTime() -
        new Date(a.lastMessageAt ?? a.createdAt).getTime()
      );
    });
  }, [conversations.data, chatFilter, chatListSearch, user?.id]);

  useEffect(() => {
    setPinnedIndex((index) =>
      pinnedMessages.length ? Math.min(index, pinnedMessages.length - 1) : 0,
    );
  }, [pinnedMessages.length]);

  // Unread divider: remember where the new messages started when opening a chat.
  useEffect(() => {
    if (unreadPendingRef.current === null || !messages.length) return;
    const pending = unreadPendingRef.current;
    unreadPendingRef.current = null;
    const index = Math.max(0, messages.length - pending);
    setUnreadAnchorId(messages[index]?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, activeId, unreadAnchorTick]);

  // Keyboard shortcut: Ctrl/Cmd+K focuses the chat search box.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setTab('chats');
        setOpen(true);
        setPanelCollapsed(false);
        window.setTimeout(() => chatSearchRef.current?.focus(), 80);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ── Composer preview: link card ─────────────────────────────────────────
  useEffect(() => {
    const next = extractFirstLink(input);
    if (!next) {
      setDraftLink(null);
      return;
    }
    if (next === draftLink) return;
    const timer = window.setTimeout(() => {
      setDraftLink(next);
      setDismissedLink((current) => (current === next ? current : null));
    }, 450);
    return () => window.clearTimeout(timer);
  }, [input, draftLink]);

  const linkPreviewQuery = useLinkPreview(draftLink);
  const showComposerLinkPreview = Boolean(draftLink && dismissedLink !== draftLink);
  const composerLinkPreview = showComposerLinkPreview ? linkPreviewQuery.data ?? null : null;

  // ── Composer preview: resolved action tags (dry run) ────────────────────
  useEffect(() => {
    if (!activeId || !canDraftTags || !/@[^@\s][^@]*@/.test(input)) {
      draftTagRequestRef.current += 1;
      setDraftTags([]);
      setDraftTagsBusy(false);
      return;
    }
    const requestId = ++draftTagRequestRef.current;
    setDraftTagsBusy(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiPost<{ tags: ChatTag[] }>(
          `/chat/conversations/${activeId}/tags/preview`,
          { body: input },
        );
        if (requestId !== draftTagRequestRef.current) return;
        setDraftTags(res.data?.tags ?? []);
      } catch {
        if (requestId === draftTagRequestRef.current) setDraftTags([]);
      } finally {
        if (requestId === draftTagRequestRef.current) setDraftTagsBusy(false);
      }
    }, 420);
    return () => window.clearTimeout(timer);
  }, [input, activeId, canDraftTags]);

  useEffect(() => {
    setDraftTags([]);
    setDraftTagsBusy(false);
    setDraftLink(null);
    setDismissedLink(null);
  }, [activeId]);

  // ── In-chat search: backend ids + inline highlights ─────────────────────
  useEffect(() => {
    if (!searchOpen || !activeId) {
      setSearchMatchIds([]);
      setSearchBusy(false);
      setActiveSearchId(null);
      return;
    }
    if (searchQuery.trim().length < 2) {
      setSearchMatchIds([]);
      setSearchBusy(false);
      setActiveSearchId(null);
      return;
    }
    let cancelled = false;
    setSearchBusy(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiGet<{ query: string; matches: Array<{ messageId: string }> }>(
          `/chat/conversations/${activeId}/search`,
          { q: searchQuery.trim() },
        );
        if (cancelled) return;
        const ids = (res.data?.matches ?? []).map((match) => match.messageId);
        setSearchMatchIds(ids);
        setActiveSearchId((current) =>
          current && ids.includes(current) ? current : ids[ids.length - 1] ?? null,
        );
      } catch {
        if (!cancelled) {
          setSearchMatchIds([]);
          setActiveSearchId(null);
        }
      } finally {
        if (!cancelled) setSearchBusy(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchOpen, searchQuery, activeId]);

  useEffect(() => {
    if (!searchOpen || !activeSearchId || !activeId) return;
    const cached = qc.getQueryData<{ messages: ChatMessage[] }>(['chat-messages', activeId]);
    if (cached?.messages.some((row) => row.id === activeSearchId)) return;
    let cancelled = false;
    setSearchJumping(true);
    void ensureMessageLoaded(activeSearchId).then(() => {
      if (!cancelled) setSearchJumping(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSearchId, searchOpen, activeId, messages.length]);

  useEffect(() => {
    if (!searchOpen || !activeSearchId) return;
    const timer = window.setTimeout(() => {
      const root = scrollRef.current;
      if (!root) return;
      const node = root.querySelector<HTMLElement>('[data-search-match="current"]');
      if (node) node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else
        root
          .querySelector<HTMLElement>(`[data-message-id="${activeSearchId}"]`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 140);
    return () => window.clearTimeout(timer);
  }, [activeSearchId, searchOpen, searchMatchIds, searchQuery, messages.length]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchMatchIds([]);
    setActiveSearchId(null);
    setSearchJumping(false);
  };

  const goToSearchMatch = async (direction: 1 | -1) => {
    if (!searchMatchIds.length || !activeId || searchJumping) return;
    const currentIndex = activeSearchId
      ? searchMatchIds.indexOf(activeSearchId)
      : direction > 0
        ? -1
        : 0;
    const nextIndex = (currentIndex + direction + searchMatchIds.length) % searchMatchIds.length;
    const targetId = searchMatchIds[nextIndex];
    setSelectedMessageId(null);
    setActiveSearchId(targetId);
    setFocusedMessageId(targetId);
    window.setTimeout(() => {
      setFocusedMessageId((current) => (current === targetId ? null : current));
    }, 2800);
    const cached = qc.getQueryData<{ messages: ChatMessage[] }>(['chat-messages', activeId]);
    if (!cached?.messages.some((row) => row.id === targetId)) {
      setSearchJumping(true);
      const found = await ensureMessageLoaded(targetId);
      setSearchJumping(false);
      if (!found) {
        setJumpNotice('That search match is too far back to load.');
        return;
      }
    }
    window.setTimeout(() => {
      scrollRef.current
        ?.querySelector<HTMLElement>('[data-search-match="current"]')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
  };

  // ── Pull-to-refresh (touch) ─────────────────────────────────────────────
  const refreshChatRef = useRef(refreshChat);
  refreshChatRef.current = refreshChat;

  useEffect(() => {
    const node = scrollRef.current;
    if (!node || !activeId) return;
    let pulling = false;
    let axis: 'none' | 'x' | 'y' = 'none';
    let start: { x: number; y: number } | null = null;
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1 || refreshingRef.current) {
        pulling = false;
        return;
      }
      if (node.scrollTop > 0) {
        pulling = false;
        start = null;
        return;
      }
      pulling = true;
      axis = 'none';
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };
    const onMove = (event: TouchEvent) => {
      if (!pulling || !start || event.touches.length !== 1) return;
      const dx = event.touches[0].clientX - start.x;
      const dy = event.touches[0].clientY - start.y;
      if (axis === 'none') {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (axis === 'x') {
          pulling = false;
          return;
        }
      }
      if (axis !== 'y') return;
      if (node.scrollTop > 0 || dy <= 0) {
        if (pullY.get() !== 0) pullY.set(0);
        setPullReady(false);
        return;
      }
      if (event.cancelable) event.preventDefault();
      const damped = Math.min(92, Math.pow(dy, 0.85) * 2.1);
      pullY.set(damped);
      const ready = damped >= 54;
      setPullReady((current) => (current === ready ? current : ready));
    };
    const finish = () => {
      if (!pulling) return;
      pulling = false;
      start = null;
      const armed = pullY.get() >= 54;
      setPullReady(false);
      if (armed) void refreshChatRef.current({ fromPull: true });
      else animate(pullY, 0, { duration: 0.2 });
    };
    node.addEventListener('touchstart', onStart, { passive: true });
    node.addEventListener('touchmove', onMove, { passive: false });
    node.addEventListener('touchend', finish);
    node.addEventListener('touchcancel', finish);
    return () => {
      node.removeEventListener('touchstart', onStart);
      node.removeEventListener('touchmove', onMove);
      node.removeEventListener('touchend', finish);
      node.removeEventListener('touchcancel', finish);
    };
  }, [activeId, pullY]);

  // Auto-refresh when the tab regains focus / network reconnects.
  useEffect(() => {
    if (!activeId) return;
    const maybeRefresh = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastAutoRefreshRef.current < 15_000) return;
      lastAutoRefreshRef.current = Date.now();
      void refreshChatRef.current({ silent: true });
    };
    window.addEventListener('focus', maybeRefresh);
    window.addEventListener('online', maybeRefresh);
    document.addEventListener('visibilitychange', maybeRefresh);
    return () => {
      window.removeEventListener('focus', maybeRefresh);
      window.removeEventListener('online', maybeRefresh);
      document.removeEventListener('visibilitychange', maybeRefresh);
    };
  }, [activeId]);

  // Mobile keyboard tracking: the chat panel always spans the full viewport
  // (white background covers everything behind the keyboard); when the
  // keyboard opens we pad the panel bottom by the keyboard height so the
  // header/composer sit flush on top of the keyboard — no gap, no peek-through.
  useEffect(() => {
    if (!activeId) return;
    const vv = window.visualViewport;
    const timers: number[] = [];
    const measure = () => {
      if (window.innerWidth >= 1024) {
        setKeyboardHeight(0);
        return;
      }
      const raw = vv ? window.innerHeight - vv.height - vv.offsetTop : 0;
      const next =
        raw > 60 ? Math.min(Math.round(raw), Math.round(window.innerHeight * 0.65)) : 0;
      setKeyboardHeight((prev) => (prev === next ? prev : next));
      if (next > 0 && nearBottomRef.current) {
        window.setTimeout(() => {
          const node = scrollRef.current;
          if (node) node.scrollTop = node.scrollHeight;
        }, 80);
      }
    };
    const syncSoon = () => {
      measure();
      for (const delay of [50, 180, 360]) {
        timers.push(window.setTimeout(measure, delay));
      }
    };
    const onFocusSync = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('form, textarea, input')) return;
      syncSoon();
    };
    const onResize = () => measure();
    measure();
    vv?.addEventListener('resize', onResize);
    vv?.addEventListener('scroll', onResize);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    document.addEventListener('focusin', onFocusSync);
    document.addEventListener('focusout', onFocusSync);
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
      vv?.removeEventListener('resize', onResize);
      vv?.removeEventListener('scroll', onResize);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('focusin', onFocusSync);
      document.removeEventListener('focusout', onFocusSync);
    };
  }, [activeId]);

  const openTagPreview = (tag: ChatTag, anchorEl: HTMLElement) => {
    if (!activeId) return;
    const rect = anchorEl.getBoundingClientRect();
    const anchor: TagPreviewAnchor = {
      top: rect.top,
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    };
    if (tag.id && !tag.id.startsWith('draft-')) {
      setTagPreview({ target: { kind: 'saved', tagId: tag.id }, anchor });
    } else {
      setTagPreview({
        target: {
          kind: 'draft',
          action: tag.action,
          targetUserId: tag.targetUserId,
          studentId: tag.studentId ?? null,
          subjectId: tag.subjectId ?? null,
          classId: tag.classId ?? null,
          examId: tag.examId ?? null,
          questionNo: tag.questionNo ?? null,
        },
        anchor,
      });
    }
    setSelectedMessageId(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {(mentionNotice || jumpNotice) && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="fixed bottom-5 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-brand-900 px-4 py-2.5 text-sm font-bold text-white"
          >
            {mentionNotice || jumpNotice}
            {mentionNotice && (
              <button
                type="button"
                onClick={() => setMentionNotice(null)}
                className="text-white/70 hover:text-white"
                aria-label="Dismiss mention notice"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat panel (left of list panel) */}
      {activeId && (
        <section
          className="fixed inset-y-0 right-0 z-[60] flex min-h-0 w-full flex-col border-l border-line bg-white lg:relative lg:inset-auto lg:z-auto lg:h-full lg:w-[clamp(430px,38vw,620px)] lg:shrink-0"
          style={
            keyboardHeight > 0 && typeof window !== 'undefined' && window.innerWidth < 1024
              ? { paddingBottom: keyboardHeight }
              : undefined
          }
          aria-label="Chat conversation"
        >
          <header className="flex items-center justify-between gap-2 border-b border-line bg-brand-900 px-2.5 py-2.5 text-white sm:px-3 sm:py-3">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  closeSearch();
                  setManageOpen(false);
                  setActiveId(null);
                  setActiveConversation(null);
                }}
                aria-label="Back to chats"
                title="Back to chats"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white lg:hidden"
              >
                <ChevronLeft size={19} />
              </button>
              <MessageAvatar name={listAvatar?.name ?? 'Chat'} img={listAvatar?.img} size={8} />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">{listTitle}</p>
                {typingText ? (
                  <p className="flex items-center gap-1.5 truncate text-[10px] font-semibold text-lime-accent">
                    <span className="truncate">{typingText}</span>
                    <TypingDots />
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 truncate text-[10px] text-white/60">
                    <span className="truncate">
                      {currentConversation?.type === 'DM'
                        ? 'Direct message'
                        : `${otherParticipants.length + 1} member(s)${currentConversation?.readOnlyForMembers ? ' · read-only announcements' : ''}`}
                    </span>
                    {aiSettings.mode === 'autonomous' && (
                      <span className="shrink-0 rounded-full bg-lime-accent/20 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-lime-accent">
                        AI auto
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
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
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <Users size={17} />
                </button>
              )}
              {canManageCurrent && currentConversation && currentConversation.type !== 'DM' && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setGroupSettingsOpen(true);
                  }}
                  title="Group settings"
                  aria-label="Group settings"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <Settings size={17} />
                </button>
              )}
              <button
                type="button"
                onClick={() => void refreshChat()}
                disabled={refreshing}
                title="Refresh chat"
                aria-label="Refresh chat"
                className="flex h-10 w-10 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-60"
              >
                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (searchOpen) closeSearch();
                  else setSearchOpen(true);
                }}
                title="Search in chat"
                aria-label="Search in chat"
                className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 hover:text-white ${
                  searchOpen ? 'bg-white/15 text-white' : 'text-white/70'
                }`}
              >
                <Search size={17} />
              </button>
              <button
                type="button"
                onClick={() => {
                  closeSearch();
                  setManageOpen(false);
                  setActiveId(null);
                  setActiveConversation(null);
                }}
                aria-label="Close conversation"
                className="hidden h-10 w-10 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white lg:flex"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          {searchOpen && (
            <div className="shrink-0 border-b border-line bg-cream/70 px-3 py-2">
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        void goToSearchMatch(event.shiftKey ? -1 : 1);
                      }
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        closeSearch();
                      }
                    }}
                    placeholder="Search in this chat…"
                    autoFocus
                    aria-label="Search messages in this chat"
                    className="min-h-10 w-full rounded-full border border-line bg-white pl-8 pr-8 text-base outline-none focus:border-brand-500 sm:min-h-9 sm:text-xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear chat search"
                      className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
                <span className="shrink-0 text-[11px] font-bold tabular-nums text-muted" aria-live="polite">
                  {searchBusy || searchJumping ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  ) : searchTrimmed.length >= 2 ? (
                    searchMatchIds.length ? (
                      `${Math.max(searchIndex, 0) + 1}/${searchMatchIds.length}`
                    ) : (
                      '0/0'
                    )
                  ) : (
                    ''
                  )}
                </span>
                <button
                  type="button"
                  onClick={closeSearch}
                  aria-label="Close search"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-muted hover:text-ink"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
              {searchTrimmed.length >= 2 && !searchBusy && searchMatchIds.length === 0 && (
                <p className="mt-1.5 px-1 text-[11px] text-muted">
                  No messages match “{searchTrimmed}”.
                </p>
              )}
            </div>
          )}

          {currentPin && !searchOpen && (
            <div className="flex shrink-0 items-center gap-0.5 border-b border-line bg-amber-50/70 px-2 py-1.5 text-[11px] text-amber-900">
              <button
                type="button"
                onClick={() => void jumpToPin(currentPin)}
                title="Go to pinned message"
                className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1 text-left hover:bg-amber-100/60"
              >
                <Pin size={13} className="shrink-0 text-amber-700" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[9px] font-extrabold uppercase tracking-wide text-amber-700">
                    Pinned message
                    {pinnedMessages.length > 1
                      ? ` · ${Math.min(pinnedIndex + 1, pinnedMessages.length)}/${pinnedMessages.length}`
                      : ''}
                  </span>
                  <span className="block truncate font-semibold">
                    {currentPin.sender.name}: {currentPin.body || 'Attachment'}
                  </span>
                </span>
              </button>
              {pinnedMessages.length > 1 && (
                <span className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPinnedIndex(
                        (index) =>
                          (index - 1 + pinnedMessages.length) % pinnedMessages.length,
                      )
                    }
                    aria-label="Previous pinned message"
                    title="Previous pinned message"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-amber-800 hover:bg-amber-100"
                  >
                    <ChevronUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPinnedIndex((index) => (index + 1) % pinnedMessages.length)
                    }
                    aria-label="Next pinned message"
                    title="Next pinned message"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-amber-800 hover:bg-amber-100"
                  >
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={() => setPinsSheetOpen(true)}
                aria-label="View all pinned messages"
                title="All pinned messages"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-amber-800 hover:bg-amber-100"
              >
                <ClipboardList size={14} aria-hidden="true" />
              </button>
            </div>
          )}

          {selectedMessage && !menuState && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="flex shrink-0 flex-wrap items-center gap-1 border-b border-line bg-white px-2.5 py-1.5"
              aria-label="Selected message actions"
            >
              <div className="flex items-center gap-0.5">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      const target = selectedMessage;
                      setSelectedMessageId(null);
                      void reactTo(target, emoji);
                    }}
                    title={`React ${emoji}`}
                    aria-label={`React with ${emoji}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-base hover:bg-brand-50"
                  >
                    <TwemojiChar emoji={emoji} />
                  </button>
                ))}
              </div>
              <span className="mx-0.5 hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
              <button
                type="button"
                onClick={() => startReplyTo(selectedMessage)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-brand-800 hover:bg-brand-50"
              >
                <Reply size={14} aria-hidden="true" /> Reply
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedMessage;
                  setSelectedMessageId(null);
                  void copyMessage(target);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-brand-800 hover:bg-brand-50"
              >
                {copiedId === selectedMessage.id ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <Copy size={14} aria-hidden="true" />
                )}
                Copy
              </button>
              <button
                type="button"
                onClick={(event) => {
                  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
                  openMessageMenu(selectedMessage, rect.left, rect.bottom + 6);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-brand-800 hover:bg-brand-50"
              >
                <MoreVertical size={14} aria-hidden="true" /> More
              </button>
              <button
                type="button"
                onClick={() => setSelectedMessageId(null)}
                aria-label="Dismiss message actions"
                className="ml-auto flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-cream hover:text-ink"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </motion.div>
          )}

          <div className="relative flex min-h-0 flex-1 flex-col">
            {searchOpen && (
              <div className="pointer-events-none absolute right-3 top-3 z-30 flex justify-end">
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full border border-line bg-white/95 p-1 backdrop-blur"
                >
                  <button
                    type="button"
                    onClick={() => void goToSearchMatch(-1)}
                    disabled={!searchMatchIds.length || searchBusy || searchJumping}
                    aria-label="Previous match"
                    title="Previous match (Shift+Enter)"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-brand-800 hover:bg-brand-50 disabled:opacity-40"
                  >
                    <ChevronUp size={17} aria-hidden="true" />
                  </button>
                  <span className="min-w-10 px-1 text-center text-[11px] font-extrabold tabular-nums text-muted">
                    {searchBusy || searchJumping ? (
                      <Loader2 size={13} className="mx-auto animate-spin" aria-hidden="true" />
                    ) : searchMatchIds.length ? (
                      `${Math.max(searchIndex, 0) + 1}/${searchMatchIds.length}`
                    ) : (
                      '0/0'
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => void goToSearchMatch(1)}
                    disabled={!searchMatchIds.length || searchBusy || searchJumping}
                    aria-label="Next match"
                    title="Next match (Enter)"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-brand-800 hover:bg-brand-50 disabled:opacity-40"
                  >
                    <ChevronDown size={17} aria-hidden="true" />
                  </button>
                </motion.div>
              </div>
            )}

            <div
              ref={scrollRef}
              onScroll={(event) => {
                const node = event.currentTarget;
                const nearBottom = node.scrollHeight - node.scrollTop - node.clientHeight < 120;
                nearBottomRef.current = nearBottom;
                if (nearBottom) {
                  setShowScrollPill(false);
                  setNewBelowCount(0);
                } else if (node.scrollHeight > node.clientHeight + 200) {
                  setShowScrollPill(true);
                }
              }}
              onPointerDown={(event) => {
                if (!selectedMessageId) return;
                const target = event.target as HTMLElement;
                if (!target.closest('[data-message-actions]') && !target.closest('[data-selected-message]')) {
                  setSelectedMessageId(null);
                }
              }}
              className="min-h-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto overscroll-contain bg-cream/60 px-3 pb-4 pt-3 sm:px-4 sm:pt-9"
            >
              <motion.div
                style={{ height: pullY, opacity: pullOpacity }}
                className="flex items-center justify-center overflow-hidden"
                aria-live="polite"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-bold text-brand-800">
                  {refreshDone ? (
                    <>
                      <CheckCircle2 size={14} className="text-emerald-600" aria-hidden="true" />
                      Chat is up to date
                    </>
                  ) : refreshing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      Refreshing chat…
                    </>
                  ) : (
                    <>
                      <motion.span style={{ rotate: pullRotate }} className="inline-flex">
                        <ArrowDown size={14} aria-hidden="true" />
                      </motion.span>
                      {pullReady ? 'Release to refresh' : 'Pull down to refresh'}
                    </>
                  )}
                </div>
              </motion.div>
            {messagesQuery.isPending ? (
              <div className="space-y-3" aria-label="Loading messages">
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className={`flex gap-2 ${index % 2 ? 'justify-end' : ''}`}>
                    {index % 2 === 0 && <div className="lw-shimmer h-7 w-7 shrink-0 rounded-full" />}
                    <div className="lw-shimmer h-14 rounded-2xl" style={{ width: `${42 + (index % 3) * 12}%` }} />
                  </div>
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
                {messages.map((message, index) => {
                  const mine = message.senderId === user?.id;
                  const deleted = Boolean(message.deletedAt);
                  const prevMessage = messages[index - 1];
                  const showDate =
                    index === 0 || dayKeyOf(prevMessage?.createdAt) !== dayKeyOf(message.createdAt);
                  const groupedWithPrev = Boolean(
                    prevMessage &&
                      prevMessage.senderId === message.senderId &&
                      new Date(message.createdAt).getTime() -
                        new Date(prevMessage.createdAt).getTime() <
                        3 * 60_000 &&
                      !message.replyTo &&
                      !message.forwardedFrom &&
                      !message.deletedAt &&
                      !prevMessage.deletedAt,
                  );
                  const statusLabel =
                    message.sender.statusLabel ||
                    (message.sender.role === 'OWNER' ? 'Owner' : '');
                  const selected = selectedMessageId === message.id;
                  const focused = focusedMessageId === message.id;
                  const reactionEmojis = Object.keys(
                    message.reactions.reduce<Record<string, number>>((acc, reaction) => {
                      acc[reaction.emoji] = (acc[reaction.emoji] ?? 0) + 1;
                      return acc;
                    }, {}),
                  );
                  const allRead =
                    mine &&
                    otherHumanParticipants.length > 0 &&
                    otherHumanParticipants.every(
                      (participant) =>
                        participant.lastReadAt &&
                        new Date(participant.lastReadAt).getTime() >=
                          new Date(message.createdAt).getTime(),
                    );
                  const isAiMessage =
                    message.kind === 'AI' ||
                    Boolean(message.sender.isAiAssistant && message.metadata?.ai);
                  const searchActiveHere =
                    searchOpen && searchTrimmed.length >= 2 && activeSearchId === message.id;
                  const searchQueryForBody =
                    searchOpen && searchTrimmed.length >= 2 ? searchTrimmed : undefined;
                  return (
                    <Fragment key={message.id}>
                      {showDate && (
                        <div className="flex items-center justify-center py-2">
                          <span className="rounded-full border border-line bg-white px-3 py-1 text-[10px] font-bold text-muted">
                            {dayLabelOf(message.createdAt)}
                          </span>
                        </div>
                      )}
                      {unreadAnchorId === message.id && (
                        <div className="flex items-center gap-2 py-1" aria-label="New messages start here">
                          <span className="h-px flex-1 bg-brand-200" />
                          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-brand-700">
                            New messages
                          </span>
                          <span className="h-px flex-1 bg-brand-200" />
                        </div>
                      )}
                      <SwipeableRow
                        enabled={!deleted && !message.localStatus}
                        focused={focused}
                        selected={selected}
                        onReply={() => startReplyTo(message)}
                        onLongPress={() => {
                          setSelectedMessageId(message.id);
                          setMenuState(null);
                          setTagPreview(null);
                        }}
                        onDoubleTap={() => {
                          if (!deleted && !message.localStatus) void reactTo(message, '❤️');
                        }}
                        className={`group relative flex select-none items-end gap-2 [-webkit-touch-callout:none] sm:select-text ${
                          mine ? 'justify-end' : 'justify-start'
                        }`}
                        innerProps={{
                          'data-message-id': message.id,
                          'data-message-gesture-row': 'true',
                          onContextMenu: (event: React.MouseEvent<HTMLDivElement>) => {
                            if (deleted) return;
                            event.preventDefault();
                            if (window.matchMedia('(pointer: coarse)').matches) return;
                            openMessageMenu(message, event.clientX, event.clientY);
                          },
                          onDoubleClick: (event: React.MouseEvent<HTMLDivElement>) => {
                            if (window.matchMedia('(pointer: coarse)').matches) return;
                            if ((event.target as HTMLElement).closest('button, a, audio, video, input, textarea')) return;
                            if (!deleted && !message.localStatus) void reactTo(message, '❤️');
                          },
                        }}
                      >
                      {!mine && !groupedWithPrev &&
                        (message.sender.isAiAssistant ? (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
                            <Bot size={14} aria-hidden="true" />
                          </span>
                        ) : (
                          <MessageAvatar name={message.sender.name} img={message.sender.img} size={7} />
                        ))}
                      {!mine && groupedWithPrev && <span className="w-7 shrink-0" aria-hidden="true" />}
                      <div className={`relative max-w-[90%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                        {!mine && currentConversation?.type !== 'DM' && !groupedWithPrev && (
                          <span className="mb-1 inline-flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-muted">
                            <span>{message.sender.name}</span>
                            {message.sender.isAiAssistant ? (
                              <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-brand-700">
                                AI
                              </span>
                            ) : statusLabel ? (
                              <span className="rounded-full border border-line bg-white px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-brand-700">
                                {statusLabel}
                              </span>
                            ) : null}
                          </span>
                        )}
                        {message.replyTo && !deleted && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              void jumpToMessage(message.replyTo!.id);
                            }}
                            title="Go to replied message"
                            className="mb-1 max-w-full truncate rounded-lg border-l-2 border-brand-500 bg-white/85 px-2.5 py-1.5 text-left text-[11px] text-muted hover:bg-white"
                          >
                            <span className="font-bold text-ink">{message.replyTo.sender.name}: </span>
                            {message.replyTo.body.slice(0, 120)}
                          </button>
                        )}
                        <div
                          className={`relative rounded-2xl px-3.5 py-2.5 text-sm ${
                            groupedWithPrev
                              ? mine
                                ? 'rounded-br-sm rounded-tr-sm'
                                : 'rounded-bl-sm rounded-tl-sm'
                              : ''
                          } ${
                            mine
                              ? 'rounded-br-md bg-brand-900 text-white'
                              : 'rounded-bl-md border border-line bg-white text-ink'
                          } ${deleted ? 'italic opacity-70' : ''}`}
                        >
                          {message.forwardedFrom && !deleted && (
                            <p className={`mb-1 text-[10px] font-semibold italic ${mine ? 'text-white/65' : 'text-muted'}`}>
                              Forwarded from {message.forwardedFrom.senderName}
                            </p>
                          )}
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
                          ) : message.kind === 'POLL' && !deleted && message.metadata?.pollId ? (
                            <ChatPollCard pollId={String(message.metadata.pollId)} />
                          ) : message.kind === 'QUIZ' && !deleted && message.metadata?.quizId ? (
                            <ChatQuizCard quizId={String(message.metadata.quizId)} />
                          ) : isAiMessage ? (
                            <ChatAiMessage
                              body={message.body}
                              metadata={message.metadata}
                              searchQuery={searchQueryForBody}
                              searchActive={searchActiveHere}
                            />
                          ) : message.kind === 'STICKER' ? (
                            <div className="text-center text-2xl leading-none">
                              <TwemojiText text={message.body} />
                            </div>
                          ) : (
                            <ChatMessageBody
                              message={message}
                              mine={mine}
                              searchQuery={searchQueryForBody}
                              searchActive={searchActiveHere}
                            />
                          )}

                          {!deleted && editingId !== message.id && message.kind === 'TEXT' && !isAiMessage && (
                            <MessageLinkPreview message={message} mine={mine} />
                          )}

                          {!deleted && editingId !== message.id && (message.tags?.length ?? 0) > 0 && (
                            <div className="mt-2 space-y-2">
                              {(message.tags ?? []).map((tag) => (
                                <ChatActionTagCard
                                  key={tag.id}
                                  tag={tag as ActionTag}
                                  currentUserId={user?.id}
                                  opening={openingTagId === tag.id}
                                  onOpen={(selected) => void openTag(selected as ChatTag, message.id)}
                                  onPreview={(previewTag, anchor) =>
                                    openTagPreview(previewTag as ChatTag, anchor)
                                  }
                                />
                              ))}
                            </div>
                          )}

                          {!deleted && message.attachments.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {message.attachments.map((attachment) => {
                                const kind = attachmentKind(attachment);
                                return kind === 'image' ? (
                                  <div
                                    key={attachment.id ?? attachment.url}
                                    className="relative inline-block overflow-hidden rounded-lg border border-white/20"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setPreviewAttachment(attachment)}
                                      className="group/att block"
                                      title="Open image preview"
                                    >
                                      <img
                                        src={attachment.url}
                                        alt={attachment.name}
                                        loading="lazy"
                                        className="max-h-60 max-w-full object-cover"
                                      />
                                      <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-brand-900/80 px-2 py-1 text-[10px] font-bold text-white opacity-90">
                                        <Eye size={11} aria-hidden="true" /> Preview
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        void downloadChatAttachment(attachment);
                                      }}
                                      title="Download image"
                                      aria-label={`Download ${attachment.name}`}
                                      className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-900/80 text-white hover:bg-brand-700"
                                    >
                                      <Download size={13} aria-hidden="true" />
                                    </button>
                                  </div>
                                ) : kind === 'audio' ? (
                                  <div
                                    key={attachment.id ?? attachment.url}
                                    className={`rounded-lg border px-2.5 py-2 text-xs ${
                                      mine
                                        ? 'border-white/20 bg-white/10 text-white'
                                        : 'border-line bg-cream text-brand-800'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setPreviewAttachment(attachment)}
                                        className="flex min-w-0 flex-1 items-center gap-2 text-left font-semibold"
                                      >
                                        <Mic size={14} className="shrink-0" aria-hidden="true" />
                                        <span className="min-w-0 flex-1 truncate">{attachment.name}</span>
                                        <Eye size={12} className="shrink-0" aria-hidden="true" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          void downloadChatAttachment(attachment);
                                        }}
                                        aria-label={`Download ${attachment.name}`}
                                        title="Download voice note"
                                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-current/20 hover:bg-white/20"
                                      >
                                        <Download size={12} aria-hidden="true" />
                                      </button>
                                    </div>
                                    <AudioAttachmentPlayer url={attachment.url} className="max-w-[320px]" />
                                  </div>
                                ) : (
                                  <div
                                    key={attachment.id ?? attachment.url}
                                    className={`flex w-full items-center gap-2 rounded border px-2.5 py-2 text-left text-xs font-semibold ${
                                      mine
                                        ? 'border-white/20 bg-white/10 text-white'
                                        : 'border-line bg-cream text-brand-800'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setPreviewAttachment(attachment)}
                                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                    >
                                      <span
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded ${
                                          mine ? 'bg-white/10' : 'bg-white'
                                        }`}
                                      >
                                        <FileText size={15} aria-hidden="true" />
                                      </span>
                                      <span className="min-w-0 flex-1">
                                        <span className="block truncate">{attachment.name}</span>
                                        <span className={`block text-[10px] ${mine ? 'text-white/60' : 'text-muted'}`}>
                                          Click to preview
                                        </span>
                                      </span>
                                      <Eye size={13} className="shrink-0" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        void downloadChatAttachment(attachment);
                                      }}
                                      aria-label={`Download ${attachment.name}`}
                                      title="Download file"
                                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-current/20 hover:bg-white/20"
                                    >
                                      <Download size={13} aria-hidden="true" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {!deleted && reactionEmojis.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {reactionEmojis.map((emoji) => {
                                const count = message.reactions.filter(
                                  (reaction) => reaction.emoji === emoji,
                                ).length;
                                const reactedByMe = message.reactions.some(
                                  (reaction) => reaction.emoji === emoji && reaction.userId === user?.id,
                                );
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setReactionDetails(message);
                                    }}
                                    title="See who reacted"
                                    className={`inline-flex min-h-7 items-center gap-1 rounded-full px-2 py-1 text-[11px] ${
                                      reactedByMe
                                        ? mine
                                          ? 'bg-lime-accent/25 text-white ring-1 ring-lime-accent/50'
                                          : 'border border-brand-300 bg-brand-50 text-brand-800'
                                        : mine
                                          ? 'bg-white/15 text-white'
                                          : 'border border-line bg-cream text-ink'
                                    }`}
                                  >
                                    <TwemojiChar emoji={emoji} /> {count}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {!deleted && !mine && currentConversation?.type === 'ANNOUNCEMENT' && !isAiMessage &&
                            (() => {
                              const acked = message.reactions.some(
                                (reaction) => reaction.emoji === '✅' && reaction.userId === user?.id,
                              );
                              const ackCount = message.reactions.filter(
                                (reaction) => reaction.emoji === '✅',
                              ).length;
                              return (
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void reactTo(message, '✅');
                                  }}
                                  className={`mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-extrabold transition ${
                                    acked
                                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                      : 'border-line bg-cream text-brand-800 hover:border-brand-400'
                                  }`}
                                >
                                  <CheckCircle2 size={13} aria-hidden="true" />
                                  {acked
                                    ? `Got it${ackCount > 1 ? ` · ${ackCount}` : ''}`
                                    : 'Got it'}
                                </button>
                              );
                            })()}

                          <div
                            className={`mt-1 flex items-center justify-end gap-1.5 text-[9px] ${
                              mine ? 'text-white/60' : 'text-muted'
                            }`}
                          >
                            {message.pinnedAt && !deleted && (
                              <Pin size={9} className={mine ? 'text-amber-200' : 'text-amber-600'} aria-label="Pinned" />
                            )}
                            {message.editedAt && !deleted && <span>edited</span>}
                            <span>{timeOf(message.createdAt)}</span>
                            {message.localStatus === 'sending' && (
                              <span className={mine ? 'text-white/70' : 'text-muted'}>Sending…</span>
                            )}
                            {message.localStatus === 'failed' && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  retryMessage(message);
                                }}
                                className="font-bold text-rose-200 underline"
                              >
                                Not sent · Retry
                              </button>
                            )}
                            {mine && !deleted && !message.localStatus && (
                              <span>{allRead ? '✓✓ Read' : '✓ Sent'}</span>
                            )}
                            {!deleted && !message.localStatus && (
                              <button
                                type="button"
                                aria-label="Message actions"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
                                  openMessageMenu(message, rect.left - 170, rect.bottom + 4);
                                }}
                                className="flex h-9 w-9 -m-1.5 items-center justify-center rounded-full text-muted hover:bg-white/40 sm:hidden"
                              >
                                <MoreVertical size={15} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>

                        {!deleted && !message.localStatus && (
                          <div
                            data-message-actions
                            className={`absolute z-30 hidden origin-bottom items-center gap-0.5 rounded-full border border-line bg-white p-0.5 opacity-0 transition-all duration-150 focus-within:pointer-events-auto focus-within:scale-100 focus-within:opacity-100 [@media(hover:hover)]:group-hover:pointer-events-auto [@media(hover:hover)]:group-hover:scale-100 [@media(hover:hover)]:flex [@media(hover:hover)]:group-hover:opacity-100 ${
                              mine ? 'right-0 -top-8' : 'left-0 -top-8'
                            }`}
                          >
                            {QUICK_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  void reactTo(message, emoji);
                                  setSelectedMessageId(null);
                                }}
                                title={`React ${emoji}`}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] hover:bg-brand-50"
                              >
                                <TwemojiChar emoji={emoji} />
                              </button>
                            ))}
                            <span className="mx-0.5 h-4 w-px bg-line" aria-hidden="true" />
                            <button
                              type="button"
                              onClick={() => startReplyTo(message)}
                              title="Reply"
                              aria-label="Reply"
                              className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-brand-50 hover:text-brand-700"
                            >
                              <Reply size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void copyMessage(message)}
                              title={copiedId === message.id ? 'Copied!' : 'Copy message'}
                              aria-label="Copy message"
                              className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-brand-50 hover:text-brand-700"
                            >
                              {copiedId === message.id ? <Check size={12} /> : <Copy size={12} />}
                            </button>
                            <button
                              type="button"
                              onClick={(event) => {
                                const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
                                openMessageMenu(message, rect.right - 12, rect.bottom + 6);
                              }}
                              title="More actions"
                              aria-label="More message actions"
                              className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-brand-50 hover:text-brand-700"
                            >
                              <MoreVertical size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                      </SwipeableRow>
                    </Fragment>
                  );
                })}
              </>
            )}
              {typingText && (
                <div className="flex items-center gap-2 px-1 pt-1" aria-live="polite">
                  <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-muted">
                    <TypingDots className="text-brand-500" />
                    <span>{typingText}</span>
                  </span>
                </div>
              )}
            </div>

            {showScrollPill && (
              <button
                type="button"
                onClick={() => scrollToBottom()}
                className="absolute bottom-3 right-1/2 z-30 inline-flex translate-x-1/2 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-bold text-brand-800 hover:border-brand-400"
                aria-label="Scroll to latest messages"
              >
                <ArrowDown size={13} aria-hidden="true" />
                {newBelowCount > 0
                  ? `${newBelowCount} new message${newBelowCount === 1 ? '' : 's'}`
                  : 'Latest'}
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="border-t border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {error}
            </p>
          )}

          {canPost ? (
            <form
              ref={composerRef}
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                addUploadFiles(Array.from(event.dataTransfer.files ?? []));
              }}
              className={`relative shrink-0 border-t border-line bg-white px-3 pt-2 ${
                mobileKeyboardOpen ? 'pb-2' : 'pb-[max(0.75rem,env(safe-area-inset-bottom))]'
              }`}
            >
              {replyingTo && (
                <div className="mb-2 flex items-center gap-2 rounded-2xl border border-line border-l-2 border-l-brand-500 bg-cream px-2.5 py-2 text-xs">
                  <MessageAvatar name={replyingTo.sender.name} img={replyingTo.sender.img} size={6} />
                  <button
                    type="button"
                    onClick={() => void jumpToMessage(replyingTo.id)}
                    title="Go to replied message"
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="font-bold text-brand-800">Replying to {replyingTo.sender.name}</p>
                    <p className="truncate text-muted">{replyingTo.body}</p>
                  </button>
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

              {recording && (
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" aria-hidden="true" />
                    Recording voice note · {Math.floor(recordSeconds / 60)}:
                    {String(recordSeconds % 60).padStart(2, '0')}
                  </span>
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stopRecording(true)}
                      className="rounded border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => stopRecording(false)}
                      className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                    >
                      <Square size={11} aria-hidden="true" /> Stop &amp; attach
                    </button>
                  </span>
                </div>
              )}

              {uploadJobs.length > 0 && (
                <div className="mb-2 flex flex-wrap items-start gap-2">
                  {uploadJobs.map((job) => (
                    <UploadJobTile
                      key={job.id}
                      job={job}
                      onProgress={(id, progress) =>
                        updateUploadJob(id, (current) => ({ ...current, progress }))
                      }
                      onComplete={(id, attachment) =>
                        updateUploadJob(id, (current) => ({
                          ...current,
                          status: 'done',
                          progress: 100,
                          attachment,
                        }))
                      }
                      onError={(id, message) => {
                        updateUploadJob(id, (current) => ({
                          ...current,
                          status: 'error',
                          error: message,
                        }));
                        setError(message);
                      }}
                      onRemove={removeUploadJob}
                    />
                  ))}
                </div>
              )}

              {(showComposerLinkPreview || draftTags.length > 0 || draftTagsBusy) && (
                <div
                  className="mb-2 max-h-[min(44vh,320px)] space-y-2 overflow-y-auto rounded-2xl border border-line bg-cream/40 p-2"
                  aria-label="Message preview before sending"
                >
                  {showComposerLinkPreview &&
                    (linkPreviewQuery.data ? (
                      <LinkPreviewCard
                        preview={linkPreviewQuery.data}
                        onDismiss={() => setDismissedLink(draftLink)}
                      />
                    ) : linkPreviewQuery.isError ? (
                      <button
                        type="button"
                        onClick={() => setDismissedLink(draftLink)}
                        className="flex w-full items-center justify-between gap-2 rounded-2xl border border-line bg-white px-3 py-2 text-left text-[11px] text-muted hover:text-ink"
                      >
                        <span className="truncate">Could not load a preview for {draftLink}</span>
                        <X size={13} className="shrink-0" aria-hidden="true" />
                      </button>
                    ) : (
                      <LinkPreviewSkeleton onDismiss={() => setDismissedLink(draftLink)} />
                    ))}
                  {draftTags.map((tag) => (
                    <ChatActionTagCard
                      key={tag.id}
                      tag={tag as ActionTag}
                      currentUserId={user?.id}
                      previewMode
                      onOpen={() => undefined}
                      onPreview={(previewTag, anchor) =>
                        openTagPreview(previewTag as ChatTag, anchor)
                      }
                    />
                  ))}
                  {draftTagsBusy && draftTags.length === 0 && (
                    <div className="flex items-center gap-2 px-1 py-0.5 text-[11px] font-semibold text-muted">
                      <Loader2 size={12} className="animate-spin" aria-hidden="true" /> Resolving
                      action tag…
                    </div>
                  )}
                </div>
              )}

              {slashCommands.length > 0 && (
                <div className="absolute bottom-full left-3 right-3 z-20 mb-2 overflow-hidden rounded-2xl border border-line bg-white p-1.5">
                  {slashCommands.map((item) => (
                    <button
                      key={item.command}
                      type="button"
                      onClick={() => runSlashCommand(item.command)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs hover:bg-brand-50"
                    >
                      <span className="rounded-md bg-brand-900 px-2 py-0.5 font-mono text-[10px] font-bold text-lime-accent">
                        {item.command}
                      </span>
                      <span className="font-semibold text-ink">{item.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {(mentionCandidates.length > 0 || specialMentionOptions.length > 0) && (
                <div className="absolute bottom-full left-3 right-3 z-20 mb-2 overflow-hidden rounded-2xl border border-line bg-white p-1.5">
                  {specialMentionOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => applySpecialMention(option.id)}
                      className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-brand-50"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
                        <AtSign size={13} aria-hidden="true" />
                      </span>
                      <span className="font-extrabold text-ink">{option.label}</span>
                      <span className="ml-auto text-[10px] text-muted">{option.hint}</span>
                    </button>
                  ))}
                  {mentionCandidates.map((participant) => (
                    <button
                      key={participant.userId}
                      type="button"
                      onClick={() => applyMention(participant)}
                      className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-brand-50"
                    >
                      <MessageAvatar name={participant.user.name} img={participant.user.img} size={6} />
                      <span>{participant.user.name}</span>
                      <span className="ml-auto text-[10px] text-muted">
                        {memberLabelOf(participant.user)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {emojiOpen && (
                <div className="absolute bottom-full left-3 right-3 z-20 mb-2 grid max-h-44 grid-cols-8 gap-1 overflow-y-auto rounded-2xl border border-line bg-white p-2">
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
                      <TwemojiChar emoji={emoji} />
                    </button>
                  ))}
                </div>
              )}

              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/*,application/pdf,audio/*"
                className="hidden"
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = '';
                  addUploadFiles(files);
                }}
              />

              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  title="Attach files (images, PDF, audio)"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
                >
                  <Paperclip size={15} />
                </button>
                <button
                  type="button"
                  title={recording ? 'Recording in progress…' : 'Record voice note'}
                  disabled={recording}
                  onClick={() => void startRecording()}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                    recording ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-line text-muted hover:border-brand-500 hover:text-brand-700'
                  } disabled:opacity-60`}
                >
                  <Mic size={15} />
                </button>
                <button
                  type="button"
                  title="Emoji"
                  onClick={() => setEmojiOpen((value) => !value)}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                    emojiOpen ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-line text-muted hover:text-brand-700'
                  }`}
                >
                  <Smile size={15} />
                </button>
                {canTagActions && (
                  <button
                    type="button"
                    title="Tag a teacher to an action"
                    onClick={() => setTagOpen(true)}
                    className="flex h-9 items-center justify-center gap-1 rounded-full border border-line px-3 text-[11px] font-bold text-muted hover:border-brand-500 hover:text-brand-700"
                  >
                    <AtSign size={14} aria-hidden="true" /> Action tag
                  </button>
                )}
                {hasAiAssistant && (
                  <button
                    type="button"
                    title="Ask LearnwithuncleteeAI to fill you in"
                    onClick={() => {
                      onInputChange('@LearnwithuncleteeAI fill me in ');
                      inputRef.current?.focus();
                    }}
                    className="flex h-9 items-center justify-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-3 text-[11px] font-bold text-brand-800 hover:border-brand-500"
                  >
                    <Sparkles size={13} aria-hidden="true" /> Fill me in
                  </button>
                )}
                {canManageCurrent && (
                  <>
                    <button
                      type="button"
                      title="Create a poll"
                      onClick={() => {
                        setBuilderError(null);
                        setPollOpen(true);
                      }}
                      className="flex h-9 items-center justify-center gap-1 rounded-full border border-line px-3 text-[11px] font-bold text-muted hover:border-brand-500 hover:text-brand-700"
                    >
                      <ClipboardList size={14} aria-hidden="true" /> Poll
                    </button>
                    <button
                      type="button"
                      title="Create a quick quiz"
                      onClick={() => {
                        setBuilderError(null);
                        setQuizOpen(true);
                      }}
                      className="flex h-9 items-center justify-center gap-1 rounded-full border border-line px-3 text-[11px] font-bold text-muted hover:border-brand-500 hover:text-brand-700"
                    >
                      <Trophy size={14} aria-hidden="true" /> Quiz
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-end gap-2 rounded-[28px] border border-line bg-cream/60 p-1.5 pl-4 focus-within:border-brand-500">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => onInputChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      if (slashCommands.length > 0 && /^\/[a-z]*$/i.test(input.trim())) {
                        runSlashCommand(slashCommands[0].command);
                      } else {
                        void sendMessage();
                      }
                    }
                    if (event.key === 'Escape') {
                      setReplyingTo(null);
                      setEmojiOpen(false);
                      setInput('');
                    }
                  }}
                  onFocus={() => {
                    window.setTimeout(() => {
                      composerRef.current?.scrollIntoView({ block: 'end' });
                    }, 220);
                  }}
                  rows={1}
                  placeholder="Message… use @ to mention, / for commands"
                  className="max-h-28 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-base outline-none placeholder:text-muted/70 sm:text-sm"
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.9 }}
                  disabled={uploading || (!input.trim() && !readyAttachments.length)}
                  aria-label="Send message"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent transition-colors hover:bg-brand-700 disabled:opacity-40"
                >
                  {uploading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-lime-accent/40 border-t-lime-accent" />
                  ) : (
                    <Send size={16} />
                  )}
                </motion.button>
              </div>
              <p className="mt-1 px-2 text-[10px] text-muted">
                Enter sends · Shift+Enter new line · / commands · @ mention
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
          className={`fixed inset-y-0 right-0 z-[55] flex min-h-0 w-full flex-col border-l border-line bg-white lg:static lg:inset-auto lg:z-auto lg:h-full lg:w-[340px] 2xl:w-[300px] lg:shrink-0 ${
            activeId ? 'hidden 2xl:flex' : 'flex'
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
                title="Close chat list"
                aria-label="Close chat list"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-brand-800 hover:bg-brand-50"
              >
                <ChevronRight size={17} />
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
              <div className="space-y-2 border-b border-line px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted">
                    {visibleConversations.length} conversation(s)
                  </span>
                  {canCreateGroups && (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setGroupOpen(true);
                        setGroupMemberSearch('');
                      }}
                      className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-2.5 text-xs font-bold text-brand-700 hover:border-brand-500"
                    >
                      <Plus size={13} /> New group
                    </button>
                  )}
                </div>
                <label className="relative block">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    ref={chatSearchRef}
                    value={chatListSearch}
                    onChange={(event) => setChatListSearch(event.target.value)}
                    placeholder="Search chats…  Ctrl+K"
                    aria-label="Search chats"
                    className="min-h-10 w-full rounded-full border border-line bg-white pl-8 pr-8 text-base outline-none focus:border-brand-500 sm:min-h-9 sm:text-xs"
                  />
                  {chatListSearch && (
                    <button
                      type="button"
                      onClick={() => setChatListSearch('')}
                      aria-label="Clear chat search"
                      className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink"
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                </label>
                <div className="flex gap-1 overflow-x-auto pb-0.5" role="tablist" aria-label="Chat filters">
                  {(
                    [
                      ['all', 'All'],
                      ['unread', 'Unread'],
                      ['groups', 'Groups'],
                      ['direct', 'Direct'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={chatFilter === value}
                      onClick={() => setChatFilter(value)}
                      className={`min-h-8 shrink-0 rounded-full px-3 text-[11px] font-bold transition ${
                        chatFilter === value
                          ? 'bg-brand-900 text-white'
                          : 'border border-line bg-white text-muted hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto">
                {conversations.isPending ? (
                  <div className="space-y-3.5 p-4" aria-label="Loading chats">
                    {[0, 1, 2, 3, 4].map((index) => (
                      <div key={index} className="flex items-center gap-3">
                        <div className="lw-shimmer h-9 w-9 shrink-0 rounded-full" />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="lw-shimmer h-3.5 w-2/3 rounded-full" />
                          <div className="lw-shimmer h-3 w-4/5 rounded-full" />
                        </div>
                      </div>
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
                ) : visibleConversations.length === 0 ? (
                  <p className="p-6 text-center text-xs text-muted">
                    No chats match this search or filter.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {visibleConversations.map((conv) => {
                      const avatar = conversationAvatar(conv, user?.id);
                      const title = conversationTitle(conv, user?.id);
                      const active = conv.id === activeId;
                      const pinned = Boolean(conv.pinnedAt);
                      const muted = Boolean(
                        conv.mutedUntil && new Date(conv.mutedUntil).getTime() > Date.now(),
                      );
                      const convTyping = Object.values(typingByConversation[conv.id] ?? {}).filter(
                        Boolean,
                      );
                      const convTypingText = typingLabelFor(convTyping);
                      return (
                        <motion.li
                          key={conv.id}
                          layout
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        >
                          <div
                            className={`flex items-start gap-1.5 px-3 py-2.5 transition ${
                              active ? 'bg-brand-50' : 'hover:bg-brand-50/60'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => openConversation(conv)}
                              className="flex min-w-0 flex-1 items-start gap-3 text-left"
                            >
                              <span className="relative shrink-0">
                                <MessageAvatar name={avatar.name} img={avatar.img} size={9} />
                                {pinned && (
                                  <span className="absolute -left-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
                                    <Pin size={9} aria-hidden="true" />
                                  </span>
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-2">
                                  <span className="truncate text-sm font-bold text-ink">{title}</span>
                                  {conv.type !== 'DM' && (
                                    <span className="rounded-full bg-cream px-1.5 py-0.5 text-[9px] font-bold uppercase text-muted">
                                      {conv.type === 'ANNOUNCEMENT'
                                        ? 'Notice'
                                        : conv.type === 'CLASS'
                                          ? 'Class'
                                          : 'Group'}
                                    </span>
                                  )}
                                  {conv.unreadCount > 0 && (
                                    <motion.span
                                      key={conv.unreadCount}
                                      initial={{ scale: 0.7 }}
                                      animate={{ scale: 1 }}
                                      transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                                      className={`ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                                        muted ? 'bg-cream text-muted' : 'bg-brand-500 text-white'
                                      }`}
                                    >
                                      {conv.unreadCount}
                                    </motion.span>
                                  )}
                                </span>
                                {convTypingText ? (
                                  <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-semibold text-brand-700">
                                    <TypingDots /> <span className="truncate">{convTypingText}</span>
                                  </span>
                                ) : (
                                  <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
                                    {muted && (
                                      <BellOff size={11} className="shrink-0" aria-hidden="true" />
                                    )}
                                    <span className="truncate">
                                      {conv.lastMessagePreview || 'No messages yet'}
                                    </span>
                                  </span>
                                )}
                              </span>
                            </button>
                            <span className="flex shrink-0 flex-col items-end gap-1">
                              <span className="text-[9px] text-muted">
                                {timeOf(conv.lastMessageAt ?? conv.createdAt)}
                              </span>
                              <span className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={prefsBusyId === conv.id}
                                  onClick={() => void toggleConversationPreference(conv, 'pinned')}
                                  title={pinned ? 'Unpin chat' : 'Pin chat to top'}
                                  aria-label={pinned ? `Unpin ${title}` : `Pin ${title} to top`}
                                  className={`flex h-7 w-7 items-center justify-center rounded-full hover:bg-cream disabled:opacity-40 ${
                                    pinned ? 'text-brand-700' : 'text-muted/70'
                                  }`}
                                >
                                  <Pin size={12} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={prefsBusyId === conv.id}
                                  onClick={() => void toggleConversationPreference(conv, 'muted')}
                                  title={muted ? 'Unmute chat' : 'Mute chat'}
                                  aria-label={muted ? `Unmute ${title}` : `Mute ${title}`}
                                  className={`flex h-7 w-7 items-center justify-center rounded-full hover:bg-cream disabled:opacity-40 ${
                                    muted ? 'text-rose-600' : 'text-muted/70'
                                  }`}
                                >
                                  {muted ? (
                                    <BellOff size={12} aria-hidden="true" />
                                  ) : (
                                    <Bell size={12} aria-hidden="true" />
                                  )}
                                </button>
                              </span>
                            </span>
                          </div>
                        </motion.li>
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
                    className="min-h-11 w-full rounded-full border border-line bg-white pl-8 pr-3 text-base outline-none focus:border-brand-500 sm:min-h-10 sm:text-sm"
                  />
                </label>
              </div>
              <div className="flex-1 overflow-y-auto">
                {members.isPending ? (
                  <div className="space-y-3.5 p-4" aria-label="Loading members">
                    {[0, 1, 2, 3, 4].map((index) => (
                      <div key={index} className="flex items-center gap-3">
                        <div className="lw-shimmer h-9 w-9 shrink-0 rounded-full" />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="lw-shimmer h-3.5 w-1/2 rounded-full" />
                          <div className="lw-shimmer h-3 w-2/3 rounded-full" />
                        </div>
                      </div>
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
                                {member.role === 'OWNER' ? (
                                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${roleTone(member.role)}`}>
                                    Owner
                                  </span>
                                ) : member.statusLabel ? (
                                  <span className="rounded-full border border-line bg-cream px-1.5 py-0.5 text-[9px] font-extrabold text-brand-700">
                                    {member.statusLabel}
                                  </span>
                                ) : null}
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] text-muted">
                                {member.className || member.department || member.email}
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
        className={`z-50 flex h-full w-12 shrink-0 flex-col items-center gap-2 border-l border-white/10 bg-brand-900 py-4 text-white lg:z-30 lg:w-14 ${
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
          <div className="relative max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-white">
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
              {canManageCurrent && (
                <section>
                  <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">Group photo</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 rounded border border-line bg-cream p-3">
                    <MessageAvatar name={listTitle} img={listAvatar?.img} size={11} />
                    <div className="flex flex-wrap items-center gap-2">
                      <UploadButton
                        endpoint="avatarUploader"
                        label={currentConversation.avatarUrl ? 'Change group photo' : 'Upload group photo'}
                        accept="image/*"
                        onClientUploadComplete={(res) => {
                          const url = res?.[0]?.ufsUrl;
                          if (url) void saveGroupAvatar(url);
                        }}
                        onUploadError={(err) => setError(err?.message ?? 'Could not upload group photo')}
                      />
                      {currentConversation.avatarUrl && (
                        <button
                          type="button"
                          disabled={manageBusy === 'avatar'}
                          onClick={() => void saveGroupAvatar(null)}
                          className="text-xs font-bold text-rose-700 hover:underline disabled:opacity-50"
                        >
                          Remove photo
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-muted">Only group admins can change the group photo.</p>
                </section>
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
                          {[memberLabelOf(participant.user), participant.role === 'ADMIN' ? 'Chat admin' : '']
                            .filter(Boolean)
                            .join(' · ')}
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
                    className="min-h-11 w-full rounded-full border border-line pl-8 pr-3 text-base outline-none focus:border-brand-500 sm:min-h-10 sm:text-sm"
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
                          <span className="block truncate text-[10px] text-muted">{memberLabelOf(member) || member.email}</span>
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
            className="relative max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-white"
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
                <span className="block text-sm font-semibold">Group photo (optional)</span>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <MessageAvatar name={groupTitle || 'Group'} img={groupAvatarUrl || null} size={11} />
                  <UploadButton
                    endpoint="avatarUploader"
                    label={groupAvatarUrl ? 'Change group photo' : 'Upload group photo'}
                    accept="image/*"
                    onClientUploadComplete={(res) => {
                      const url = res?.[0]?.ufsUrl;
                      if (url) setGroupAvatarUrl(url);
                    }}
                    onUploadError={(err) => setError(err?.message ?? 'Group photo upload failed')}
                  />
                  {groupAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setGroupAvatarUrl('')}
                      className="text-xs font-bold text-rose-700 hover:underline"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
              </div>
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
                    className="min-h-11 w-full rounded-full border border-line pl-8 pr-3 text-base outline-none focus:border-brand-500 sm:min-h-10 sm:text-sm"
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
                              {[memberLabelOf(member), member.className].filter(Boolean).join(' · ') ||
                                member.email}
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

      {menuState && (() => {
        const message = menuState.message;
        const mineMessage = message.senderId === user?.id;
        const canDeleteMessage =
          mineMessage || ['ADMIN', 'OWNER'].includes(String(user?.role ?? ''));
        const firstAttachment = message.attachments?.[0] ?? null;
        const firstTag = message.tags?.[0] ?? null;
        const canOpen = Boolean(firstAttachment || firstTag);
        const canForward = !['POLL', 'QUIZ', 'STICKER'].includes(message.kind);
        const menuButton =
          'flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-ink hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40';
        return (
          <div
            className="fixed inset-0 z-[130]"
            onClick={() => {
              setMenuState(null);
              setSelectedMessageId(null);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              setMenuState(null);
              setSelectedMessageId(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
              className="absolute max-h-[min(76vh,480px)] w-[220px] origin-top-left overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-1.5"
              style={{ left: menuState.x, top: menuState.y }}
              onClick={(event) => event.stopPropagation()}
              role="menu"
              aria-label="Message actions"
            >
              <div className="flex items-center justify-between gap-0.5 px-0.5 pb-1" role="group" aria-label="Quick reactions">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setMenuState(null);
                      void reactTo(message, emoji);
                    }}
                    title={`React ${emoji}`}
                    aria-label={`React with ${emoji}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-base hover:bg-brand-50"
                  >
                    <TwemojiChar emoji={emoji} />
                  </button>
                ))}
              </div>
              <div className="my-0.5 border-t border-line" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuState(null);
                  startReplyTo(message);
                }}
                className={menuButton}
              >
                <Reply size={14} aria-hidden="true" /> Reply
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuState(null);
                  void copyMessage(message);
                }}
                className={menuButton}
              >
                <Copy size={14} aria-hidden="true" /> Copy text
              </button>
              <div className="my-0.5 border-t border-line" />
              <button
                type="button"
                role="menuitem"
                disabled={!canOpen}
                onClick={() => {
                  setMenuState(null);
                  if (firstAttachment) setPreviewAttachment(firstAttachment);
                  else if (firstTag) void openTag(firstTag, message.id);
                }}
                className={menuButton}
              >
                <Eye size={14} aria-hidden="true" /> Open
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuState(null);
                  printMessage(message);
                }}
                className={menuButton}
              >
                <Printer size={14} aria-hidden="true" /> Print
              </button>
              {mineMessage && message.kind === 'TEXT' && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setEditingId(message.id);
                    setEditBody(message.body);
                    setMenuState(null);
                  }}
                  className={menuButton}
                >
                  <Edit3 size={14} aria-hidden="true" /> Edit
                </button>
              )}
              {canPinMessages && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void pinMessage(message)}
                  className={menuButton}
                >
                  {message.pinnedAt ? (
                    <>
                      <PinOff size={14} aria-hidden="true" /> Unpin message
                    </>
                  ) : (
                    <>
                      <Pin size={14} aria-hidden="true" /> Pin message
                    </>
                  )}
                </button>
              )}
              {canForward && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setForwardSource(message);
                    setForwardTargetId('');
                    setMenuState(null);
                  }}
                  className={menuButton}
                >
                  <Forward size={14} aria-hidden="true" /> Forward
                </button>
              )}
              {canDeleteMessage && (
                <>
                  <div className="my-1 border-t border-line" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuState(null);
                      void deleteMessage(message);
                    }}
                    className={`${menuButton} text-rose-700 hover:bg-rose-50`}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Delete
                  </button>
                </>
              )}
            </motion.div>
          </div>
        );
      })()}

      {forwardSource && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Forward message"
        >
          <button
            type="button"
            aria-label="Close forward dialog"
            onClick={() => {
              if (!forwardBusy) setForwardSource(null);
            }}
            className="absolute inset-0 bg-brand-900/70"
          />
          <div className="relative z-10 flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-line bg-white">
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">Forward message</p>
                <h3 className="font-display text-base font-extrabold text-ink">Choose a chat</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!forwardBusy) setForwardSource(null);
                }}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <p className="mb-2 rounded-lg bg-cream px-3 py-2 text-xs text-muted">
                <span className="font-bold text-ink">{forwardSource.sender.name}: </span>
                {forwardSource.body.slice(0, 160)}
              </p>
              {(conversations.data ?? []).filter((conv) => conv.id !== forwardSource.conversationId)
                .length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-muted">No other chats available to forward to.</p>
              ) : (
                <ul className="space-y-1">
                  {(conversations.data ?? [])
                    .filter((conv) => conv.id !== forwardSource.conversationId)
                    .map((conv) => {
                      const avatar = conversationAvatar(conv, user?.id);
                      const selected = forwardTargetId === conv.id;
                      return (
                        <li key={conv.id}>
                          <label
                            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition ${
                              selected ? 'border-brand-500 bg-brand-50' : 'border-line hover:border-brand-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name="forward-target"
                              checked={selected}
                              onChange={() => setForwardTargetId(conv.id)}
                              className="h-4 w-4 accent-brand-700"
                            />
                            <MessageAvatar name={avatar.name} img={avatar.img} size={7} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-bold text-ink">
                                {conversationTitle(conv, user?.id)}
                              </span>
                              <span className="block text-[10px] text-muted">
                                {conv.type === 'DM' ? 'Direct message' : conv.type === 'ANNOUNCEMENT' ? 'Announcement' : 'Group chat'}
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                </ul>
              )}
            </div>
            <footer className="flex justify-end gap-2 border-t border-line px-4 py-3">
              <button
                type="button"
                disabled={forwardBusy}
                onClick={() => setForwardSource(null)}
                className="min-h-10 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={forwardBusy || !forwardTargetId}
                onClick={() => void submitForward()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                <Forward size={14} aria-hidden="true" /> {forwardBusy ? 'Forwarding…' : 'Forward'}
              </button>
            </footer>
          </div>
        </div>
      )}

      <ChatPollBuilderDialog
        open={pollOpen}
        busy={builderBusy}
        error={builderError}
        onClose={() => {
          if (!builderBusy) setPollOpen(false);
        }}
        onSubmit={(draft) => void createPoll(draft)}
      />
      <ChatQuizBuilderDialog
        open={quizOpen}
        busy={builderBusy}
        error={builderError}
        onClose={() => {
          if (!builderBusy) setQuizOpen(false);
        }}
        onSubmit={(draft) => void createQuiz(draft)}
      />
      <ChatTagComposerDialog
        open={tagOpen}
        teachers={(currentConversation?.participants ?? [])
          .filter(
            (participant) =>
              participant.userId !== user?.id &&
              String(participant.user.role).toUpperCase() === 'TEACHER',
          )
          .map((participant) => ({
            id: participant.userId,
            name: participant.user.name,
            role: participant.user.role,
          }))}
        students={(members.data ?? []).map((member) => ({
          id: member.id,
          name: member.name,
          role: member.role,
        }))}
        onClose={() => setTagOpen(false)}
        onInsert={(tagText) => {
          const next = `${input}${input && !/\s$/.test(input) ? ' ' : ''}${tagText} `;
          onInputChange(next);
          window.setTimeout(() => inputRef.current?.focus(), 0);
        }}
      />
      <AttachmentPreviewDialog
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
      <TagPreviewOverlay
        target={tagPreview?.target ?? null}
        anchor={tagPreview?.anchor ?? null}
        conversationId={activeId ?? ''}
        onClose={() => setTagPreview(null)}
      />

      <ChatGroupSettingsDialog
        open={groupSettingsOpen}
        conversation={currentConversation}
        onClose={() => setGroupSettingsOpen(false)}
        onSaved={(updated) => {
          if (updated?.id) {
            setActiveConversation(updated);
            qc.setQueryData<ChatConversation[]>(['chat-conversations', user?.id], (old) =>
              old?.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)),
            );
          }
          setMentionNotice('Group settings saved');
        }}
      />

      {pinsSheetOpen && (
        <div
          className="fixed inset-0 z-[160] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pinned messages"
        >
          <button
            type="button"
            aria-label="Close pinned messages"
            onClick={() => setPinsSheetOpen(false)}
            className="absolute inset-0 bg-brand-900/45"
          />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 flex max-h-[80vh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-white sm:max-w-md sm:rounded-3xl"
          >
            <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
                  Pinned messages
                </p>
                <h3 className="truncate font-display text-sm font-extrabold text-ink">
                  {pinnedMessages.length} pinned in this chat
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPinsSheetOpen(false)}
                aria-label="Close pinned messages"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:text-ink"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {pinnedMessages.length === 0 ? (
                <p className="p-6 text-center text-xs text-muted">No pinned messages yet.</p>
              ) : (
                <ul className="space-y-1">
                  {pinnedMessages.map((pin) => (
                    <li key={pin.id}>
                      <button
                        type="button"
                        onClick={() => void jumpToPin(pin, false)}
                        className={`flex w-full items-start gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-cream ${
                          pin.id === currentPin?.id ? 'bg-amber-50/70' : ''
                        }`}
                      >
                        <Pin size={13} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                            <span className="truncate">{pin.sender.name}</span>
                            <span className="shrink-0 text-[9px] font-semibold text-muted">
                              {timeOf(pin.createdAt)}
                            </span>
                            {pin.id === currentPin?.id && (
                              <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[8px] font-extrabold uppercase text-amber-800">
                                Current
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-xs text-muted">
                            {pin.body || 'Attachment'}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {reactionDetails && (
        <div
          className="fixed inset-0 z-[160] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reactions"
        >
          <button
            type="button"
            aria-label="Close reactions"
            onClick={() => setReactionDetails(null)}
            className="absolute inset-0 bg-brand-900/45"
          />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 flex max-h-[75vh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-white sm:max-w-sm sm:rounded-3xl"
          >
            <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
                  Reactions
                </p>
                <h3 className="truncate font-display text-sm font-extrabold text-ink">
                  Who reacted to this message
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReactionDetails(null)}
                aria-label="Close reactions"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:text-ink"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {(() => {
                const grouped = new Map<string, Array<{ userId: string; userName: string }>>();
                for (const reaction of reactionDetails.reactions) {
                  const list = grouped.get(reaction.emoji) ?? [];
                  list.push({ userId: reaction.userId, userName: reaction.userName });
                  grouped.set(reaction.emoji, list);
                }
                return [...grouped.entries()].map(([emoji, people]) => (
                  <div key={emoji}>
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-ink">
                      <TwemojiChar emoji={emoji} />
                      <span>{people.length}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {people.map((person) => (
                        <span
                          key={person.userId}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            person.userId === user?.id
                              ? 'bg-brand-50 text-brand-800'
                              : 'bg-cream text-ink'
                          }`}
                        >
                          {person.userName}
                          {person.userId === user?.id ? ' (You)' : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                ));
              })()}
              <div className="flex flex-wrap items-center gap-1 border-t border-line pt-3">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      const target = reactionDetails;
                      setReactionDetails(null);
                      void reactTo(target, emoji);
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-brand-50"
                    title={`Toggle ${emoji}`}
                  >
                    <TwemojiChar emoji={emoji} />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </MotionConfig>
  );
};
