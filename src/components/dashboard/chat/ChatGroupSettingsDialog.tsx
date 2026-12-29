import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, Loader2, Settings2, Sparkles, X } from 'lucide-react';
import { apiPatch } from '@/lib/api';

export interface ChatAiGroupSettings {
  mode: 'off' | 'mentions' | 'autonomous';
  playfulness: number;
  replyChance: number;
  cooldownSeconds: number;
  instructions: string;
  emojis: boolean;
}

export const DEFAULT_CHAT_AI_SETTINGS: ChatAiGroupSettings = {
  mode: 'mentions',
  playfulness: 55,
  replyChance: 35,
  cooldownSeconds: 45,
  instructions: '',
  emojis: true,
};

export const resolveAiSettings = (
  raw?: Partial<ChatAiGroupSettings> | null,
): ChatAiGroupSettings => ({
  ...DEFAULT_CHAT_AI_SETTINGS,
  ...(raw ?? {}),
});

const playfulnessLabel = (value: number) =>
  value <= 25
    ? 'Calm & professional'
    : value <= 50
      ? 'Warm & friendly'
      : value <= 75
        ? 'Playful & witty'
        : 'Full comedian mode 😂';

const MODE_OPTIONS: Array<{
  id: ChatAiGroupSettings['mode'];
  label: string;
  hint: string;
}> = [
  { id: 'off', label: 'Off', hint: 'AI stays silent in this group.' },
  { id: 'mentions', label: 'Mention only', hint: 'Replies when tagged or when someone replies to its message.' },
  {
    id: 'autonomous',
    label: 'Autonomous',
    hint: 'Jumps into the conversation on its own — jokes, banter and quick answers without being tagged.',
  },
];

interface SettingsConversation {
  id: string;
  type: string;
  title?: string | null;
  description?: string | null;
  readOnlyForMembers?: boolean;
  settings?: { ai?: Partial<ChatAiGroupSettings> | null } | null;
}

