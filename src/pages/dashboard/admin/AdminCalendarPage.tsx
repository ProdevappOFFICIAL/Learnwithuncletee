import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Plus, Save, Trash2 } from 'lucide-react';
import { Card, CardHead, ErrorState, LoadingSkeleton, PageHeader, Pill } from '@/components/dashboard/DashboardUI';
import { apiGet, apiPut } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';

type CalendarEntry = { date: string; title?: string; active: boolean };
type CalendarTerm = {
  term: string;
  startsOn: string;
  endsOn: string;
  midtermBreaks: CalendarEntry[];
  publicHolidays: CalendarEntry[];
};
type CalendarResponse = { session: string; terms: CalendarTerm[] };

const input = 'min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const AdminCalendarPage = () => {
  const qc = useQueryClient();
  const academic = useAcademicSettings();
  const currentSession = academic.data?.data.session ?? '';
  const currentTerm = academic.data?.data.term ?? '';
  const [session, setSession] = useState('');
  const [terms, setTerms] = useState<CalendarTerm[]>([]);
  const [breakDraft, setBreakDraft] = useState<Record<string, string>>({});
  const [holidayDraft, setHolidayDraft] = useState<Record<string, { date: string; title: string }>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session && academic.data?.data.session) setSession(academic.data.data.session);
  }, [academic.data?.data.session, session]);

  const calendar = useQuery({
    queryKey: ['academic-calendar', session],
    queryFn: async () => (await apiGet<CalendarResponse>('/calendar', { session })).data,
    enabled: Boolean(session),
  });

  useEffect(() => {
    if (calendar.data?.terms) {
      setTerms(calendar.data.terms.map((term) => ({
        ...term,
        midtermBreaks: term.midtermBreaks ?? [],
        publicHolidays: term.publicHolidays ?? [],
      })));
    }
  }, [calendar.data]);

  const patchTerm = (termName: string, patch: Partial<CalendarTerm>) => {
    setTerms((rows) => rows.map((row) => (row.term === termName ? { ...row, ...patch } : row)));
  };

  const addBreak = (termName: string) => {
    const date = breakDraft[termName];
    if (!date) return;
    const term = terms.find((row) => row.term === termName);
    if (!term) return;
    if (term.midtermBreaks.some((entry) => entry.date === date)) return;
    patchTerm(termName, { midtermBreaks: [...term.midtermBreaks, { date, active: true }] });
    setBreakDraft((prev) => ({ ...prev, [termName]: '' }));
  };

  const addHoliday = (termName: string) => {
    const draft = holidayDraft[termName] ?? { date: '', title: '' };
    if (!draft.date || !draft.title.trim()) return;
    const term = terms.find((row) => row.term === termName);
    if (!term) return;
    if (term.publicHolidays.some((entry) => entry.date === draft.date && entry.title === draft.title.trim())) return;
    patchTerm(termName, {
      publicHolidays: [...term.publicHolidays, { date: draft.date, title: draft.title.trim(), active: true }],
    });
    setHolidayDraft((prev) => ({ ...prev, [termName]: { date: '', title: '' } }));
  };

  const save = async () => {
    if (!session || terms.length !== 3) return;
    setBusy(true);
    setNotice(null);
    try {
      await apiPut('/calendar', { session, terms });
      await qc.invalidateQueries({ queryKey: ['academic-calendar', session] });
      await qc.invalidateQueries({ queryKey: ['academic-settings'] });
      setNotice('School calendar saved.');
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not save the calendar');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings · Academics"
        title="School Calendar"
        text="Term durations, mid-term breaks and public holidays for each academic session."
        actions={
          <button type="button" onClick={save} disabled={busy || !terms.length} className="inline-flex min-h-11 items-center rounded bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
            <Save size={16} className="mr-2" /> {busy ? 'Saving…' : 'Save calendar'}
          </button>
        }
      />

      {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}

      <Card className="p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm font-semibold">
            Academic session
            <select value={session} onChange={(event) => setSession(event.target.value)} className={`${input} mt-2 min-w-48`}>
              {(academic.data?.data.sessionOptions ?? []).map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
          <Pill tone="sky"><CalendarDays size={12} className="mr-1 inline" /> Structured calendar</Pill>
          {session === currentSession && currentTerm && (
            <Pill tone="emerald">Settings current term: {currentTerm}</Pill>
          )}
        </div>
      </Card>

      {calendar.isPending ? (
        <LoadingSkeleton rows={5} />
      ) : calendar.isError ? (
        <ErrorState message="Could not load the school calendar" onRetry={() => calendar.refetch()} />
      ) : (
        <div className="overflow-x-auto rounded border border-line bg-white">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="bg-brand-50/60 text-[11px] uppercase tracking-widest text-brand-700">
                <th className="w-40 border-b border-line px-4 py-3">Item</th>
                {terms.map((term) => (
                  <th key={term.term} className="border-b border-l border-line px-4 py-3">
                    <span className="flex flex-wrap items-center gap-2">
                      {term.term}
                      {session === currentSession && term.term === currentTerm && (
                        <Pill tone="emerald">Current</Pill>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="align-top">
                <th className="border-b border-line px-4 py-4 text-left text-xs font-bold uppercase tracking-widest text-muted">Duration</th>
                {terms.map((term) => (
                  <td key={term.term} className="border-b border-l border-line px-4 py-4">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] font-bold text-muted">Start
                        <input type="date" value={term.startsOn} onChange={(event) => patchTerm(term.term, { startsOn: event.target.value })} className={`${input} mt-1`} />
                      </label>
                      <label className="text-[11px] font-bold text-muted">Stop
                        <input type="date" value={term.endsOn} onChange={(event) => patchTerm(term.term, { endsOn: event.target.value })} className={`${input} mt-1`} />
                      </label>
                    </div>
                  </td>
                ))}
              </tr>

              <tr className="align-top">
                <th className="border-b border-line px-4 py-4 text-left text-xs font-bold uppercase tracking-widest text-muted">Mid-term break</th>
                {terms.map((term) => (
                  <td key={term.term} className="border-b border-l border-line px-4 py-4">
                    <div className="space-y-2">
                      {term.midtermBreaks.map((entry, index) => (
                        <label key={`${entry.date}-${index}`} className="flex items-center gap-2 rounded bg-cream px-2.5 py-2 text-xs">
                          <input
                            type="checkbox"
                            checked={entry.active}
                            onChange={(event) => patchTerm(term.term, {
                              midtermBreaks: term.midtermBreaks.map((row, rowIndex) => rowIndex === index ? { ...row, active: event.target.checked } : row),
                            })}
                          />
                          <span className="flex-1 font-semibold">{entry.date}</span>
                          <button type="button" aria-label={`Remove ${entry.date}`} onClick={() => patchTerm(term.term, { midtermBreaks: term.midtermBreaks.filter((_, rowIndex) => rowIndex !== index) })} className="text-rose-600 hover:text-rose-800">
                            <Trash2 size={13} />
                          </button>
                        </label>
                      ))}
                      <div className="flex gap-2">
                        <input type="date" value={breakDraft[term.term] ?? ''} onChange={(event) => setBreakDraft((prev) => ({ ...prev, [term.term]: event.target.value }))} className={input} aria-label={`Add mid-term break date for ${term.term}`} />
                        <button type="button" onClick={() => addBreak(term.term)} className="inline-flex min-h-11 items-center rounded border border-line px-3 text-xs font-bold hover:border-brand-500 hover:text-brand-700">
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </td>
                ))}
              </tr>

              <tr className="align-top">
                <th className="px-4 py-4 text-left text-xs font-bold uppercase tracking-widest text-muted">Public holidays</th>
                {terms.map((term) => (
                  <td key={term.term} className="border-l border-line px-4 py-4">
                    <div className="space-y-2">
                      {term.publicHolidays.map((entry, index) => (
                        <label key={`${entry.date}-${entry.title}-${index}`} className="flex items-center gap-2 rounded bg-cream px-2.5 py-2 text-xs">
                          <input
                            type="checkbox"
                            checked={entry.active}
                            onChange={(event) => patchTerm(term.term, {
                              publicHolidays: term.publicHolidays.map((row, rowIndex) => rowIndex === index ? { ...row, active: event.target.checked } : row),
                            })}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold">{entry.title}</span>
                            <span className="text-[11px] text-muted">{entry.date}</span>
                          </span>
                          <button type="button" aria-label={`Remove ${entry.title}`} onClick={() => patchTerm(term.term, { publicHolidays: term.publicHolidays.filter((_, rowIndex) => rowIndex !== index) })} className="text-rose-600 hover:text-rose-800">
                            <Trash2 size={13} />
                          </button>
                        </label>
                      ))}
                      <div className="grid gap-2">
                        <input
                          type="text"
                          placeholder="e.g. Independence Day"
                          value={holidayDraft[term.term]?.title ?? ''}
                          onChange={(event) => setHolidayDraft((prev) => ({ ...prev, [term.term]: { date: prev[term.term]?.date ?? '', title: event.target.value } }))}
                          className={input}
                          aria-label={`Holiday title for ${term.term}`}
                        />
                        <div className="flex gap-2">
                          <input
                            type="date"
                            value={holidayDraft[term.term]?.date ?? ''}
                            onChange={(event) => setHolidayDraft((prev) => ({ ...prev, [term.term]: { title: prev[term.term]?.title ?? '', date: event.target.value } }))}
                            className={input}
                            aria-label={`Holiday date for ${term.term}`}
                          />
                          <button type="button" onClick={() => addHoliday(term.term)} className="inline-flex min-h-11 items-center rounded border border-line px-3 text-xs font-bold hover:border-brand-500 hover:text-brand-700">
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <Card className="p-5">
        <CardHead title="How this is used" sub="Term windows feed result notification, report cards and finance period filters." />
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Saving this calendar also updates the current session’s term dates in Settings. Mid-term and public-holiday entries are stored per session and term.
        </p>
      </Card>
    </div>
  );
};
