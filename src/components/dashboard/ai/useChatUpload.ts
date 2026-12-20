import { useCallback, useState } from 'react';
import { tokenStore } from '@/lib/api';
import type { AiAttachment } from '@/lib/aiChat';
import { useAppUploadThing } from '@/lib/uploadthing';

const isSupportedFile = (file: File) =>
  file.type.startsWith('image/') || file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

/**
 * Uploads chat images and PDF documents through the shared UploadThing
 * assignment endpoint. Returns public URLs the server can read; PDFs are
 * text-extracted server-side before the agent sees them.
 */
export function useChatUpload(onError?: (message: string) => void) {
  const [busy, setBusy] = useState(false);
  const { startUpload, isUploading } = useAppUploadThing('assignmentUploader' as any, {
    headers: () => {
      const token = tokenStore.get();
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
    onUploadError: (error: any) => onError?.(error?.message ?? 'File upload failed'),
  } as any);

  const uploadFiles = useCallback(
    async (files: File[]): Promise<AiAttachment[]> => {
      const accepted = files.filter(isSupportedFile).slice(0, 4);
      if (!accepted.length) {
        onError?.('Attach images or PDF files only (up to 4).');
        return [];
      }
      setBusy(true);
      try {
        const uploaded = await startUpload(accepted);
        return (uploaded ?? [])
          .map((file: any, index: number) => {
            const source = accepted[index];
            const isPdf = source?.type === 'application/pdf' || /\.pdf$/i.test(source?.name ?? '');
            return {
              id: crypto.randomUUID(),
              url: file?.ufsUrl ?? file?.url ?? '',
              name: source?.name ?? file?.name,
              mimeType: source?.type || (isPdf ? 'application/pdf' : file?.type || 'image/jpeg'),
              size: source?.size ?? file?.size,
            };
          })
          .filter((attachment: AiAttachment) => /^https?:\/\//i.test(attachment.url));
      } catch (error: any) {
        onError?.(error?.message ?? 'File upload failed');
        return [];
      } finally {
        setBusy(false);
      }
    },
    [onError, startUpload],
  );

  return { uploadFiles, uploading: busy || isUploading };
}
