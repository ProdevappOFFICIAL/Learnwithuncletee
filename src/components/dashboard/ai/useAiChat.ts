import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createAiSession,
  deleteAiMessage,
  deleteAiSession,
  forkAiSession,
  getAiSession,
  listAiSessions,
  renameAiSession,
  streamAgentTurn,
  updateAiPlanMessage,
  type AiChatMessage,
  type AiChatMode,
  type AiChatSessionSummary,
  type AiAttachment,
  type AiStreamEvent,
  type AiToolCall,
} from '@/lib/aiChat';

const sessionKey = (userId: string) => `lwu_ai_session_${userId}`;
const draftKey = (userId: string, sessionId: string) => `lwu_ai_draft_${userId}_${sessionId || 'new'}`;

const now = () => new Date().toISOString();

const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};

const write = (key: string, value: string) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* private mode */
  }
};

const blankAssistant = (sessionId: string, id: string, mode?: AiChatMode): AiChatMessage => ({
  id,
  sessionId,
  role: 'assistant',
  content: '',
  parts: { version: 1, steps: [], ...(mode ? { mode } : {}) },
  status: 'streaming',
  model: null,
  usage: null,
  error: null,
  createdAt: now(),
});

export function useAiChat(userId: string | undefined, enabled: boolean) {
  const [sessions, setSessions] = useState<AiChatSessionSummary[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState('');
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [loadingSession, setLoadingSession] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [sending, setSending] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [mode, setMode] = useState<AiChatMode>('implement');
  const [draft, setDraftState] = useState('');
  const [attachments, setAttachments] = useState<AiAttachment[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const streamErrorRef = useRef<string | null>(null);
  const activeIdRef = useRef('');
  const streamingRef = useRef(false);
  const sendingRef = useRef(false);
  const draftRef = useRef('');

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  useEffect(() => {
    streamingRef.current = streaming;
  }, [streaming]);

  const refreshSessions = useCallback(async () => {
    if (!enabled || !userId) return;
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const rows = await listAiSessions();
      setSessions(rows);
    } catch (error: any) {
      setSessionsError(error?.message ?? 'Could not load chats');
    } finally {
      setSessionsLoading(false);
    }
  }, [enabled, userId]);

  const openSession = useCallback(
    async (id: string) => {
      if (!id || !enabled) return;
      abortRef.current?.abort();
      setActiveId(id);
      activeIdRef.current = id;
      write(sessionKey(userId ?? ''), id);
      setLoadingSession(true);
      setStreamError(null);
      streamErrorRef.current = null;
      try {
        const detail = await getAiSession(id);
        setMessages(detail.messages);
        setSessions((previous) =>
          previous.map((session) =>
            session.id === id ? { ...session, title: detail.title } : session,
          ),
        );
      } catch (error: any) {
        setStreamError(error?.message ?? 'Could not open this chat');
        setMessages([]);
      } finally {
        setLoadingSession(false);
      }
    },
    [enabled, userId],
  );

  const newChat = useCallback(() => {
    abortRef.current?.abort();
    // Clear the blank-session draft before switching so an old message can
    // never reappear in the composer when starting a new chat.
    draftRef.current = '';
    setDraftState('');
    write(draftKey(userId ?? '', ''), '');
    setActiveId('');
    activeIdRef.current = '';
    write(sessionKey(userId ?? ''), '');
    setMessages([]);
    setStreamError(null);
    streamErrorRef.current = null;
    setAttachments([]);
  }, [userId]);

  const setDraft = useCallback(
    (value: string) => {
      draftRef.current = value;
      setDraftState(value);
      write(draftKey(userId ?? '', activeIdRef.current), value);
    },
    [userId],
  );

  const addAttachments = useCallback((items: AiAttachment[]) => {
    setAttachments((previous) => [...previous, ...items].slice(0, 4));
  }, []);

  const removeAttachment = useCallback((id: string) => {
    setAttachments((previous) => previous.filter((item) => item.id !== id));
  }, []);

  const clearAttachments = useCallback(() => setAttachments([]), []);

  // Restore the last session + draft when the drawer mounts or the user changes.
  useEffect(() => {
    if (!enabled || !userId) return;
    let cancelled = false;
    setSessions([]);
    setMessages([]);
    setActiveId('');
    setStreamError(null);
    const stored = read(sessionKey(userId));
    void refreshSessions().then(() => {
      if (cancelled) return;
      if (stored) void openSession(stored);
    });
    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
  }, [enabled, userId, refreshSessions, openSession]);

  // Drafts are per session so switching chats never loses typing.
  useEffect(() => {
    if (!enabled || !userId) return;
    const stored = read(draftKey(userId, activeId));
    draftRef.current = stored;
    setDraftState(stored);
  }, [enabled, userId, activeId]);

  const patchAssistant = useCallback(
    (id: string, patch: (message: AiChatMessage) => AiChatMessage) => {
      setMessages((previous) => previous.map((message) => (message.id === id ? patch(message) : message)));
    },
    [],
  );

  const handleEvent = useCallback(
    (event: AiStreamEvent, assistantId: string) => {
      if (event.type === 'session') {
        const session = event.session ?? (event as any);
        if (!session?.id) return;
        if (!activeIdRef.current && session.id) {
          setActiveId(session.id);
          activeIdRef.current = session.id;
          write(sessionKey(userId ?? ''), session.id);
        }
        setSessions((previous) =>
          previous.map((item) =>
            item.id === session.id ? { ...item, title: session.title ?? item.title } : item,
          ),
        );
        return;
      }

      if (event.type === 'step-start') {
        patchAssistant(assistantId, (message) => ({
          ...message,
          parts: {
            version: 1,
            ...(message.parts ?? {}),
            steps: [
              ...(message.parts?.steps ?? []),
              { index: event.index, status: 'running', startedAt: event.at, toolCalls: [] },
            ],
          },
        }));
        return;
      }

      if (event.type === 'tool-call') {
        patchAssistant(assistantId, (message) => {
          const steps = [...(message.parts?.steps ?? [])];
          if (!steps.length) {
            steps.push({ index: 0, status: 'running', startedAt: Date.now(), toolCalls: [] });
          }
          const current = { ...steps[steps.length - 1] };
          const call: AiToolCall = {
            toolCallId: event.toolCallId,
            toolName: event.toolName,
            input: event.input,
            startedAt: Date.now(),
          };
          current.toolCalls = [...current.toolCalls, call];
          steps[steps.length - 1] = current;
          return { ...message, parts: { version: 1, ...(message.parts ?? {}), steps } };
        });
        return;
      }

      if (event.type === 'tool-result') {
        patchAssistant(assistantId, (message) => {
          const steps = (message.parts?.steps ?? []).map((step) => ({
            ...step,
            toolCalls: step.toolCalls.map((call) =>
              call.toolCallId === event.toolCallId
                ? {
                    ...call,
                    output: event.output,
                    isError: event.isError,
                    durationMs: event.durationMs,
                  }
                : call,
            ),
          }));
          return { ...message, parts: { version: 1, ...(message.parts ?? {}), steps } };
        });
        return;
      }

      if (event.type === 'text-delta') {
        patchAssistant(assistantId, (message) => ({ ...message, content: message.content + event.text }));
        return;
      }

      if (event.type === 'reasoning') {
        patchAssistant(assistantId, (message) => ({
          ...message,
          parts: {
            version: 1,
            steps: message.parts?.steps ?? [],
            reasoning: `${message.parts?.reasoning ?? ''}${event.text}`,
          },
        }));
        return;
      }

      if (event.type === 'step-finish') {
        patchAssistant(assistantId, (message) => ({
          ...message,
          parts: {
            version: 1,
            ...(message.parts ?? {}),
            steps: (message.parts?.steps ?? []).map((step) =>
              step.index === event.index ? { ...step, status: event.status, endedAt: Date.now() } : step,
            ),
          },
        }));
        return;
      }

      if (event.type === 'task-start') {
        patchAssistant(assistantId, (message) => {
          const tasks = [...(message.parts?.tasks ?? [])];
          const next = {
            id: event.id,
            label: event.label,
            kind: event.kind,
            status: 'running' as const,
            startedAt: event.at ?? Date.now(),
            index: event.index,
            total: event.total,
          };
          const existing = tasks.findIndex((task) => task.id === event.id);
          if (existing >= 0) tasks[existing] = { ...tasks[existing], ...next };
          else tasks.push(next);
          return {
            ...message,
            parts: { version: 1, ...(message.parts ?? {}), steps: message.parts?.steps ?? [], tasks },
          };
        });
        return;
      }

      if (event.type === 'task-finish') {
        patchAssistant(assistantId, (message) => {
          const tasks = (message.parts?.tasks ?? []).map((task) =>
            task.id === event.id
              ? {
                  ...task,
                  status: event.status,
                  endedAt: event.at ?? Date.now(),
                  durationMs: event.durationMs ?? (event.at ?? Date.now()) - task.startedAt,
                  detail: event.detail ?? task.detail,
                }
              : task,
          );
          return {
            ...message,
            parts: { version: 1, ...(message.parts ?? {}), steps: message.parts?.steps ?? [], tasks },
          };
        });
        return;
      }

      if (event.type === 'notice') {
        patchAssistant(assistantId, (message) => {
          const notices = [...(message.parts?.notices ?? [])];
          if (event.message && !notices.includes(event.message)) notices.push(event.message);
          return {
            ...message,
            parts: { version: 1, ...(message.parts ?? {}), steps: message.parts?.steps ?? [], notices },
          };
        });
        return;
      }

      if (event.type === 'error') {
        streamErrorRef.current = event.message;
        setStreamError(event.message);
        patchAssistant(assistantId, (message) => ({ ...message, error: event.message }));
        return;
      }

      if (event.type === 'done') {
        patchAssistant(assistantId, (message) => ({
          ...message,
          id: event.messageId,
          status: streamErrorRef.current ? 'error' : 'complete',
          usage: event.usage ?? message.usage,
          parts: {
            version: 1,
            ...(message.parts ?? {}),
            steps: (message.parts?.steps ?? []).map((step) =>
              step.status === 'running' ? { ...step, status: 'done', endedAt: Date.now() } : step,
            ),
          },
        }));
      }
    },
    [patchAssistant, userId],
  );

  const runTurn = useCallback(
    async (options: {
      message?: string;
      attachments?: AiAttachment[];
      regenerate?: boolean;
      mode?: AiChatMode;
      planMessageId?: string;
    }) => {
      if (!enabled || sendingRef.current || streamingRef.current) return;
      const turnMode = options.mode ?? mode;
      const planMessageId = options.planMessageId;
      const text =
        String(options.message ?? '').trim() ||
        (planMessageId ? 'Implement the approved plan.' : '');
      const outgoingAttachments = options.regenerate ? [] : options.attachments ?? [];
      if (!options.regenerate && !text && !outgoingAttachments.length) return;

      // Clear the composer immediately on a normal send (before any network
      // await or streaming) so the message never appears stuck in the box.
      const shouldClearComposer = !options.regenerate && !planMessageId;
      const previousActiveId = activeIdRef.current;
      const previousDraftValue = draftRef.current;
      if (shouldClearComposer) {
        draftRef.current = '';
        setDraftState('');
        write(draftKey(userId ?? '', previousActiveId), '');
      }

      sendingRef.current = true;
      setSending(true);
      setStreamError(null);
      streamErrorRef.current = null;

      let sessionId = activeIdRef.current;
      if (!sessionId) {
        try {
          const created = await createAiSession((text || 'Image inspection').slice(0, 64));
          sessionId = created.id;
          // Move anything typed while the session was being created to the new
          // session's draft key; clear the old blank-session key.
          const leftoverDraft = shouldClearComposer ? draftRef.current : previousDraftValue;
          write(draftKey(userId ?? '', ''), '');
          write(draftKey(userId ?? '', sessionId), leftoverDraft);
          draftRef.current = leftoverDraft;
          setDraftState(leftoverDraft);
          setActiveId(sessionId);
          activeIdRef.current = sessionId;
          write(sessionKey(userId ?? ''), sessionId);
          setSessions((previous) => [
            {
              id: created.id,
              title: created.title,
              createdAt: created.createdAt,
              updatedAt: created.updatedAt,
              lastMessageAt: created.lastMessageAt,
              messageCount: 1,
              preview: text || 'Image inspection',
            },
            ...previous,
          ]);
        } catch (error: any) {
          if (shouldClearComposer) {
            draftRef.current = previousDraftValue;
            setDraftState(previousDraftValue);
            write(draftKey(userId ?? '', previousActiveId), previousDraftValue);
            setAttachments(outgoingAttachments);
          }
          setStreamError(error?.message ?? 'Could not start a chat');
          sendingRef.current = false;
          setSending(false);
          return;
        }
      }

      if (options.regenerate) {
        setMessages((previous) => {
          const lastUserIndex = [...previous].reverse().findIndex((message) => message.role === 'user');
          if (lastUserIndex === -1) return previous;
          return previous.slice(0, previous.length - lastUserIndex);
        });
      } else {
        setMessages((previous) => [
          ...previous,
          {
            id: `user-${Date.now()}`,
            sessionId,
            role: 'user',
            content: text || 'Please inspect the attached image.',
            parts: {
              version: 1,
              steps: [],
              ...(outgoingAttachments.length ? { attachments: outgoingAttachments } : {}),
              ...(turnMode ? { mode: turnMode } : {}),
            },
            status: 'complete',
            model: null,
            usage: null,
            error: null,
            createdAt: now(),
          },
        ]);
      }

      const assistantId = `assistant-${Date.now()}`;
      setMessages((previous) => [...previous, blankAssistant(sessionId, assistantId, turnMode)]);
      setStreaming(true);
      streamingRef.current = true;
      if (shouldClearComposer) setAttachments([]);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamAgentTurn({
          sessionId,
          message: text,
          attachments: outgoingAttachments,
          regenerate: Boolean(options.regenerate),
          mode: turnMode,
          planMessageId,
          signal: controller.signal,
          onEvent: (event) => handleEvent(event, assistantId),
        });
        if (planMessageId && !streamErrorRef.current) {
          setMessages((previous) =>
            previous.map((message) =>
              message.id === planMessageId && message.parts?.mode === 'plan'
                ? { ...message, parts: { ...message.parts, planStatus: 'implemented' } }
                : message,
            ),
          );
        }
      } catch (error: any) {
        if (error?.name === 'AbortError') {
          patchAssistant(assistantId, (message) => ({ ...message, status: 'aborted' }));
        } else {
          const message = error?.message ?? 'The AI request failed';
          streamErrorRef.current = message;
          setStreamError(message);
          patchAssistant(assistantId, (assistant) => ({
            ...assistant,
            status: 'error',
            error: message,
          }));
        }
      } finally {
        setStreaming(false);
        streamingRef.current = false;
        sendingRef.current = false;
        setSending(false);
        abortRef.current = null;
        // Never clear the composer here: the outgoing message was already
        // cleared when sending started, and anything typed while streaming is
        // the user's next draft.
        void refreshSessions();
      }
    },
    [enabled, userId, handleEvent, patchAssistant, refreshSessions, mode],
  );

  const send = useCallback(
    async (message: string, files: AiAttachment[] = []) => {
      await runTurn({ message, attachments: files, mode });
    },
    [runTurn, mode],
  );

  const regenerate = useCallback(async () => {
    const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant');
    const regenMode: AiChatMode = lastAssistant?.parts?.mode === 'plan' ? 'plan' : 'implement';
    await runTurn({ regenerate: true, mode: regenMode });
  }, [runTurn, messages]);

  const implementPlan = useCallback(
    async (message: AiChatMessage) => {
      if (message.parts?.mode !== 'plan' || message.parts.planStatus === 'implemented') return;
      await runTurn({ mode: 'implement', planMessageId: message.id });
    },
    [runTurn],
  );

  const updatePlan = useCallback(
    async (messageId: string, content: string) => {
      const sessionId = activeIdRef.current;
      if (!sessionId) return;
      try {
        const updated = await updateAiPlanMessage(sessionId, messageId, content);
        setMessages((previous) =>
          previous.map((message) => (message.id === messageId ? { ...message, content: updated.content } : message)),
        );
      } catch (error: any) {
        setStreamError(error?.message ?? 'Could not update the plan');
      }
    },
    [],
  );

  const editMessage = useCallback(
    async (message: AiChatMessage) => {
      if (sendingRef.current || streamingRef.current) return;
      try {
        const detail = await deleteAiMessage(message.sessionId, message.id, 'after');
        setMessages(detail.messages);
        if (message.role === 'user') {
          setDraft(message.content);
          setAttachments(message.parts?.attachments ?? []);
          window.setTimeout(() => {
            document
              .querySelector<HTMLTextAreaElement>('textarea[aria-label="Message the school agent"]')
              ?.focus();
          }, 60);
        }
        void refreshSessions();
      } catch (error: any) {
        setStreamError(error?.message ?? 'Could not edit this message');
      }
    },
    [setDraft, refreshSessions],
  );

  const deleteMessage = useCallback(
    async (message: AiChatMessage) => {
      if (sendingRef.current || streamingRef.current) return;
      try {
        const detail = await deleteAiMessage(message.sessionId, message.id, 'one');
        setMessages(detail.messages);
        void refreshSessions();
      } catch (error: any) {
        setStreamError(error?.message ?? 'Could not delete this message');
      }
    },
    [refreshSessions],
  );

  const forkMessage = useCallback(
    async (message: AiChatMessage) => {
      if (sendingRef.current || streamingRef.current) return;
      try {
        const detail = await forkAiSession(message.sessionId, message.id);
        await refreshSessions();
        await openSession(detail.id);
      } catch (error: any) {
        setStreamError(error?.message ?? 'Could not fork this chat');
      }
    },
    [refreshSessions, openSession],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const rename = useCallback(
    async (id: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      setSessions((previous) => previous.map((session) => (session.id === id ? { ...session, title: clean } : session)));
      try {
        await renameAiSession(id, clean);
      } catch (error: any) {
        setStreamError(error?.message ?? 'Could not rename chat');
        void refreshSessions();
      }
    },
    [refreshSessions],
  );

  const remove = useCallback(
    async (id: string) => {
      try {
        await deleteAiSession(id);
        setSessions((previous) => previous.filter((session) => session.id !== id));
        if (activeIdRef.current === id) newChat();
      } catch (error: any) {
        setStreamError(error?.message ?? 'Could not delete chat');
      }
    },
    [newChat],
  );

  return {
    sessions,
    sessionsLoading,
    sessionsError,
    messages,
    activeId,
    loadingSession,
    streaming,
    sending,
    streamError,
    mode,
    setMode,
    draft,
    setDraft,
    attachments,
    addAttachments,
    removeAttachment,
    clearAttachments,
    send,
    stop,
    regenerate,
    implementPlan,
    updatePlan,
    editMessage,
    deleteMessage,
    forkMessage,
    newChat,
    openSession,
    rename,
    remove,
    refreshSessions,
  };
}
