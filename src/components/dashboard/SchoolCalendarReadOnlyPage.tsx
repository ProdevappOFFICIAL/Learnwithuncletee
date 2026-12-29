import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, PartyPopper, Sun } from 'lucide-react';
import { Card, ErrorState, LoadingSkeleton, PageHeader, Pill } from '@/components/dashboard/DashboardUI';
import { apiGet } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';
import { sessionOptions } from '@/data/dashboard';

type CalendarEntry = { date: string; title?: string; active: boolean };
type CalendarTerm = {
  term: string;
  startsOn: string;
  endsOn: string;
  midtermBreaks: CalendarEntry[];
  publicHolidays: CalendarEntry[];
};
type CalendarResponse = { session: string; terms: CalendarTerm[] };

const fmt = (date: string) => {
  if (!date) return '—';
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

export const SchoolCalendarReadOnlyPage = () => {
  const academic = useAcademicSettings();
  const currentSession = academic.data?.data.session ?? '';
  const currentTerm = academic.data?.data.term ?? '';
  const [session, setSession] = useState('');

  useEffect(() => {
    if (!session && currentSession) setSession(currentSession);
  }, [currentSession, session]);

  const calendar = useQuery({
    queryKey: ['school-calendar-read', session],
    queryFn: async () => (await apiGet<CalendarResponse>('/calendar/read', { session })).data,
    enabled: Boolean(session),
    staleTime: 60_000,
  });

  const sessions = academic.data?.data.sessionOptions ?? sessionOptions();
  const data = calendar.data;
  const today = new Date().toISOString().slice(0, 10);

  const upcoming = (data?.terms ?? [])
    .flatMap((term) => [
      { date: term.startsOn, title: `${term.term} begins`, type: 'Term' },
      { date: term.endsOn, title: `${term.term} ends`, type: 'Term' },
      ...(term.midtermBreaks ?? []).map((entry) => ({
        date: entry.date,
        title: 'Mid-term break',
        type: 'Break',
      })),
      ...(term.publicHolidays ?? []).map((entry) => ({
        date: entry.date,
        title: entry.title || 'Public holiday',
        type: 'Holiday',
      })),
    ])
    .filter((event) => event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="School calendar"
        title="Academic calendar"
        text="Read-only view of the school calendar — term dates, mid-term breaks and public holidays."
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm font-semibold">
            Academic session
            <select
              value={session}
              onChange={(event) => setSession(event.target.value)}
              className="mt-2 min-h-11 min-w-48 rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
            >
              {!sessions.length && <option value="">Loading sessions…</option>}
              {sessions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          {currentSession && session === currentSession && currentTerm && (
            <Pill tone="emerald">Current term: {currentTerm}</Pill>
          )}
          <Pill tone="sky">
            <CalendarDays size={12} className="mr-1 inline" aria-hidden="true" /> Read only
          </Pill>
        </div>
      </Card>

      {calendar.isPending ? (
        <LoadingSkeleton rows={6} />
      ) : calendar.isError || !data ? (
        <ErrorState message="Could not load the school calendar" onRetry={() => calendar.refetch()} />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {data.terms.map((term) => {
              const isCurrent = data.session === currentSession && term.term === currentTerm;
              return (
                <Card key={term.term} className={`p-5 ${isCurrent ? 'border-brand-400 ring-2 ring-brand-100' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">
                        {data.session}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-extrabold text-ink">{term.term}</h3>
                    </div>
                    {isCurrent && <Pill tone="emerald">Current</Pill>}
                  </div>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-3 rounded border border-line bg-cream px-3 py-2">
                      <dt className="text-muted">Starts</dt>
                      <dd className="font-bold text-ink">{fmt(term.startsOn)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded border border-line bg-cream px-3 py-2">
                      <dt className="text-muted">Ends</dt>
                      <dd className="font-bold text-ink">{fmt(term.endsOn)}</dd>
                    </div>
                  </dl>

                  <div className="mt-4 space-y-3">
                    <div>
                      <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-muted">
                        <Sun size={12} aria-hidden="true" /> Mid-term breaks
                      </p>
                      {term.midtermBreaks.length ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-ink">
                          {term.midtermBreaks.map((entry) => (
                            <li key={entry.date} className="rounded bg-amber-50 px-2.5 py-1.5 font-semibold">
                              {fmt(entry.date)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-xs text-muted">None scheduled.</p>
                      )}
                    </div>
                    <div>
                      <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-muted">
                        <PartyPopper size={12} aria-hidden="true" /> Public holidays
                      </p>
                      {term.publicHolidays.length ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-ink">
                          {term.publicHolidays.map((entry) => (
                            <li key={`${entry.date}-${entry.title}`} className="rounded bg-sky-50 px-2.5 py-1.5">
                              <span className="font-semibold">{entry.title || 'Public holiday'}</span>
                              <span className="block text-[10px] text-muted">{fmt(entry.date)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-xs text-muted">None scheduled.</p>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {upcoming.length > 0 && (
            <Card>
              <div className="border-b border-line px-5 py-4">
                <h3 className="font-display text-base font-extrabold text-ink">Upcoming dates</h3>
                <p className="mt-0.5 text-xs text-muted">Next events from {data.session}</p>
              </div>
              <ul className="divide-y divide-line">
                {upcoming.map((event) => (
                  <li key={`${event.date}-${event.title}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="block font-bold text-ink">{event.title}</span>
                      <span className="text-xs text-muted">{fmt(event.date)}</span>
                    </span>
                    <Pill tone={event.type === 'Holiday' ? 'violet' : event.type === 'Break' ? 'amber' : 'emerald'}>
                      {event.type}
                    </Pill>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
