import { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2, Minus, Plus } from 'lucide-react';
import { apiFetch } from '@/lib/api';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

type PdfDoc = import('pdfjs-dist').PDFDocumentProxy;

const PdfPageCanvas = ({
  doc,
  pageNumber,
  scale,
  className,
  onVisible,
  scrollRootRef,
  registerRef,
}: {
  doc: PdfDoc;
  pageNumber: number;
  scale: number;
  className?: string;
  onVisible?: (page: number) => void;
  scrollRootRef?: React.RefObject<HTMLDivElement | null>;
  registerRef?: (el: HTMLDivElement | null) => void;
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: any = null;
    (async () => {
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;
        const viewport = page.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        renderTask = page.render({
          canvas,
          viewport,
          ...(dpr !== 1 ? { transform: [dpr, 0, 0, dpr, 0, 0] } : {}),
        });
        await renderTask.promise;
      } catch (error: any) {
        if (error?.name !== 'RenderingCancelledException') {
          /* page render failed — keep placeholder dimensions */
        }
      }
    })();
    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        /* ignore */
      }
    };
  }, [doc, pageNumber, scale]);

  useEffect(() => {
    if (!onVisible || !wrapperRef.current || !scrollRootRef?.current) return;
    const target = wrapperRef.current;
    const root = scrollRootRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) onVisible(pageNumber);
        }
      },
      { root, threshold: 0.35 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [onVisible, pageNumber, scale, scrollRootRef]);

  return (
    <div
      ref={(el) => {
        wrapperRef.current = el;
        registerRef?.(el);
      }}
      data-pdf-page={pageNumber}
      className={className}
    >
      <canvas ref={canvasRef} className="block" aria-label={`Page ${pageNumber}`} />
    </div>
  );
};

export default function PdfMaterialViewer({ url, title }: { url: string; title: string }) {
  const [doc, setDoc] = useState<PdfDoc | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.15);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    setLoading(true);
    setError(null);
    setDoc(null);
    setNumPages(0);
    (async () => {
      try {
        const response = await apiFetch(url);
        const buffer = await response.arrayBuffer();
        if (cancelled) return;
        loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        const loaded = await loadingTask.promise;
        if (cancelled) return;
        setDoc(loaded);
        setNumPages(loaded.numPages);
        setCurrentPage(1);
      } catch (err: any) {
        if (!cancelled) setError(err?.message ?? 'Could not load this PDF.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      try {
        void loadingTask?.destroy();
      } catch {
        /* ignore */
      }
    };
  }, [url]);

  const pages = useMemo(
    () => Array.from({ length: numPages }, (_, index) => index + 1),
    [numPages],
  );

  const jumpToPage = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    pageRefs.current[pageNumber]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const progress = numPages ? Math.round(((currentPage - 1) / Math.max(1, numPages - 1)) * 100) : 0;

  if (loading) {
    return (
      <div className="flex min-h-[380px] items-center justify-center gap-2 rounded border border-line bg-cream text-sm font-semibold text-muted">
        <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading {title}…
      </div>
    );
  }
  if (error || !doc) {
    return (
      <div role="alert" className="rounded border border-rose-200 bg-rose-50 px-4 py-5 text-sm font-semibold text-rose-800">
        {error ?? 'Could not load this PDF.'} Use the Download button above to open it directly.
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[180px_minmax(0,1fr)]">
      {/* Minimap: page thumbnails + current page / scroll progress */}
      <aside className="flex flex-col rounded border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-muted">Minimap</p>
          <span className="text-[11px] font-bold text-brand-800">
            {currentPage}/{numPages}
          </span>
        </div>
        <div className="max-h-[300px] space-y-1 overflow-y-auto p-2 lg:max-h-[calc(100vh-360px)]">
          {pages.slice(0, 80).map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              onClick={() => jumpToPage(pageNumber)}
              aria-label={`Go to page ${pageNumber}`}
              aria-current={currentPage === pageNumber ? 'page' : undefined}
              className={`flex w-full flex-col items-center gap-1 rounded border p-1.5 transition ${
                currentPage === pageNumber
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-transparent hover:border-line hover:bg-cream'
              }`}
            >
              <PdfPageCanvas
                doc={doc}
                pageNumber={pageNumber}
                scale={0.16}
                className="overflow-hidden rounded-sm bg-white shadow-sm"
              />
              <span className="text-[10px] font-bold text-muted">{pageNumber}</span>
            </button>
          ))}
          {numPages > 80 && (
            <p className="px-1 py-2 text-[10px] text-muted">Thumbnails limited to the first 80 pages.</p>
          )}
        </div>
        <div className="border-t border-line px-3 py-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-50">
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-[10px] font-semibold text-muted">{progress}% scrolled</p>
        </div>
      </aside>

      <div className="min-w-0 rounded border border-line bg-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-white px-3 py-2">
          <p className="truncate text-xs font-bold text-ink">{title}</p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:border-brand-500"
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <span className="w-12 text-center text-[11px] font-bold text-muted">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.4, Number((s + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:border-brand-500"
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div
          ref={scrollRef}
          className="h-[calc(100vh-330px)] min-h-[420px] overflow-auto overscroll-contain p-3 sm:p-5"
        >
          <div className="flex flex-col items-center gap-4">
            {pages.map((pageNumber) => (
              <PdfPageCanvas
                key={pageNumber}
                doc={doc}
                pageNumber={pageNumber}
                scale={scale}
                onVisible={setCurrentPage}
                scrollRootRef={scrollRef}
                registerRef={(el) => {
                  pageRefs.current[pageNumber] = el;
                }}
                className="max-w-full overflow-hidden rounded-sm bg-white shadow-md"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
