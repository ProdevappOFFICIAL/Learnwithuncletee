import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Camera, FileText, LoaderCircle, Paperclip, SendHorizontal, Square, UploadCloud, X } from 'lucide-react';
import type { AiAttachment, AiChatMode } from '@/lib/aiChat';
import { CHAT_FILE_ACCEPT, CHAT_FILE_BADGES, chatFileKind } from '@/lib/aiFiles';

const MAX_MESSAGE_CHARS = 32_000;

export const ChatComposer = ({
  value,
  onChange,
  onSend,
  onStop,
  streaming,
  sending = false,
  mode,
  onModeChange,
  disabled,
  autoFocus,
  attachments = [],
  onRemoveAttachment,
  onUploadFiles,
  uploading,
  onOpenCamera,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  streaming: boolean;
  sending?: boolean;
  mode: AiChatMode;
  onModeChange: (mode: AiChatMode) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  attachments?: AiAttachment[];
  onRemoveAttachment?: (id: string) => void;
  onUploadFiles?: (files: File[]) => void;
  uploading?: boolean;
  onOpenCamera?: () => void;
}) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragActive, setDragActive] = useState(false);

  const canSend = (value.trim().length > 0 || attachments.length > 0) && !streaming && !sending && !disabled && !uploading;
  const busy = streaming || sending;
  const canAttach = !disabled && !uploading && !busy && attachments.length < 4;

  // If a file is dropped outside the composer (or the drag is cancelled), make
  // sure the drop overlay never gets stuck on screen.
  useEffect(() => {
    if (!dragActive) return;
    const clear = () => {
      dragDepth.current = 0;
      setDragActive(false);
    };
    window.addEventListener('drop', clear);
    window.addEventListener('dragend', clear);
    return () => {
      window.removeEventListener('drop', clear);
      window.removeEventListener('dragend', clear);
    };
  }, [dragActive]);

  const hasFiles = (event: DragEvent<HTMLDivElement>) =>
    Array.from(event.dataTransfer?.types ?? []).includes('Files');

  const onDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepth.current += 1;
    if (!disabled) setDragActive(true);
  };
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = canAttach ? 'copy' : 'none';
  };
  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragActive(false);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepth.current = 0;
    setDragActive(false);
    if (!canAttach) return;
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length) onUploadFiles?.(files);
  };

  return (
    <div
      className="relative border-t border-line bg-white px-3 py-3 sm:px-4"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      data-ai-composer=""
    >
      {dragActive && (
        <div
          className="pointer-events-none absolute inset-1.5 z-20 flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-brand-500 bg-brand-50/95 px-4 text-center shadow-inner"
          role="status"
          aria-live="polite"
        >
          <UploadCloud size={24} aria-hidden="true" className="text-brand-700" />
          <p className="text-sm font-extrabold text-brand-900">
            {canAttach ? 'Drop files here to attach' : 'Upload limit reached or busy'}
          </p>
          <p className="text-[11px] font-semibold leading-4 text-brand-800/80">
            {canAttach
              ? 'PDF, Word, Excel, CSV, PowerPoint, text or images · max 4 files'
              : 'Wait for the current upload/response to finish, or remove an attachment first.'}
          </p>
        </div>
      )}

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-muted">
          Mode
          <select
            value={mode}
            onChange={(event) => onModeChange(event.target.value as AiChatMode)}
            disabled={busy || disabled}
            aria-label="Assistant mode"
            className="min-h-9 rounded border border-line bg-white px-2 text-[11px] font-bold normal-case tracking-normal text-ink outline-none focus:border-brand-500 disabled:opacity-60"
          >
            <option value="implement">Implement</option>
            <option value="plan">Plan</option>
          </select>
        </label>
        <span className={`text-[10px] font-semibold ${mode === 'plan' ? 'text-amber-800' : 'text-brand-700'}`}>
          {mode === 'plan' ? 'Plan only · no changes will be made' : 'Can create and edit school records'}
        </span>
      </div>

      {attachments.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {attachments.map((attachment) => {
            const kind = chatFileKind(attachment);
            const badge = CHAT_FILE_BADGES[kind] ?? 'FILE';
            const isImage = kind === 'image';
            return (
              <span key={attachment.id} className="group relative block overflow-hidden rounded border border-line bg-cream">
                {isImage ? (
                  <a href={attachment.url} target="_blank" rel="noreferrer" title={attachment.name ?? 'Attached image'}>
                    <img src={attachment.url} alt={attachment.name ?? 'Attached image'} className="h-14 w-14 object-cover" />
                  </a>
                ) : (
                  <a
                    href={attachment.url}
                    target="_blank"
                    rel="noreferrer"
                    title={attachment.name ?? `Attached ${badge}`}
                    className="flex h-14 w-14 flex-col items-center justify-center gap-0.5 bg-brand-50 text-brand-800 hover:bg-brand-100"
                  >
                    <FileText size={18} aria-hidden="true" />
                    <span className="text-[8px] font-extrabold uppercase tracking-wide">{badge}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveAttachment?.(attachment.id)}
                  aria-label={isImage ? 'Remove attached image' : `Remove attached ${badge}`}
                  className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-900/80 text-white hover:bg-rose-600"
                >
                  <X size={11} aria-hidden="true" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      <div className="flex items-end gap-1.5 rounded border border-line bg-white px-2 py-2 focus-within:border-brand-500">
        <input
          ref={fileRef}
          type="file"
          accept={CHAT_FILE_ACCEPT}
          multiple
          className="hidden"
          aria-label="Upload images or files"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            if (files.length) onUploadFiles?.(files);
            event.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={!canAttach}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-brand-800 hover:bg-brand-50 disabled:opacity-40"
          aria-label="Upload images or files"
          title="Upload files: PDF, Word, Excel, PowerPoint, text, images (max 4)"
        >
          {uploading ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <Paperclip size={17} aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={onOpenCamera}
          disabled={!canAttach}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-brand-800 hover:bg-brand-50 disabled:opacity-40"
          aria-label="Snap a photo"
          title="Snap a photo"
        >
          <Camera size={17} aria-hidden="true" />
        </button>
        <textarea
          ref={ref}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (event.repeat) return;
              if (canSend) onSend();
            }
          }}
          rows={1}
          maxLength={MAX_MESSAGE_CHARS}
          disabled={disabled}
          autoFocus={autoFocus}
          placeholder={
            attachments.length
              ? 'Add a note about the attached files…'
              : mode === 'plan'
              ? 'Describe what you want the assistant to plan…'
              : 'Ask the school agent to create, find, edit or run something…'
          }
          aria-label="Message the school agent"
          className="scroll-db min-h-10 max-h-[180px] flex-1 resize-none bg-transparent px-1 py-1.5 text-sm leading-6 outline-none placeholder:text-muted/70 disabled:opacity-60"
        />
        {streaming ? (
          <button
            type="button"
            onClick={onStop}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-rose-600 text-white hover:bg-rose-700"
            aria-label="Stop the agent"
            title="Stop"
          >
            <Square size={15} fill="currentColor" aria-hidden="true" />
          </button>
        ) : sending ? (
          <button
            type="button"
            disabled
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-500 text-white opacity-60"
            aria-label="Sending message"
            title="Sending…"
          >
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-500 text-white hover:bg-brand-700 disabled:opacity-40"
            aria-label="Send message"
            title="Send"
          >
            <SendHorizontal size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[10px] font-semibold text-muted">
        <span>Enter to send · Shift+Enter for a new line · Drag &amp; drop or attach files (max 4)</span>
        <span className={value.length > MAX_MESSAGE_CHARS - 2000 ? 'text-amber-700' : ''}>
          {attachments.length ? `${attachments.length}/4 files` : value.length ? `${value.length}/${MAX_MESSAGE_CHARS}` : ''}
        </span>
      </div>
    </div>
  );
};