export const ChatGroupSettingsDialog = ({
  open,
  conversation,
  onClose,
  onSaved,
}: {
  open: boolean;
  conversation: SettingsConversation | null;
  onClose: () => void;
  onSaved: (updated: any) => void;
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [readOnlyForMembers, setReadOnlyForMembers] = useState(false);
  const [ai, setAi] = useState<ChatAiGroupSettings>(DEFAULT_CHAT_AI_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !conversation) return;
    setTitle(conversation.title ?? '');
    setDescription(conversation.description ?? '');
    setReadOnlyForMembers(Boolean(conversation.readOnlyForMembers));
    setAi(resolveAiSettings(conversation.settings?.ai));
    setBusy(false);
    setError(null);
  }, [open, conversation]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (typeof document === 'undefined') return null;

  const patchAi = (patch: Partial<ChatAiGroupSettings>) =>
    setAi((current) => ({ ...current, ...patch }));

  const save = async () => {
    if (!conversation || busy) return;
    setBusy(true);
    setError(null);
    try {
      let updated: any = null;
      const infoChanged =
        title.trim() !== (conversation.title ?? '') ||
        description.trim() !== (conversation.description ?? '') ||
        readOnlyForMembers !== Boolean(conversation.readOnlyForMembers);
      if (infoChanged) {
        const infoRes = await apiPatch<SettingsConversation>(
          `/chat/conversations/${conversation.id}`,
          {
            title: title.trim(),
            description: description.trim(),
            readOnlyForMembers,
          },
        );
        updated = infoRes.data;
      }
      const aiRes = await apiPatch<SettingsConversation>(
        `/chat/conversations/${conversation.id}/settings`,
        { ai },
      );
      updated = aiRes.data;
      onSaved(updated);
      onClose();
    } catch (err: any) {
      setError(err?.message ?? 'Could not save group settings');
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && conversation && (
        <motion.div
          className="fixed inset-0 z-[220] flex items-end justify-center sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <button
            type="button"
            aria-label="Close group settings"
            onClick={() => {
              if (!busy) onClose();
            }}
            className="absolute inset-0 bg-brand-900/45"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Group settings"
            initial={{ y: 30, opacity: 0.6, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-white sm:max-w-lg sm:rounded-3xl"
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
                  <Settings2 size={12} aria-hidden="true" /> Group settings
                </p>
                <h3 className="truncate font-display text-base font-extrabold text-ink">
                  {title.trim() || conversation.title || 'Group chat'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!busy) onClose();
                }}
                aria-label="Close group settings"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:bg-cream hover:text-ink"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
              <section className="space-y-3">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">
                  Group profile
                </p>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold text-ink">Group name</span>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={100}
                    className="min-h-11 w-full rounded-xl border border-line bg-white px-3 text-base outline-none focus:border-brand-500 sm:text-sm"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold text-ink">Description</span>
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={2}
                    maxLength={300}
                    placeholder="What is this group about?"
                    className="w-full resize-y rounded-xl border border-line bg-white px-3 py-2 text-base outline-none focus:border-brand-500 sm:text-sm"
                  />
                </label>
                <label className="flex items-start justify-between gap-3 rounded-xl border border-line bg-cream/50 px-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-ink">Only admins can post</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                      Turns this group into a read-only announcement channel for members.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={readOnlyForMembers}
                    onChange={(event) => setReadOnlyForMembers(event.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-brand-700"
                  />
                </label>
              </section>

              <section className="space-y-3 rounded-2xl border border-line bg-cream/40 p-3">
                <div className="flex items-start gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
                    <Bot size={15} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-ink">LearnwithuncleteeAI in this group</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted">
                      Control how the AI assistant behaves here. Changes apply instantly for everyone.
                    </p>
                  </div>
                </div>

                <div className="grid gap-1.5" role="radiogroup" aria-label="AI assistant mode">
                  {MODE_OPTIONS.map((option) => {
                    const active = ai.mode === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => patchAi({ mode: option.id })}
                        className={`rounded-xl border px-3 py-2.5 text-left transition ${
                          active
                            ? 'border-brand-500 bg-white ring-1 ring-brand-500'
                            : 'border-line bg-white/60 hover:border-brand-300'
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-ink">{option.label}</span>
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              active ? 'border-brand-600 bg-brand-600' : 'border-line bg-white'
                            }`}
                          >
                            {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                          </span>
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                          {option.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {ai.mode !== 'off' && (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-ink">Playfulness</span>
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800">
                          {playfulnessLabel(ai.playfulness)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={ai.playfulness}
                        onChange={(event) => patchAi({ playfulness: Number(event.target.value) })}
                        className="w-full accent-brand-700"
                        aria-label="AI playfulness"
                      />
                      <div className="flex justify-between text-[9px] font-semibold uppercase tracking-wide text-muted">
                        <span>Chill</span>
                        <span>Comedian</span>
                      </div>
                    </div>

                    {ai.mode === 'autonomous' && (
                      <>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block">
                            <span className="mb-1 flex items-center justify-between text-[11px] font-bold text-ink">
                              Reply chance <span className="text-muted">{ai.replyChance}%</span>
                            </span>
                            <input
                              type="range"
                              min={10}
                              max={90}
                              step={5}
                              value={ai.replyChance}
                              onChange={(event) =>
                                patchAi({ replyChance: Number(event.target.value) })
                              }
                              className="w-full accent-brand-700"
                              aria-label="Autonomous reply chance"
                            />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11px] font-bold text-ink">
                              Cooldown (seconds)
                            </span>
                            <input
                              type="number"
                              min={10}
                              max={600}
                              step={5}
                              value={ai.cooldownSeconds}
                              onChange={(event) =>
                                patchAi({
                                  cooldownSeconds: Math.max(
                                    10,
                                    Math.min(600, Number(event.target.value) || 45),
                                  ),
                                })
                              }
                              className="min-h-10 w-full rounded-xl border border-line bg-white px-3 text-base outline-none focus:border-brand-500 sm:text-sm"
                            />
                          </label>
                        </div>
                        <p className="flex items-start gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-[10px] leading-snug text-muted">
                          <Sparkles size={12} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
                          In Autonomous mode the AI may chime in on its own with jokes, banter and quick
                          answers — and it can see and reply to images too. It respects the cooldown,
                          never double-texts, and switches to a kind, helpful reply for serious or
                          sensitive messages.
                        </p>
                      </>
                    )}

                    <label className="flex items-start justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2.5">
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-ink">Use emojis</span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                          Let the AI sprinkle natural emojis into casual replies.
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={ai.emojis}
                        onChange={(event) => patchAi({ emojis: event.target.checked })}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-brand-700"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block text-[11px] font-bold text-ink">
                        Custom personality notes
                      </span>
                      <textarea
                        value={ai.instructions}
                        onChange={(event) => patchAi({ instructions: event.target.value })}
                        rows={Math.min(14, Math.max(3, Math.ceil(ai.instructions.length / 64) + 1))}
                        placeholder="e.g. Tease Mr. Hope about homework, hype up the football team, keep replies short and Naija-flavoured. Paste as much as you like — personality, house rules, FAQs, staff names, inside jokes…"
                        className="max-h-80 min-h-[84px] w-full resize-y overflow-y-auto rounded-xl border border-line bg-white px-3 py-2 text-base leading-relaxed outline-none focus:border-brand-500 sm:text-sm"
                      />
                      <span className="mt-1 flex items-center justify-between gap-2 text-[10px] text-muted">
                        <span>Paste as much text as you like — long notes are saved in full.</span>
                        <span className="shrink-0 tabular-nums">
                          {ai.instructions.length.toLocaleString()} characters
                        </span>
                      </span>
                    </label>
                  </>
                )}
              </section>

              {error && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                  {error}
                </p>
              )}
            </div>

            <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line px-4 py-3">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="min-h-10 rounded-full border border-line px-4 text-xs font-bold text-muted hover:text-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void save()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-brand-900 px-5 text-xs font-extrabold text-lime-accent hover:bg-brand-700 disabled:opacity-60"
              >
                {busy && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
                {busy ? 'Saving…' : 'Save settings'}
              </button>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
