import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, FileText, Loader2 } from 'lucide-react';
import { Card, ErrorState, LoadingSkeleton, PageHeader, Pill } from '@/components/dashboard/DashboardUI';
import { useResource } from '@/context/AuthContext';
import { ROUTES } from '@/routes/paths';

const PdfMaterialViewer = lazy(() => import('@/components/dashboard/materials/PdfMaterialViewer'));
const DocxMaterialViewer = lazy(() => import('@/components/dashboard/materials/DocxMaterialViewer'));

interface MaterialDetail {
  id: string;
  name: string;
  description?: string | null;
  fileUrl: string;
  fileName?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  createdAt: string;
  previewKind: 'pdf' | 'docx' | 'other';
  class?: { id: string; name: string } | null;
  uploader?: { user_name?: string } | null;
}

const formatSize = (bytes?: number | null) => {
  if (bytes === null || bytes === undefined) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const StudentMaterialViewPage = () => {
  const { id } = useParams<{ id: string }>();
  const material = useResource<MaterialDetail>(
    id ? `/materials/mine/${encodeURIComponent(id)}` : null,
  );

  if (!id) {
    return (
      <div className="space-y-4">
        <Link to={ROUTES.studentMaterials} className="inline-flex items-center text-sm font-bold text-brand-700 hover:underline">
          <ArrowLeft size={15} className="mr-1.5" aria-hidden="true" /> Back to Materials
        </Link>
        <ErrorState message="No material selected." />
      </div>
    );
  }

  const m = material.data;

  return (
    <div className="space-y-5">
      <Link
        to={ROUTES.studentMaterials}
        className="inline-flex items-center text-sm font-bold text-brand-700 hover:underline"
      >
        <ArrowLeft size={15} className="mr-1.5" aria-hidden="true" /> Back to Materials
      </Link>

      {material.loading && !m ? (
        <Card>
          <div className="p-5"><LoadingSkeleton rows={4} /></div>
        </Card>
      ) : material.error || !m ? (
        <Card>
          <div className="p-5">
            <ErrorState message={material.error ?? 'Material not found'} onRetry={material.reload} />
          </div>
        </Card>
      ) : (
        <>
          <PageHeader
            eyebrow="Study · Material viewer"
            title={m.name}
            text={m.description || 'Read this study material directly in your portal.'}
            actions={
              <a
                href={m.fileUrl}
                target="_blank"
                rel="noreferrer"
                download={m.fileName ?? true}
                className="inline-flex min-h-11 items-center rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700"
              >
                <Download size={15} className="mr-2" aria-hidden="true" /> Download
              </a>
            }
          />

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <Pill tone={m.class ? 'emerald' : 'violet'}>{m.class?.name ?? 'All classes'}</Pill>
            <Pill tone="sky">
              {m.previewKind === 'pdf'
                ? 'PDF'
                : m.previewKind === 'docx'
                  ? 'DOCX'
                  : (m.fileName?.split('.').pop()?.toUpperCase() ?? 'FILE')}
            </Pill>
            {m.sizeBytes ? <span>{formatSize(m.sizeBytes)}</span> : null}
            <span>{new Date(m.createdAt).toLocaleDateString()}</span>
          </div>

          {m.previewKind === 'pdf' ? (
            <Suspense
              fallback={
                <div className="flex min-h-[300px] items-center justify-center gap-2 rounded border border-line bg-cream text-sm font-semibold text-muted">
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading PDF viewer…
                </div>
              }
            >
              <PdfMaterialViewer url={`/materials/mine/${encodeURIComponent(m.id)}/file`} title={m.name} />
            </Suspense>
          ) : m.previewKind === 'docx' ? (
            <Suspense
              fallback={
                <div className="flex min-h-[300px] items-center justify-center gap-2 rounded border border-line bg-cream text-sm font-semibold text-muted">
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading document reader…
                </div>
              }
            >
              <DocxMaterialViewer materialId={m.id} title={m.name} />
            </Suspense>
          ) : (
            <Card>
              <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <FileText size={22} aria-hidden="true" />
                </span>
                <p className="font-display text-lg font-extrabold text-ink">Preview is available for PDF and DOCX files</p>
                <p className="max-w-md text-sm text-muted">
                  This file type can be downloaded and opened with its normal app.
                </p>
                <a
                  href={m.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={m.fileName ?? true}
                  className="inline-flex min-h-11 items-center rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700"
                >
                  <Download size={15} className="mr-2" aria-hidden="true" /> Download file
                </a>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
