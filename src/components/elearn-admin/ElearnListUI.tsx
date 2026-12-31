import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';

export interface ElearnPageMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/**
 * Shared server-side paginated list hook for Elearn admin pages.
 * Calls elearnApi.get('staff', path, { ...query, page, limit }) and reads meta.
 */
export function useElearnPagedList<T = any>(
  key: Array<string | number>,
  path: string,
  query: Record<string, string | number | boolean | undefined> = {},
  opts: { initialLimit?: number } = {},
) {
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(opts.initialLimit ?? 10);
  const queryClient = useQueryClient();
  const queryJson = JSON.stringify(query ?? {});
  const keyJson = JSON.stringify(key);

  useEffect(() => {
    setPage(1);
  }, [queryJson]);

  const queryKey = useMemo(
    () => [...(JSON.parse(keyJson) as Array<string | number>), queryJson, page, limit],
    [keyJson, queryJson, page, limit],
  );

  const q = useQuery({
    queryKey,
    queryFn: async () => {
      const res = await elearnApi.get<T[]>('staff', path, { ...query, page, limit });
      const meta = (res.meta as any) ?? null;
      const rows = res.data ?? [];
      return {
        rows,
        meta: {
          total: Number(meta?.total ?? rows.length) || 0,
          page: Number(meta?.page ?? page) || page,
          limit: Number(meta?.limit ?? limit) || limit,
          pages: Math.max(1, Number(meta?.pages ?? Math.ceil(rows.length / Math.max(1, limit))) || 1),
        } as ElearnPageMeta,
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const meta = q.data?.meta ?? { total: 0, page, limit, pages: 1 };
  const pageCount = Math.max(1, meta.pages || Math.ceil(meta.total / Math.max(1, limit)) || 1);
  const safePage = Math.min(page, pageCount);

  useEffect(() => {
    if (safePage !== page) setPage(safePage);
  }, [safePage, page]);

  return {
    rows: q.data?.rows ?? [],
    total: meta.total,
    page: safePage,
    pageCount,
    limit,
    meta,
    setPage,
    setLimit: (next: number) => {
      setLimitState(next);
      setPage(1);
    },
    resetPage: () => setPage(1),
    isPending: q.isPending,
    isError: q.isError,
    isFetching: q.isFetching,
    refetch: q.refetch,
    invalidate: () =>
      queryClient.invalidateQueries({
        predicate: (query) => String(query.queryKey[0] ?? '') === String(key[0] ?? ''),
      }),
  };
}

export const ElearnPager = ({
  total,
  page,
  pageCount,
  limit,
  onPage,
  onLimit,
  disabled,
  noun = 'record(s)',
  className = 'border-t border-line',
}: {
  total: number;
  page: number;
  pageCount: number;
  limit: number;
  onPage: (next: number) => void;
  onLimit: (next: number) => void;
  disabled?: boolean;
  noun?: string;
  className?: string;
}) => (
  <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs ${className}`}>
    <p className="font-semibold text-muted">
      {total} {noun} · page {page} of {pageCount}
    </p>
    <div className="flex flex-wrap items-center gap-2">
      <label className="inline-flex items-center gap-1.5 font-semibold text-muted">
        Per page
        <select
          value={limit}
          onChange={(event) => onLimit(Number(event.target.value))}
          disabled={disabled}
          aria-label="Rows per page"
          className="min-h-9 rounded border border-line bg-white px-2 text-xs font-bold text-ink disabled:opacity-50"
        >
          {[5, 9, 10, 20, 50, 100].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={disabled || page <= 1}
        onClick={() => onPage(page - 1)}
        className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-3 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:opacity-40"
      >
        <ChevronLeft size={13} aria-hidden="true" /> Prev
      </button>
      <button
        type="button"
        disabled={disabled || page >= pageCount}
        onClick={() => onPage(page + 1)}
        className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-3 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:opacity-40"
      >
        Next <ChevronRight size={13} aria-hidden="true" />
      </button>
    </div>
  </div>
);

export const ElearnBulkBar = ({
  count,
  onClear,
  children,
}: {
  count: number;
  onClear: () => void;
  children: ReactNode;
}) => {
  if (count <= 0) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded border border-brand-200 bg-brand-50 px-3 py-2.5 text-xs">
      <span className="font-extrabold text-brand-900">{count} selected</span>
      <button
        type="button"
        onClick={onClear}
        className="inline-flex items-center gap-1 rounded border border-line bg-white px-2 py-1 text-[10px] font-bold text-muted hover:text-ink"
      >
        <X size={11} aria-hidden="true" /> Clear
      </button>
      <span className="mx-1 h-4 w-px bg-brand-200" aria-hidden="true" />
      {children}
    </div>
  );
};

export const selectAllOnPage = (rows: any[], selected: Set<string>, idKey = 'id') => {
  const allSelected = rows.length > 0 && rows.every((row) => selected.has(String(row[idKey])));
  return allSelected;
};
