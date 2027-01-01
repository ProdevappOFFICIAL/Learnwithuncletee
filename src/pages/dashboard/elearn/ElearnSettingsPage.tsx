import { useEffect, useState } from 'react';
import { Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ElearnIcon, contentIconKey } from '@/elearning/icons';
import {
  btnDanger,
  btnGhost,
  btnPrimary,
  ErrorBanner,
  Field,
  IconSelect,
  inputCls,
  PageHeader,
  SectionCard,
  SlideOver,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';
import { ElearnListSkeleton, FormPageSkeleton } from '@/components/ui/PageSkeletons';

export const ElearnSettingsPage = () => {
  const [settings, setSettings] = useState<any | null>(null);
  const [security, setSecurity] = useState({ requireStudentApproval: false });
  const [xp, setXp] = useState({ correctAnswer: 25, passBonus: 50, lessonComplete: 20 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [savingXp, setSavingXp] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    data: upcoming,
    loading: upcomingLoading,
    error: upcomingError,
    reload: reloadUpcoming,
    setError: setUpcomingError,
  } = useElearnStaffList<any>('/upcoming-exams');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ title: '', body: 'School Mock', date: '', daysLeft: 0, icon: 'calendar-days', order: 0 });
  const [savingMilestone, setSavingMilestone] = useState(false);
  const [milestoneError, setMilestoneError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await elearnApi.get<any>('staff', '/settings');
        setSettings(res.data);
        setSecurity({ requireStudentApproval: Boolean(res.data?.security?.requireStudentApproval) });
        setXp({
          correctAnswer: Number(res.data?.xp?.correctAnswer ?? 25),
          passBonus: Number(res.data?.xp?.passBonus ?? 50),
          lessonComplete: Number(res.data?.xp?.lessonComplete ?? 20),
        });
      } catch (err: any) {
        setError(err?.message ?? 'Could not load settings.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveSecurity = async () => {
    setSavingSecurity(true);
    setError(null);
    setNotice(null);
    try {
      const res = await elearnApi.put<any>('staff', '/settings', { security });
      setSettings(res.data);
      setNotice('Security settings saved.');
    } catch (err: any) {
      setError(err?.message ?? 'Could not save security settings.');
    } finally {
      setSavingSecurity(false);
    }
  };

  const saveXp = async () => {
    setSavingXp(true);
    setError(null);
    setNotice(null);
    try {
      const res = await elearnApi.put<any>('staff', '/settings', { xp });
      setSettings(res.data);
      // XP changes affect computed leaderboard totals.
      setNotice('XP rules saved. New attempts use these values.');
    } catch (err: any) {
      setError(err?.message ?? 'Could not save XP rules.');
    } finally {
      setSavingXp(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', body: 'School Mock', date: '', daysLeft: 0, icon: 'calendar-days', order: upcoming.length });
    setMilestoneError(null);
    setOpen(true);
  };
  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      title: item.title ?? '',
      body: item.body ?? 'School Mock',
      date: item.date ?? '',
      daysLeft: Number(item.daysLeft) || 0,
      icon: contentIconKey(item.icon, 'calendar-days'),
      order: Number(item.order) || 0,
    });
    setMilestoneError(null);
    setOpen(true);
  };
  const saveMilestone = async (event: React.FormEvent) => {
    event.preventDefault();
    setMilestoneError(null);
    if (!form.title.trim()) return setMilestoneError('Title is required.');
    setSavingMilestone(true);
    try {
      const payload = { ...form, daysLeft: Number(form.daysLeft) || 0, order: Number(form.order) || 0 };
      if (editing) await elearnApi.patch('staff', `/upcoming-exams/${editing.id}`, payload);
      else await elearnApi.post('staff', '/upcoming-exams', payload);
      setOpen(false);
      await reloadUpcoming();
    } catch (err: any) {
      setMilestoneError(err?.message ?? 'Could not save milestone.');
    } finally {
      setSavingMilestone(false);
    }
  };
  const removeMilestone = async (item: any) => {
    if (!window.confirm(`Delete “${item.title}”?`)) return;
    setBusyId(item.id);
    try {
      await elearnApi.del('staff', `/upcoming-exams/${item.id}`);
      await reloadUpcoming();
    } catch (err: any) {
      setUpcomingError(err?.message ?? 'Could not delete milestone.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Control student signup approval, XP rules and the upcoming exam milestones shown on the Elearning home page."
      />
      <ErrorBanner message={error} />
      {notice && (
        <p className="mb-4 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-bold text-brand-800">
          {notice}
        </p>
      )}

      {loading ? (
        <FormPageSkeleton />
      ) : settings ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <SectionCard title="Student signup" subtitle="Public student registration on /elearning/register">
            <label className="flex cursor-pointer items-start gap-3 rounded border border-line bg-cream p-3.5">
              <input
                type="checkbox"
                checked={security.requireStudentApproval}
                onChange={(e) => setSecurity({ requireStudentApproval: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-brand-700"
              />
              <span>
                <span className="block text-xs font-extrabold text-ink">Require admin approval for new students</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                  When off (default), anyone can sign up as a student and start learning immediately. When on,
                  new signups become <strong>Pending</strong> and you approve them from Students.
                </span>
              </span>
            </label>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={saveSecurity} disabled={savingSecurity} className={btnPrimary}>
                <Save size={13} aria-hidden="true" /> {savingSecurity ? 'Saving…' : 'Save security setting'}
              </button>
            </div>
          </SectionCard>

          <SectionCard title="XP rules" subtitle="Used by the server to calculate leaderboard XP">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Per correct answer">
                <input type="number" min={0} value={xp.correctAnswer} onChange={(e) => setXp({ ...xp, correctAnswer: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="70%+ bonus">
                <input type="number" min={0} value={xp.passBonus} onChange={(e) => setXp({ ...xp, passBonus: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="Lesson completed">
                <input type="number" min={0} value={xp.lessonComplete} onChange={(e) => setXp({ ...xp, lessonComplete: Number(e.target.value) })} className={inputCls} />
              </Field>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              Server-enforced: students can’t send their own scores or XP. Attempts are graded on the API.
            </p>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={saveXp} disabled={savingXp} className={btnPrimary}>
                <Save size={13} aria-hidden="true" /> {savingXp ? 'Saving…' : 'Save XP rules'}
              </button>
            </div>
          </SectionCard>
        </div>
      ) : null}

      <div className="mt-5">
        <SectionCard
          title="Upcoming exam milestones"
          subtitle="Shown in the countdown and on the home page."
          action={
            <button type="button" onClick={openCreate} className={btnPrimary}>
              <Plus size={14} aria-hidden="true" /> Add milestone
            </button>
          }
        >
          <ErrorBanner message={upcomingError} />
          {upcomingLoading ? (
            <ElearnListSkeleton rows={3} filters={false} />
          ) : upcoming.length === 0 ? (
            <p className="text-xs text-muted">No milestones yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                    <ElearnIcon name={contentIconKey(item.icon, 'calendar-days')} size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-extrabold text-ink">{item.title}</span>
                    <span className="block text-[10px] font-semibold text-muted">{item.body} · {item.date} · {item.daysLeft} days left</span>
                  </span>
                  <button type="button" onClick={() => openEdit(item)} className={btnGhost}><Pencil size={12} aria-hidden="true" /> Edit</button>
                  <button type="button" onClick={() => removeMilestone(item)} disabled={busyId === item.id} className={btnDanger}><Trash2 size={12} aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit milestone' : 'Add milestone'}
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="milestone-form" disabled={savingMilestone} className={btnPrimary}>{savingMilestone ? 'Saving…' : editing ? 'Save changes' : 'Add milestone'}</button>
          </>
        }
      >
        <ErrorBanner message={milestoneError} />
        <form id="milestone-form" onSubmit={saveMilestone} className="space-y-4">
          <Field label="Title"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} placeholder="JAMB UTME 2027" required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Exam body / label"><input value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className={inputCls} /></Field>
            <Field label="Date text"><input value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} placeholder="15 Feb 2027" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-[120px_1fr_120px]">
            <Field label="Days left"><input type="number" min={0} value={form.daysLeft} onChange={(e) => setForm({ ...form, daysLeft: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Icon"><IconSelect value={form.icon} onChange={(icon) => setForm({ ...form, icon })} /></Field>
            <Field label="Order"><input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={inputCls} /></Field>
          </div>
        </form>
      </SlideOver>
    </div>
  );
};
