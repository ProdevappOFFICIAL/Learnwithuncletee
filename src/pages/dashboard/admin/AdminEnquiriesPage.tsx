import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, Phone, RefreshCw, Trash2 } from 'lucide-react';
import {
  Card,
  CardHead,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Pill,
  StatTile,
} from '@/components/dashboard/DashboardUI';
import { apiDelete, apiGet, apiPatch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

type EnquiryStatus = 'NEW' | 'CONTACTED' | 'CLOSED';
type EnquiryKind = 'CONTACT' | 'CALLBACK' | 'ADMISSION';

interface EnquiryRow {
  id: string;
  kind: EnquiryKind;
  name: string;
  email?: string | null;
  phone?: string | null;
  topic?: string | null;
  classSought?: string | null;
  preferredTime?: string | null;
  message: string;
  status: EnquiryStatus;
  source: string;
  createdAt: string;
}

interface EnquiryListResponse {
  data: EnquiryRow[];
  meta: { total: number; page: number; limit: number; counts: Record<string, number> };
}

const kindLabel: Record<EnquiryKind, string> = {
  CONTACT: 'General enquiry',
  CALLBACK: 'Callback request',
  ADMISSION: 'Admission enquiry',
};

const statusTone = (status: EnquiryStatus) =>
  status === 'NEW' ? 'amber' : status === 'CONTACTED' ? 'sky' : 'emerald';

const selectClass =
  'min-h-11 rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const AdminEnquiriesPage = () => {
  const qc = useQueryClient();
  const { can } = useAuth();
  const canWrite = can('enquiries.write');
  const [searchParams, setSearchParams] = useSearchParams();
  const focusId = searchParams.get('focus') ?? '';
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ['enquiries', kind, status, search, page],
    queryFn: async () => {
      const res = await apiGet<EnquiryRow[]>('/enquiries', {
        kind: kind || undefined,
        status: status || undefined,
        search: search || undefined,
        page,
        limit: 25,
      });
      return { rows: res.data, meta: (res as any).meta as EnquiryListResponse['meta'] };
    },
  });

  const counts = list.data?.meta?.counts ?? {};
  const total = list.data?.meta?.total ?? 0;
  const limit = list.data?.meta?.limit ?? 25;
  const rows = list.data?.rows ?? [];

  useEffect(() => {
    if (!focusId || !list.data) return;
    const target = document.querySelector<HTMLElement>(`[data-enquiry-id="${focusId}"]`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusId, list.data]);

  const clearFocus = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('focus');
        return next;
      },
      { replace: true },
    );
  };

  const setEnquiryStatus = async (row: EnquiryRow, next: EnquiryStatus) => {
    setBusy(`status:${row.id}`);
    setError(null);
    try {
      await apiPatch(`/enquiries/${row.id}`, { status: next });
      await qc.invalidateQueries({ queryKey: ['enquiries'] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not update enquiry');
    } finally {
      setBusy(null);
    }
  };

  const remove = async (row: EnquiryRow) => {
    if (!window.confirm(`Delete enquiry from ${row.name}?`)) return;
    setBusy(`delete:${row.id}`);
    setError(null);
    try {
      await apiDelete(`/enquiries/${row.id}`);
      await qc.invalidateQueries({ queryKey: ['enquiries'] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete enquiry');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Communication"
        title="Enquiries"
        text="Messages and callback requests from the contact page and the public website assistant."
        actions={
          <button
            type="button"
            onClick={() => void list.refetch()}
            className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 text-sm font-bold text-brand-800 hover:border-brand-500"
          >
            <RefreshCw size={14} className="mr-2" aria-hidden="true" /> Refresh
          </button>
        }
      />

      {!canWrite && (
        <p className="rounded border border-line bg-white px-4 py-3 text-xs font-semibold text-muted">
          View only — secretaries can review enquiries and contact details, while administrators update status or delete entries.
        </p>
      )}

      {focusId && (
        <p className="flex flex-wrap items-center justify-between gap-2 rounded border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800">
          <span>Opened an enquiry from your notifications.</span>
          <button type="button" onClick={clearFocus} className="text-xs font-bold text-brand-700 underline">
            Show all enquiries
          </button>
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-4">
        <StatTile label="New" value={String(counts.NEW ?? 0)} hint="Awaiting follow-up" />
        <StatTile label="Contacted" value={String(counts.CONTACTED ?? 0)} hint="In progress" />
        <StatTile label="Closed" value={String(counts.CLOSED ?? 0)} hint="Resolved" />
        <StatTile label="Showing" value={String(total)} hint="Matching filters" />
      </div>

      <Card>
        <CardHead title="Filter enquiries" sub="Narrow by type, status or search text." />
        <form
          className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
        >
          <select
            value={kind}
            onChange={(event) => {
              setPage(1);
              setKind(event.target.value);
            }}
            className={selectClass}
            aria-label="Filter by enquiry type"
          >
            <option value="">All types</option>
            <option value="CONTACT">General enquiry</option>
            <option value="CALLBACK">Callback request</option>
            <option value="ADMISSION">Admission enquiry</option>
          </select>
          <select
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            className={selectClass}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="CLOSED">Closed</option>
          </select>
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name, email, phone or message…"
            className="min-h-11 min-w-[220px] flex-1 rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
          />
          <button
            type="submit"
            className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700"
          >
            Search
          </button>
          {(kind || status || search) && (
            <button
              type="button"
              onClick={() => {
                setKind('');
                setStatus('');
                setSearch('');
                setSearchInput('');
                setPage(1);
              }}
              className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
            >
              Reset
            </button>
          )}
        </form>

        {error && (
          <p role="alert" className="border-b border-rose-200 bg-rose-50 px-5 py-3 text-sm font-semibold text-rose-800">
            {error}
          </p>
        )}

        {list.isPending ? (
          <div className="p-5"><LoadingSkeleton rows={4} /></div>
        ) : list.isError ? (
          <div className="p-5"><ErrorState message="Could not load enquiries" onRetry={() => list.refetch()} /></div>
        ) : rows.length === 0 ? (
          <div className="p-5"><EmptyState message="No enquiries match these filters." /></div>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li
                key={row.id}
                data-enquiry-id={row.id}
                className={`px-5 py-4 ${
                  focusId === row.id ? 'bg-brand-50 ring-2 ring-inset ring-brand-300' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-base font-extrabold text-ink">{row.name}</p>
                      <Pill tone="violet">{kindLabel[row.kind] ?? row.kind}</Pill>
                      <Pill tone={statusTone(row.status)}>{row.status}</Pill>
                      <span className="text-[11px] text-muted">
                        {new Date(row.createdAt).toLocaleString()} · via {row.source === 'CONTACT_PAGE' ? 'contact page' : 'assistant'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      {row.email && (
                        <a href={`mailto:${row.email}`} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
                          <Mail size={12} aria-hidden="true" /> {row.email}
                        </a>
                      )}
                      {row.phone && (
                        <a href={`tel:${row.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
                          <Phone size={12} aria-hidden="true" /> {row.phone}
                        </a>
                      )}
                      {row.topic && <span>Topic: {row.topic}</span>}
                      {row.classSought && <span>Class: {row.classSought}</span>}
                      {row.preferredTime && <span>Preferred time: {row.preferredTime}</span>}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap rounded border border-line bg-cream px-3 py-2 text-sm text-ink">
                      {row.message}
                    </p>
                  </div>
                  {canWrite && (
                    <div className="flex flex-wrap items-center gap-2">
                      {row.status === 'NEW' && (
                        <button
                          type="button"
                          disabled={busy === `status:${row.id}`}
                          onClick={() => void setEnquiryStatus(row, 'CONTACTED')}
                          className="min-h-9 rounded border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-800 hover:border-sky-400 disabled:opacity-50"
                        >
                          Mark contacted
                        </button>
                      )}
                      {row.status !== 'CLOSED' ? (
                        <button
                          type="button"
                          disabled={busy === `status:${row.id}`}
                          onClick={() => void setEnquiryStatus(row, 'CLOSED')}
                          className="min-h-9 rounded border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 hover:border-emerald-400 disabled:opacity-50"
                        >
                          Close
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy === `status:${row.id}`}
                          onClick={() => void setEnquiryStatus(row, 'NEW')}
                          className="min-h-9 rounded border border-line px-3 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:opacity-50"
                        >
                          Reopen
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy === `delete:${row.id}`}
                        onClick={() => void remove(row)}
                        className="inline-flex min-h-9 items-center rounded border border-rose-200 px-3 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Trash2 size={12} className="mr-1" aria-hidden="true" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {total > limit && (
          <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-xs font-semibold text-muted">
            <span>
              Page {page} · {total} {total === 1 ? 'enquiry' : 'enquiries'}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-9 rounded border border-line px-3 font-bold text-brand-800 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page * limit >= total}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-9 rounded border border-line px-3 font-bold text-brand-800 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
