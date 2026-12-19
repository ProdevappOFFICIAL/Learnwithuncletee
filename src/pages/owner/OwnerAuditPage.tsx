import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Search } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton } from '@/components/dashboard/DashboardUI';
import { apiGet } from '@/lib/api';

interface AuditRow {
  id: string;
  action: string;
  description: string;
  createdAt: string;
  userId?: string | null;
  metadata?: any;
}

const inputClass =
  'min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const OwnerAuditPage = () => {
  const [search, setSearch] = useState('');
  const audit = useQuery({
    queryKey: ['owner-audit'],
    queryFn: async () => (await apiGet<AuditRow[]>('/owner/audit')).data,
    retry: false,
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (audit.data ?? []).filter(
      (row) =>
        !q ||
        row.action.toLowerCase().includes(q) ||
        row.description.toLowerCase().includes(q) ||
        JSON.stringify(row.metadata ?? '').toLowerCase().includes(q),
    );
  }, [audit.data, search]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Owner</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Audit trail</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          The latest 100 audit events across the school, including every owner action. Search by action, description or metadata.
        </p>
      </div>

      <Card>
        <CardHead title="Recent activity" sub="Newest first." />
        <div className="border-b border-line px-5 py-4">
          <div className="relative max-w-md">
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search audit events…"
              aria-label="Search audit events"
              className={`${inputClass} pl-9`}
            />
          </div>
        </div>
        {audit.isPending ? (
          <div className="p-5"><LoadingSkeleton rows={5} /></div>
        ) : audit.isError ? (
          <div className="p-5"><ErrorState message="Could not load the audit trail" onRetry={() => audit.refetch()} /></div>
        ) : rows.length === 0 ? (
          <div className="p-5"><EmptyState message="No audit events match." /></div>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li key={row.id} className="px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-brand-700">{row.action}</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                    <Clock size={10} aria-hidden="true" /> {new Date(row.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink">{row.description}</p>
                {row.metadata && (
                  <details className="mt-1.5">
                    <summary className="cursor-pointer text-[11px] font-bold text-muted hover:text-brand-700">
                      Details
                    </summary>
                    <pre className="mt-1.5 max-h-56 overflow-auto rounded border border-line bg-cream p-3 text-[10px] leading-relaxed text-muted">
                      {JSON.stringify(row.metadata, null, 2)}
                    </pre>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};
