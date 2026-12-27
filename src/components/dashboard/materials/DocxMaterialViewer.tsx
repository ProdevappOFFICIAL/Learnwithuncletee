import { useEffect, useRef, useState } from 'react';
import { Loader2, ListTree } from 'lucide-react';
import { apiFetch } from '@/lib/api';

type OutlineItem = { id: string; text: string; level: number };

export default function DocxMaterialViewer({ materialId, title }: { materialId: string; title: string }) {
  const [html, setHtml] = useState<string | null>(null);
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setHtml(null);
    setOutline([]);
    (async () => {
      try {
        const response = await apiFetch(`/materials/mine/${materialId}/docx`);
        const payload = await response.json();
        if (cancelled) return;
        setHtml(String(payload?.data?.html ?? ''));
      } catch (err: any) {
        if (!cancelled) setError(err?.message ?? 'Could not load this document.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [materialId]);

  useEffect(() => {
    if (html === null) return;
    const root = contentRef.current;
    if (!root) return;
    const headings = Array.from(root.querySelectorAll<HTMLElement>('h1, h2, h3, h4'));
    const items: OutlineItem[] = headings.map((heading, index) => {
      const id = `docx-heading-${index}`;
      heading.id = id;
      return {
        id,
        text: heading.textContent?.trim() || `Heading ${index + 1}`,
        level: Number(heading.tagName.slice(1)) || 1,
      };
    });
    setOutline(items);
    setActiveId(items[0]?.id ?? null);
  }, [html]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setProgress(max > 0 ? Math.round((el.scrollTop / max) * 100) : 0);
  };

  const jumpTo = (id: string) => {
    const root = contentRef.current;
    const target = root?.querySelector<HTMLElement>(`#${id}`);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(id);
  };

  if (loading) {
    return (
      <div className="flex min-h-[380px] items-center justify-center gap-2 rounded border border-line bg-cream text-sm font-semibold text-muted">
        <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading {title}…
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="rounded border border-rose-200 bg-rose-50 px-4 py-5 text-sm font-semibold text-rose-800">
        {error} Use the Download button above to open it directly.
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[200px_minmax(0,1fr)]">
      <aside className="flex flex-col rounded border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-muted">
            <ListTree size={12} aria-hidden="true" /> Minimap
          </p>
          <span className="text-[11px] font-bold text-brand-800">{progress}%</span>
        </div>
        <div className="max-h-[260px] overflow-y-auto p-2 lg:max-h-[calc(100vh-360px)]">
          {outline.length === 0 ? (
            <p className="px-1 py-2 text-[11px] text-muted">No headings in this document.</p>
          ) : (
            <ul className="space-y-0.5">
              {outline.map((item) => (
                <li key={item.id} style={{ paddingLeft: `${Math.max(0, item.level - 1) * 10}px` }}>
                  <button
                    type="button"
                    onClick={() => jumpTo(item.id)}
                    className={`w-full rounded px-2 py-1.5 text-left text-[11px] leading-snug transition ${
                      activeId === item.id
                        ? 'bg-brand-50 font-bold text-brand-900'
                        : 'text-muted hover:bg-cream hover:text-ink'
                    }`}
                  >
                    {item.text}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t border-line px-3 py-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-50">
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-[10px] font-semibold text-muted">Scroll position</p>
        </div>
      </aside>

      <div className="min-w-0 overflow-hidden rounded border border-line bg-white">
        <div className="border-b border-line bg-white px-4 py-2">
          <p className="truncate text-xs font-bold text-ink">{title}</p>
        </div>
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="h-[calc(100vh-330px)] min-h-[420px] overflow-y-auto overscroll-contain px-4 py-5 sm:px-8"
        >
          <div
            ref={contentRef}
            className="material-docx mx-auto max-w-3xl"
            // HTML is generated server-side from DOCX and sanitised with an allowlist before it reaches here.
            dangerouslySetInnerHTML={{ __html: html ?? '' }}
          />
        </div>
      </div>
    </div>
  );
}
