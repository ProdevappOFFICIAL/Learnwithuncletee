import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Power } from 'lucide-react';
import { Card, CardHead, ErrorState, LoadingSkeleton } from '@/components/dashboard/DashboardUI';
import { apiGet, apiPut } from '@/lib/api';
import type { SitePreset, SiteStatus } from '@/lib/siteStatus';

interface SiteControlPreset {
  key: SitePreset;
  label: string;
  title: string;
  message: string;
  statusCode: number;
}

interface SiteControlData extends SiteStatus {
  saved: { shutdown: boolean; preset: SitePreset; title: string; message: string; statusCode: number };
  presets: SiteControlPreset[];
}

const fieldClass =
  'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const OwnerSiteControlPage = () => {
  const qc = useQueryClient();
  const siteControl = useQuery({
    queryKey: ['owner-site-control'],
    queryFn: async () => (await apiGet<SiteControlData>('/owner/site-control')).data,
    retry: false,
  });

  const [shutdown, setShutdown] = useState(false);
  const [preset, setPreset] = useState<SitePreset>('NONE');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [statusCode, setStatusCode] = useState('503');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!siteControl.data || initialized.current) return;
    const saved = siteControl.data.saved;
    initialized.current = true;
    setShutdown(saved.shutdown);
    setPreset(saved.preset || 'NONE');
    setTitle(saved.title || '');
    setMessage(saved.message || '');
    setStatusCode(String(saved.statusCode || 503));
  }, [siteControl.data]);

  const presets = siteControl.data?.presets ?? [];
  const presetByKey = useMemo(() => new Map(presets.map((item) => [item.key, item])), [presets]);

  const choosePreset = (next: SitePreset) => {
    setPreset(next);
    const details = presetByKey.get(next);
    if (details) {
      setTitle(details.title || '');
      setMessage(details.message || '');
      setStatusCode(String(details.statusCode || 503));
    }
    if (next === 'NONE') setShutdown(false);
    else if (!shutdown) setShutdown(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const currentlyShutdown = Boolean(siteControl.data?.shutdown);
    if (shutdown && !currentlyShutdown) {
      if (
        !window.confirm(
          `Shut down the public website for everyone except the owner?\n\nMode: ${preset}\nVisitors will see: ${title || preset}\n\nOwner login (/prudy) and this console stay available.`,
        )
      ) {
        return;
      }
    }
    if (!shutdown && currentlyShutdown) {
      if (!window.confirm('Restore the public website for all visitors now?')) return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiPut('/owner/site-control', {
        shutdown,
        preset: shutdown ? preset : 'NONE',
        title,
        message,
        statusCode: preset === 'CUSTOM' ? Number(statusCode) : undefined,
      });
      initialized.current = false;
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['owner-site-control'] }),
        qc.invalidateQueries({ queryKey: ['owner-overview'] }),
      ]);
      setNotice(
        shutdown
          ? `Website shut down — visitors now see the "${title || preset}" error page.`
          : 'Public website restored. Visitors can access the site again.',
      );
    } catch (err: any) {
      setError(err?.message ?? 'Could not update site control.');
    } finally {
      setBusy(false);
    }
  };

  const previewCode = preset === 'CUSTOM' ? Number(statusCode) || 503 : presetByKey.get(preset)?.statusCode || 503;
  const previewTitle = title || presetByKey.get(preset)?.title || 'Website unavailable';
  const previewMessage = message || presetByKey.get(preset)?.message || 'The website is temporarily unavailable.';

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Public website</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Kill switch & error page</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Shut down the public website with a custom error page. Only <code>/prudy</code>, <code>/owner</code> and owner actions stay reachable while shutdown is active.
        </p>
      </div>

      {notice && (
        <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
        <Card>
          <CardHead
            title="Website kill switch"
            sub="Choose a preset error page or craft a custom message and HTTP status code."
          />
          {siteControl.isPending ? (
            <div className="p-5"><LoadingSkeleton rows={4} /></div>
          ) : siteControl.isError ? (
            <div className="p-5"><ErrorState message="Could not load site control" onRetry={() => siteControl.refetch()} /></div>
          ) : (
            <form onSubmit={save} className="space-y-4 p-5">
              <label className="flex cursor-pointer items-start gap-3 rounded border border-line bg-cream px-4 py-3">
                <input
                  type="checkbox"
                  checked={shutdown}
                  onChange={(event) => setShutdown(event.target.checked)}
                  className="mt-1 h-4 w-4"
                />
                <span>
                  <span className="block text-sm font-bold text-ink">Shut down the public website</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Blocks the website, APIs and all dashboards for admins, students, teachers, members and parents. Remains available: <code>/prudy</code>, <code>/owner</code> and owner actions.
                  </span>
                </span>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Error page preset
                  <select
                    value={preset}
                    onChange={(event) => choosePreset(event.target.value as SitePreset)}
                    className={fieldClass}
                  >
                    {presets.map((option) => (
                      <option key={option.key} value={option.key}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-semibold">
                  HTTP status code
                  <input
                    type="number"
                    min={400}
                    max={599}
                    value={preset === 'CUSTOM' ? statusCode : String(presetByKey.get(preset)?.statusCode || previewCode)}
                    onChange={(event) => setStatusCode(event.target.value)}
                    disabled={preset !== 'CUSTOM'}
                    className={`${fieldClass} disabled:bg-cream`}
                  />
                </label>
              </div>
              <label className="block text-sm font-semibold">
                Error page title
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={presetByKey.get(preset)?.title || 'Website unavailable'}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold">
                Error page message
                <textarea
                  rows={3}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder={presetByKey.get(preset)?.message || 'The website is temporarily unavailable.'}
                  className="mt-2 w-full rounded border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                />
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className={`inline-flex min-h-11 items-center rounded px-5 text-sm font-bold text-white disabled:opacity-60 ${
                    shutdown ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-500 hover:bg-brand-700'
                  }`}
                >
                  <Power size={15} className="mr-2" aria-hidden="true" />
                  {busy
                    ? 'Saving…'
                    : shutdown
                      ? siteControl.data?.saved.shutdown
                        ? 'Update shutdown page'
                        : 'Shut down website'
                      : siteControl.data?.saved.shutdown
                        ? 'Restore website'
                        : 'Save settings'}
                </button>
                {siteControl.data?.shutdown && (
                  <span className="text-xs font-bold text-rose-700">
                    Website is currently SHUT DOWN — visitors see “{siteControl.data.title}”.
                  </span>
                )}
              </div>
            </form>
          )}
        </Card>

        <Card className="h-fit">
          <CardHead title="Live preview" sub="What visitors see while shutdown is active." />
          <div className="p-5">
            <div className="rounded-lg border border-line bg-[#06170e] px-4 py-8 text-center text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Visitor error screen</p>
              <p className="mt-3 font-display text-5xl font-extrabold text-lime-accent">{previewCode}</p>
              <p className="mt-2 text-base font-extrabold">{previewTitle}</p>
              <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-white/60">{previewMessage}</p>
            </div>
            <ul className="mt-4 space-y-2 text-xs leading-relaxed text-muted">
              <li>• Public SSR pages render this error page and return the configured HTTP status.</li>
              <li>• Non-owner API requests receive the same status and error payload.</li>
              <li>• Owner login <code>/prudy</code> and this console remain online.</li>
              <li>• Device offline exam rooms and owner actions are unaffected.</li>
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
};
