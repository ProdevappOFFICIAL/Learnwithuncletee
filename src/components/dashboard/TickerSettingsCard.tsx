import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Save } from 'lucide-react';
import { Card, ErrorState, LoadingSkeleton, Pill } from '@/components/dashboard/DashboardUI';
import {
  DEFAULT_SITE_TICKER,
  SiteTickerPreview,
  type SiteTickerConfig,
} from '@/components/layout/SiteTicker';
import { apiGet, apiPut } from '@/lib/api';

const input =
  'mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const TickerSettingsCard = () => {
  const qc = useQueryClient();
  const ticker = useQuery({
    queryKey: ['site-ticker-settings'],
    queryFn: async () => (await apiGet<SiteTickerConfig>('/settings/ticker')).data,
    staleTime: 30_000,
  });
  const [draft, setDraft] = useState<SiteTickerConfig>({ ...DEFAULT_SITE_TICKER });
  const [messagesText, setMessagesText] = useState(DEFAULT_SITE_TICKER.messages.join('\n'));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticker.data) return;
    setDraft({ ...DEFAULT_SITE_TICKER, ...ticker.data });
    setMessagesText((ticker.data.messages ?? []).join('\n'));
  }, [ticker.data]);

  const update = <K extends keyof SiteTickerConfig>(key: K, value: SiteTickerConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const previewConfig: SiteTickerConfig = {
    ...draft,
    messages: messagesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);
    setError(null);
    setBusy(true);
    try {
      const response = await apiPut<SiteTickerConfig>('/settings/ticker', {
        ...draft,
        messages: previewConfig.messages,
      });
      setDraft({ ...DEFAULT_SITE_TICKER, ...response.data });
      setMessagesText((response.data.messages ?? []).join('\n'));
      setNotice('News ticker saved.');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['site-ticker-settings'] }),
        qc.invalidateQueries({ queryKey: ['site-ticker'] }),
      ]);
    } catch (err: any) {
      setError(err?.message ?? 'Could not save the news ticker');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-700">
            <Megaphone size={14} aria-hidden="true" /> Public website
          </p>
          <h3 className="mt-2 font-display text-lg font-extrabold">News ticker</h3>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Add a scrolling announcement strip at the very top of the public website. One message
            per line; they loop continuously.
          </p>
        </div>
        <Pill tone={draft.enabled ? 'emerald' : 'ink'}>{draft.enabled ? 'Visible' : 'Hidden'}</Pill>
      </div>

      {ticker.isPending ? (
        <div className="mt-4">
          <LoadingSkeleton rows={4} />
        </div>
      ) : ticker.isError ? (
        <div className="mt-4">
          <ErrorState message="Could not load ticker settings" onRetry={() => ticker.refetch()} />
        </div>
      ) : (
        <form onSubmit={save} className="mt-5 space-y-5">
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

          <div className="overflow-hidden rounded border border-line">
            <div className="flex items-center justify-between border-b border-line bg-cream px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted">
              <span>Live preview</span>
              <span>{previewConfig.messages.length} message(s)</span>
            </div>
            {previewConfig.messages.length ? (
              <SiteTickerPreview config={{ ...previewConfig, enabled: true }} />
            ) : (
              <p className="p-4 text-center text-xs text-muted">Add a message to preview the ticker.</p>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <label className="flex items-center gap-3 rounded border border-line px-4 py-3 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(event) => update('enabled', event.target.checked)}
                  className="h-4 w-4 accent-brand-700"
                />
                Show ticker on the public website
              </label>
              <label className="block text-sm font-semibold">
                Messages <span className="font-normal text-muted">(one per line, max 10)</span>
                <textarea
                  value={messagesText}
                  onChange={(event) => setMessagesText(event.target.value)}
                  rows={5}
                  placeholder={'Admissions for 2026/27 are open\nFirst Term resumption: 8 September'}
                  className="mt-1.5 w-full rounded border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Badge label
                  <input
                    value={draft.label}
                    onChange={(event) => update('label', event.target.value)}
                    maxLength={24}
                    placeholder="NEWS"
                    className={input}
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Separator
                  <input
                    value={draft.separator}
                    onChange={(event) => update('separator', event.target.value)}
                    maxLength={6}
                    className={input}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    ['backgroundColor', 'Background'],
                    ['textColor', 'Text'],
                    ['accentColor', 'Accent'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block text-xs font-bold uppercase tracking-wide text-muted">
                    {label}
                    <input
                      type="color"
                      value={draft[key]}
                      onChange={(event) => update(key, event.target.value)}
                      className="mt-1.5 h-11 w-full cursor-pointer rounded border border-line bg-white p-1"
                    />
                  </label>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold text-muted">
                  Speed: {draft.speedSeconds}s per loop
                  <input
                    type="range"
                    min={5}
                    max={120}
                    value={draft.speedSeconds}
                    onChange={(event) => update('speedSeconds', Number(event.target.value))}
                    className="mt-3 w-full accent-brand-700"
                  />
                </label>
                <label className="block text-xs font-bold text-muted">
                  Text size: {draft.fontSize}px
                  <input
                    type="range"
                    min={11}
                    max={30}
                    value={draft.fontSize}
                    onChange={(event) => update('fontSize', Number(event.target.value))}
                    className="mt-3 w-full accent-brand-700"
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Scroll direction
                  <select
                    value={draft.direction}
                    onChange={(event) =>
                      update('direction', event.target.value === 'right' ? 'right' : 'left')
                    }
                    className={input}
                  >
                    <option value="left">Right to left</option>
                    <option value="right">Left to right</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.pauseOnHover}
                    onChange={(event) => update('pauseOnHover', event.target.checked)}
                    className="h-4 w-4 accent-brand-700"
                  />
                  Pause on hover
                </label>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 items-center rounded bg-brand-500 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <Save size={15} className="mr-2" /> {busy ? 'Saving…' : 'Save news ticker'}
          </button>
        </form>
      )}
    </Card>
  );
};
