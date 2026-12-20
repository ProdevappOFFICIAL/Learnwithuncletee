import { useCallback, useState } from 'react';
import { tokenStore } from '@/lib/api';
import type { AiAttachment } from '@/lib/aiChat';
import { useAppUploadThing } from '@/lib/uploadthing';
import { chatFileKind, isSupportedChatFile, LEGACY_FILE_MESSAGE } from '@/lib/aiFiles';

/**
 * Uploads chat attachments (images, PDF, Word, Excel, PowerPoint, text files)
 * through the dedicated UploadThing endpoint. Returns public URLs the server
 * reads and text-extracts before the agent sees them.
 */
export function useChatUpload(onError?: (message: string) => void) {
  const [busy, setBusy] = useState(false);
  const { startUpload, isUploading } = useAppUploadThing('aiChatUploader' as any, {
    headers: () => {
      const token = tokenStore.get();
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
    onUploadError: (error: any) => onError?.(error?.message ?? 'File upload failed'),
  } as any);

  const uploadFiles = useCallback(
    async (files: File[]): Promise<AiAttachment[]> => {
      const legacy = files.filter((file) => chatFileKind(file) === 'legacy');
      const supported = files.filter(isSupportedChatFile);
      const unsupported = files.filter((file) => {
        const kind = chatFileKind(file);
        return kind !== 'legacy' && kind === 'unknown';
      });
      if (legacy.length) onError?.(LEGACY_FILE_MESSAGE);
      else if (unsupported.length) {
        onError?.('Unsupported file type. Attach PDF, Word (.docx), Excel (.xlsx/.csv), PowerPoint (.pptx), text or image files.');
      }
      const accepted = supported.slice(0, 4);
      if (!accepted.length) return [];
      setBusy(true);
      try {
        const uploaded = await startUpload(accepted);
        return (uploaded ?? [])
          .map((file: any, index: number) => {
            const source = accepted[index];
            const kind = chatFileKind(source);
            return {
              id: crypto.randomUUID(),
              url: file?.ufsUrl ?? file?.url ?? '',
              name: source?.name ?? file?.name,
              mimeType: source?.type || file?.type || 'application/octet-stream',
              size: source?.size ?? file?.size,
              attachmentKind: kind,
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
