import { useEffect, useRef } from 'react';
import { FileText, Loader2, Mic, RotateCw, X } from 'lucide-react';
import { useAppUploadThing } from '@/lib/uploadthing';
import { tokenStore } from '@/lib/api';

export interface PendingUploadJob {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  size: number;
  mimeType: string;
  status: 'uploading' | 'done' | 'error';
  progress: number;
  attachment?: { url: string; name: string; mimeType: string; sizeBytes: number };
  error?: string;
}

export function UploadJobTile({
  job,
  onProgress,
  onComplete,
  onError,
  onRemove,
}: {
  job: PendingUploadJob;
  onProgress: (id: string, progress: number) => void;
  onComplete: (id: string, attachment: { url: string; name: string; mimeType: string; sizeBytes: number }) => void;
  onError: (id: string, message: string) => void;
  onRemove: (id: string) => void;
}) {
  const controllerRef = useRef<AbortController | null>(null);
  if (!controllerRef.current) controllerRef.current = new AbortController();
  const controller = controllerRef.current;
  const startedRef = useRef(false);
  const cancelledRef = useRef(false);
  const activeRef = useRef(false);

  const { startUpload } = useAppUploadThing('chatUploader' as any, {
    headers: () => {
      const token = tokenStore.get();
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
    uploadProgressGranularity: 'fine',
    onUploadProgress: (progress: number) => {
      if (activeRef.current && !cancelledRef.current) onProgress(job.id, progress);
    },
    signal: controller.signal,
  } as any);

  useEffect(() => {
    activeRef.current = true;
    if (startedRef.current) return;
    startedRef.current = true;
    cancelledRef.current = false;
    (async () => {
      try {
        const uploaded = await startUpload([job.file]);
        if (!activeRef.current || cancelledRef.current) return;
        const file = uploaded?.[0] as any;
        const url = file?.ufsUrl ?? file?.url ?? '';
        if (!url) throw new Error('Upload did not return a file URL');
        onComplete(job.id, {
          url,
          name: job.name,
          mimeType: job.mimeType || job.file.type || '',
          sizeBytes: job.size,
        });
      } catch (err: any) {
        if (!activeRef.current || cancelledRef.current) return;
        if (String(err?.name ?? '').includes('Abort') || /abort/i.test(String(err?.message ?? ''))) return;
        onError(job.id, err?.message ?? 'Upload failed');
      }
    })();
    return () => {
      activeRef.current = false;
      // Defer the abort so React StrictMode's dev-only mount/unmount probe
      // doesn't kill a real upload; genuine unmounts still cancel it.
      window.setTimeout(() => {
        if (activeRef.current) return;
        cancelledRef.current = true;
        try {
          controllerRef.current?.abort();
        } catch {
          /* ignore */
        }
      }, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancel = () => {
    cancelledRef.current = true;
    try {
      controllerRef.current?.abort();
    } catch {
      /* ignore */
    }
    onRemove(job.id);
  };

  const isImage = job.mimeType.startsWith('image/');
  const isAudio = job.mimeType.startsWith('audio/') || /\.(webm|m4a|mp3|ogg|wav)$/i.test(job.name);
  const uploading = job.status === 'uploading';
  const pct = Math.max(0, Math.min(100, Math.round(job.progress || 0)));

  if (isImage && job.previewUrl) {
    return (
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-cream">
        <img
          src={job.previewUrl}
          alt={job.name}
          className={`h-full w-full object-cover transition duration-200 ${
            uploading ? 'scale-110 blur-[3px]' : ''
          }`}
        />
        {uploading && (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-brand-900/30 text-[10px] font-extrabold text-white">
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            {pct > 0 ? `${pct}%` : ''}
          </span>
        )}
        {job.status === 'error' && (
          <span className="absolute inset-0 flex items-center justify-center bg-rose-900/55 text-[10px] font-extrabold text-white">
            Failed
          </span>
        )}
        <button
          type="button"
          onClick={cancel}
          aria-label={uploading ? `Cancel upload of ${job.name}` : `Remove ${job.name}`}
          title={uploading ? 'Cancel upload' : 'Remove'}
          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-900/85 text-white hover:bg-rose-700"
        >
          <X size={11} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex min-w-[180px] max-w-[240px] shrink-0 flex-col gap-1 rounded-xl border border-line bg-cream px-2.5 py-2 text-[11px]">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-800">
          {uploading ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : job.status === 'error' ? (
            <RotateCw size={14} className="text-rose-600" aria-hidden="true" />
          ) : isAudio ? (
            <Mic size={14} aria-hidden="true" />
          ) : (
            <FileText size={14} aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold text-ink">{job.name}</span>
          <span className={`block truncate text-[10px] ${job.status === 'error' ? 'text-rose-700' : 'text-muted'}`}>
            {uploading
              ? `Uploading… ${pct}%`
              : job.status === 'error'
                ? job.error || 'Upload failed'
                : 'Ready to send'}
          </span>
        </span>
        <button
          type="button"
          onClick={cancel}
          aria-label={uploading ? `Cancel upload of ${job.name}` : `Remove ${job.name}`}
          title={uploading ? 'Cancel upload' : 'Remove'}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted hover:bg-white hover:text-rose-700"
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>
      {uploading && (
        <div className="h-1 w-full overflow-hidden rounded-full bg-brand-100">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
