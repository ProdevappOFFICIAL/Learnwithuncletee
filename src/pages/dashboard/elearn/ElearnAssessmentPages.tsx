import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ROUTES } from '@/routes/paths';
import { ElearnIcon, subjectIconKey } from '@/elearning/icons';
import {
  btnDanger,
  btnGhost,
  btnPrimary,
  ErrorBanner,
  Field,
  IconSelect,
  inputCls,
  PageHeader,
  SearchField,
  SlideOver,
  StatusPill,
  textareaCls,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';
import { ElearnBulkBar, ElearnPager, useElearnPagedList } from '@/components/elearn-admin/ElearnListUI';
import {
  CardsPageSkeleton,
  ElearnListSkeleton,
  ExamCardsSkeleton,
  QuestionBankSkeleton,
  TablePageSkeleton,
} from '@/components/ui/PageSkeletons';

const inputClsSm =
  'min-h-10 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500';

const BankBreadcrumbs = ({ items }: { items: Array<{ label: string; to?: string }> }) => (
  <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-muted" aria-label="Breadcrumb">
    {items.map((item, index) => (
      <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
        {index > 0 && <ChevronRight size={12} aria-hidden="true" />}
        {item.to ? (
          <Link to={item.to} className="text-brand-700 hover:underline">
            {item.label}
          </Link>
        ) : (
          <span className="text-ink">{item.label}</span>
        )}
      </span>
    ))}
  </nav>
);

// ─── Exam Types (Question Bank root) ──────────────────────────────────────────

interface ExamTypeForm {
  name: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  isActive: boolean;
  showOnHome: boolean;
  usesExamSchools: boolean;
  subjectCount: number;
  mandatorySubjectSlug: string;
  questionsPerSubject: number;
  durationMins: number;
  instructions: string;
}

const emptyExamType: ExamTypeForm = {
  name: '',
  slug: '',
  description: '',
  icon: 'graduation-cap',
  order: 0,
  isActive: true,
  showOnHome: true,
  usesExamSchools: false,
  subjectCount: 4,
  mandatorySubjectSlug: '',
  questionsPerSubject: 40,
  durationMins: 120,
  instructions: '',
};

export const ElearnQuestionBankPage = () => {
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/exam-types');
  const { data: subjects } = useElearnStaffList<any>('/subjects');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<ExamTypeForm>({ ...emptyExamType });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyExamType, order: data.length });
    setFormError(null);
    setOpen(true);
  };

  const openEdit = (type: any) => {
    const config = type.simulatorConfig ?? {};
    setEditing(type);
    setForm({
      name: type.name ?? '',
      slug: type.slug ?? '',
      description: type.description ?? '',
      icon: type.icon ?? 'graduation-cap',
      order: Number(type.order) || 0,
      isActive: type.isActive !== false,
      showOnHome: type.showOnHome !== false,
      usesExamSchools: Boolean(type.usesExamSchools),
      subjectCount: Number(config.subjectCount) || 4,
      mandatorySubjectSlug: Array.isArray(config.mandatorySubjectSlugs) ? config.mandatorySubjectSlugs[0] ?? '' : '',
      questionsPerSubject: Number(config.questionsPerSubject) || 40,
      durationMins: Number(config.durationMins) || 120,
      instructions: config.instructions ?? '',
    });
    setFormError(null);
    setOpen(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.name.trim()) return setFormError('Exam type name is required.');
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        icon: form.icon,
        order: Number(form.order) || 0,
        isActive: form.isActive,
        showOnHome: form.showOnHome,
        usesExamSchools: form.usesExamSchools,
        simulatorConfig: {
          subjectCount: Number(form.subjectCount) || 4,
          mandatorySubjectSlugs: form.mandatorySubjectSlug ? [form.mandatorySubjectSlug] : [],
          questionsPerSubject: Number(form.questionsPerSubject) || 40,
          durationMins: Number(form.durationMins) || 120,
          instructions: form.instructions,
        },
      };
      if (editing) await elearnApi.patch('staff', `/exam-types/${editing.id}`, payload);
      else await elearnApi.post('staff', '/exam-types', payload);
      setOpen(false);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save exam type.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (type: any) => {
    if (!window.confirm(`Delete “${type.name}”? This removes its exam years but only works if it has no questions or CBT history.`)) return;
    setBusyId(type.id);
    try {
      await elearnApi.del('staff', `/exam-types/${type.id}`);
      await reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete exam type.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Question Bank"
        description="Start by choosing or creating an examination type. Each exam type has its own exam years, and questions live under exam type → year → subject."
        action={
          <button type="button" onClick={openCreate} className={btnPrimary}>
            <Plus size={14} aria-hidden="true" /> New exam type
          </button>
        }
      />
      <ErrorBanner message={error} />

      {loading ? (
        <ExamCardsSkeleton />
      ) : data.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No exam types yet. Create JAMB, WAEC, NECO, GCE or BECE to begin building the question bank.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((type) => (
            <article key={type.id} className="flex flex-col rounded border border-line bg-white p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                  <ElearnIcon name={type.icon} size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-extrabold text-ink">{type.name}</h2>
                    {!type.isActive && <span className="rounded bg-cream px-2 py-0.5 text-[9px] font-extrabold uppercase text-muted">Inactive</span>}
                    {type.showOnHome && type.isActive && <span className="rounded bg-brand-50 px-2 py-0.5 text-[9px] font-extrabold uppercase text-brand-700">Home card</span>}
                    {type.usesExamSchools && <span className="rounded bg-amber-50 px-2 py-0.5 text-[9px] font-extrabold uppercase text-amber-800">Exam schools</span>}
                  </div>
                  <p className="text-[10px] font-semibold text-muted">/{type.slug}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{type.description || 'No description.'}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold text-muted">
                <span className="rounded bg-cream px-2 py-0.5">{type.yearCount ?? type.years?.length ?? 0} years</span>
                <span className="rounded bg-cream px-2 py-0.5">{type.questionCount ?? 0} questions</span>
                {type.simulatorConfig?.subjectCount ? (
                  <span className="rounded bg-cream px-2 py-0.5">
                    {type.simulatorConfig.subjectCount} subjects × {type.simulatorConfig.questionsPerSubject ?? '?'}
                  </span>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                <Link
                  to={`${ROUTES.elearnQuestions}/${type.id}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded bg-brand-900 px-3.5 text-[11px] font-extrabold text-white hover:bg-brand-700"
                >
                  Open exam years <ChevronRight size={12} aria-hidden="true" />
                </Link>
                <button type="button" onClick={() => openEdit(type)} className={btnGhost}>
                  <Pencil size={12} aria-hidden="true" /> Edit
                </button>
                <button type="button" onClick={() => remove(type)} disabled={busyId === type.id} className={btnDanger}>
                  <Trash2 size={12} aria-hidden="true" /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit exam type' : 'New exam type'}
        description="Exam type controls the exam hierarchy and the fixed rules used by its CBT simulator."
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="exam-type-form" disabled={saving} className={btnPrimary}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create exam type'}
            </button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="exam-type-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="e.g. JAMB" required />
            </Field>
            <Field label="Slug (optional)">
              <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="auto from name" />
            </Field>
          </div>
          <Field label="Description">
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className={textareaCls} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Icon"><IconSelect value={form.icon} onChange={(icon) => setForm({ ...form, icon })} /></Field>
            <Field label="Order"><input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={inputCls} /></Field>
            <div className="space-y-2 pt-5 text-[11px] font-bold text-ink">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.showOnHome} onChange={(e) => setForm({ ...form, showOnHome: e.target.checked })} /> Show card on home
              </label>
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-0.5" checked={form.usesExamSchools} onChange={(e) => setForm({ ...form, usesExamSchools: e.target.checked })} />
                <span>
                  Uses exam schools
                  <span className="block text-[10px] font-semibold text-muted">Adds an exam-school step before exam years (e.g. POSTUTME).</span>
                </span>
              </label>
            </div>
          </div>

          <div className="rounded border border-line bg-cream/60 p-3">
            <p className="text-[11px] font-extrabold text-ink">Simulator preset rules</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
              Students using this exam’s fixed simulator cannot change these values. Custom CBT ignores them.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Subjects required (exact)">
                <input type="number" min={1} max={20} value={form.subjectCount} onChange={(e) => setForm({ ...form, subjectCount: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="Questions per subject">
                <input type="number" min={1} max={200} value={form.questionsPerSubject} onChange={(e) => setForm({ ...form, questionsPerSubject: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="Time limit (minutes)">
                <input type="number" min={5} max={600} value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="Compulsory subject (optional)">
                <select value={form.mandatorySubjectSlug} onChange={(e) => setForm({ ...form, mandatorySubjectSlug: e.target.value })} className={inputCls}>
                  <option value="">None</option>
                  {(subjects ?? []).map((subject: any) => (
                    <option key={subject.slug} value={subject.slug}>{subject.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Instruction page content">
                <textarea
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  rows={6}
                  className={textareaCls}
                  placeholder={'JAMB UTME CBT Instructions\n\n1. You must answer four subjects…\n2. …'}
                />
              </Field>
            </div>
          </div>
        </form>
      </SlideOver>
    </div>
  );
};

// ─── Exam Years ────────────────────────────────────────────────────────────────

export const ElearnExamYearsPage = () => {
  const { examTypeId, schoolId } = useParams<{ examTypeId: string; schoolId?: string }>();
  const { data: examTypes = [], loading: typesLoading } = useElearnStaffList<any>('/exam-types');
  const examType = examTypes.find((type: any) => type.id === examTypeId);
  const usesSchools = Boolean(examType?.usesExamSchools);
  const { data: schools = [], loading: schoolsLoading, error: schoolsError, reload: reloadSchools, setError: setSchoolsError } = useElearnStaffList<any>(
    examTypeId && usesSchools ? `/exam-types/${examTypeId}/schools` : null,
  );
  const activeSchool = schoolId ? schools.find((school: any) => school.id === schoolId) : null;
  const yearsPath = examTypeId
    ? `/exam-types/${examTypeId}/years${usesSchools && schoolId ? `?examSchoolId=${encodeURIComponent(schoolId)}` : ''}`
    : null;
  const { data, loading, error, reload, setError } = useElearnStaffList<any>(
    yearsPath && (!usesSchools || Boolean(schoolId)) ? yearsPath : null,
  );

  // Shared year/school form state
  const [yearInput, setYearInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editYearId, setEditYearId] = useState<string | null>(null);
  const [editYearLabel, setEditYearLabel] = useState('');

  // Exam school form state
  const [schoolName, setSchoolName] = useState('');
  const [schoolOrder, setSchoolOrder] = useState(0);
  const [schoolBusy, setSchoolBusy] = useState(false);
  const [editSchoolId, setEditSchoolId] = useState<string | null>(null);
  const [editSchoolName, setEditSchoolName] = useState('');
  const [editSchoolOrder, setEditSchoolOrder] = useState(0);

  const addYear = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setNotice(null);
    const label = yearInput.trim();
    if (!label) return setFormError('Enter an exam year or label, e.g. General or 2024.');
    if (usesSchools && !schoolId) return setFormError('Choose an exam school first.');
    setAdding(true);
    try {
      await elearnApi.post('staff', `/exam-types/${examTypeId}/years`, {
        label,
        ...(usesSchools ? { examSchoolId: schoolId } : {}),
      });
      setYearInput('');
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not add exam year.');
    } finally {
      setAdding(false);
    }
  };

  const saveYearLabel = async (year: any) => {
    const label = editYearLabel.trim();
    if (!label) return setFormError('Exam year label is required.');
    setBusyId(year.id);
    setFormError(null);
    try {
      await elearnApi.patch('staff', `/exam-years/${year.id}`, { label });
      setEditYearId(null);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not update exam year.');
    } finally {
      setBusyId(null);
    }
  };

  const syncCurrent = async () => {
    setSyncing(true);
    setNotice(null);
    setFormError(null);
    try {
      const res = await elearnApi.post<any>('staff', '/exam-years/sync-current', {});
      const added = res.data?.added?.length ?? 0;
      setNotice(`Current year ${res.data?.year ?? ''} synced (${added} exam type${added === 1 ? '' : 's'} updated).`);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not sync current year.');
    } finally {
      setSyncing(false);
    }
  };

  const remove = async (year: any) => {
    const label = year.label ?? year.year;
    if (!window.confirm(`Delete exam year “${label}”? It must have no questions.`)) return;
    setBusyId(year.id);
    try {
      await elearnApi.del('staff', `/exam-years/${year.id}`);
      await reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete exam year.');
    } finally {
      setBusyId(null);
    }
  };

  const addSchool = async (event: React.FormEvent) => {
    event.preventDefault();
    setSchoolsError(null);
    setNotice(null);
    if (!schoolName.trim()) return setSchoolsError('Exam school name is required.');
    setSchoolBusy(true);
    try {
      await elearnApi.post('staff', `/exam-types/${examTypeId}/schools`, {
        name: schoolName.trim(),
        order: Number(schoolOrder) || 0,
      });
      setSchoolName('');
      setSchoolOrder(0);
      await reloadSchools();
    } catch (err: any) {
      setSchoolsError(err?.message ?? 'Could not create exam school.');
    } finally {
      setSchoolBusy(false);
    }
  };

  const saveSchool = async (school: any) => {
    setSchoolsError(null);
    if (!editSchoolName.trim()) return setSchoolsError('Exam school name is required.');
    setBusyId(school.id);
    try {
      await elearnApi.patch('staff', `/exam-schools/${school.id}`, {
        examTypeId,
        name: editSchoolName.trim(),
        order: Number(editSchoolOrder) || 0,
      });
      setEditSchoolId(null);
      await reloadSchools();
    } catch (err: any) {
      setSchoolsError(err?.message ?? 'Could not update exam school.');
    } finally {
      setBusyId(null);
    }
  };

  const removeSchool = async (school: any) => {
    if (!window.confirm(`Delete exam school “${school.name}”? It must have no exam years.`)) return;
    setBusyId(school.id);
    try {
      await elearnApi.del('staff', `/exam-schools/${school.id}`);
      await reloadSchools();
    } catch (err: any) {
      setSchoolsError(err?.message ?? 'Could not delete exam school.');
    } finally {
      setBusyId(null);
    }
  };

  const sorted = useMemo(
    () =>
      [...data].sort((a, b) =>
        String(b.label ?? b.year ?? '').localeCompare(String(a.label ?? a.year ?? ''), undefined, { numeric: true }),
      ),
    [data],
  );

  // ── Exam schools list for school-based exam types ──────────────────────────
  if (usesSchools && !schoolId) {
    const sortedSchools = [...schools].sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0) || String(a.name).localeCompare(String(b.name)));
    return (
      <div>
        <BankBreadcrumbs
          items={[
            { label: 'Question Bank', to: ROUTES.elearnQuestions },
            { label: examType?.name ?? 'Exam type' },
          ]}
        />
        <PageHeader title={`${examType?.name ?? 'Exam'} exam schools`} description="Choose or manage the schools students apply to before selecting an exam year." />
        <ErrorBanner message={schoolsError} />
        {formError && <p className="mb-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{formError}</p>}
        {notice && <p className="mb-3 rounded border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">{notice}</p>}

        <form onSubmit={addSchool} className="mb-5 flex flex-col gap-2 rounded border border-line bg-white p-4 sm:flex-row sm:items-end">
          <div className="sm:max-w-sm sm:flex-1">
            <Field label="Add exam school">
              <input
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. University of Lagos (UNILAG)"
                className={inputCls}
                required
              />
            </Field>
          </div>
          <div className="w-full sm:w-28">
            <Field label="Order">
              <input type="number" value={schoolOrder} onChange={(e) => setSchoolOrder(Number(e.target.value))} className={inputCls} />
            </Field>
          </div>
          <button type="submit" disabled={schoolBusy} className={btnPrimary}>
            <Plus size={14} aria-hidden="true" /> {schoolBusy ? 'Adding…' : 'Add exam school'}
          </button>
        </form>

        {schoolsLoading || typesLoading ? (
          <CardsPageSkeleton cards={4} />
        ) : sortedSchools.length === 0 ? (
          <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
            No exam schools yet. Add the first school above, then add its exam years (e.g. General, 2024/2025).
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sortedSchools.map((school: any) => {
              const editing = editSchoolId === school.id;
              return (
                <article key={school.id} className="rounded border border-line bg-white p-4">
                  {editing ? (
                    <div className="space-y-2.5">
                      <Field label="School name">
                        <input value={editSchoolName} onChange={(e) => setEditSchoolName(e.target.value)} className={inputCls} />
                      </Field>
                      <Field label="Order">
                        <input type="number" value={editSchoolOrder} onChange={(e) => setEditSchoolOrder(Number(e.target.value))} className={inputCls} />
                      </Field>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => void saveSchool(school)} disabled={busyId === school.id} className={btnPrimary}>Save</button>
                        <button type="button" onClick={() => setEditSchoolId(null)} className={btnGhost}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`${ROUTES.elearnQuestions}/${examTypeId}/schools/${school.id}`}
                            className="font-display text-base font-extrabold text-ink hover:text-brand-700"
                          >
                            {school.name}
                          </Link>
                          <p className="mt-0.5 text-[10px] font-semibold text-muted">
                            {school.yearCount ?? school.years?.length ?? 0} year{(school.yearCount ?? school.years?.length ?? 0) === 1 ? '' : 's'} · {school.questionCount ?? 0} questions
                          </p>
                        </div>
                        <ChevronRight size={16} className="mt-1 shrink-0 text-muted" aria-hidden="true" />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                        <Link
                          to={`${ROUTES.elearnQuestions}/${examTypeId}/schools/${school.id}`}
                          className="inline-flex min-h-8 items-center gap-1 rounded bg-brand-900 px-2.5 text-[10px] font-extrabold text-white hover:bg-brand-700"
                        >
                          Open years
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditSchoolId(school.id);
                            setEditSchoolName(school.name);
                            setEditSchoolOrder(Number(school.order) || 0);
                          }}
                          className={btnGhost}
                        >
                          <Pencil size={12} aria-hidden="true" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeSchool(school)}
                          disabled={busyId === school.id}
                          className={btnDanger}
                        >
                          <Trash2 size={12} aria-hidden="true" /> Delete
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (usesSchools && schoolId && !schoolsLoading && !activeSchool) {
    return (
      <div>
        <BankBreadcrumbs
          items={[
            { label: 'Question Bank', to: ROUTES.elearnQuestions },
            { label: examType?.name ?? 'Exam type', to: `${ROUTES.elearnQuestions}/${examTypeId}` },
            { label: 'Exam school' },
          ]}
        />
        <ErrorBanner message="This exam school was not found for the selected exam type." />
      </div>
    );
  }

  // ── Exam years list (direct exam types or a selected school) ───────────────
  return (
    <div>
      <BankBreadcrumbs
        items={[
          { label: 'Question Bank', to: ROUTES.elearnQuestions },
          ...(usesSchools
            ? [
                { label: examType?.name ?? 'Exam type', to: `${ROUTES.elearnQuestions}/${examTypeId}` },
                { label: activeSchool?.name ?? 'Exam school' },
              ]
            : [{ label: examType?.name ?? 'Exam type' }]),
        ]}
      />
      <PageHeader
        title={`${usesSchools ? `${activeSchool?.name ?? 'School'} · ` : ''}${examType?.name ?? 'Exam'} exam years`}
        description="Exam years accept text or numbers — for example General, 2024 or 2024/2025."
        action={
          !usesSchools ? (
            <button type="button" onClick={syncCurrent} disabled={syncing} className={btnGhost}>
              <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} aria-hidden="true" /> Sync current year
            </button>
          ) : undefined
        }
      />
      <ErrorBanner message={error} />
      {formError && <p className="mb-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{formError}</p>}
      {notice && <p className="mb-3 rounded border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">{notice}</p>}

      <form onSubmit={addYear} className="mb-5 flex flex-col gap-2 rounded border border-line bg-white p-4 sm:flex-row sm:items-end">
        <div className="sm:max-w-sm sm:flex-1">
          <Field label="Add exam year or label">
            <input
              value={yearInput}
              onChange={(e) => setYearInput(e.target.value.slice(0, 60))}
              placeholder="e.g. General, 2024 or 2024/2025"
              className={inputCls}
              required
            />
          </Field>
        </div>
        <button type="submit" disabled={adding} className={btnPrimary}>
          <Plus size={14} aria-hidden="true" /> {adding ? 'Adding…' : 'Add year'}
        </button>
      </form>

      {loading || typesLoading || (usesSchools && schoolsLoading) ? (
        <ExamCardsSkeleton />
      ) : sorted.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No exam years yet{usesSchools ? ` for ${activeSchool?.name ?? 'this school'}` : ''}. Add the first one above — labels like General or 2024 are accepted.
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sorted.map((year) => {
            const label = year.label ?? String(year.year ?? '');
            const editing = editYearId === year.id;
            return (
              <article key={year.id} className="rounded border border-line bg-white p-4">
                {editing ? (
                  <div className="space-y-2.5">
                    <Field label="Year or label">
                      <input value={editYearLabel} onChange={(e) => setEditYearLabel(e.target.value.slice(0, 60))} className={inputCls} />
                    </Field>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void saveYearLabel(year)} disabled={busyId === year.id} className={btnPrimary}>Save</button>
                      <button type="button" onClick={() => setEditYearId(null)} className={btnGhost}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`${ROUTES.elearnQuestions}/${examTypeId}/${year.id}`}
                        className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-ink hover:text-brand-700"
                      >
                        <CalendarDays size={18} className="shrink-0 text-brand-700" aria-hidden="true" /> <span className="truncate">{label}</span>
                      </Link>
                      <p className="mt-1 text-[10px] font-semibold text-muted">
                        {year.questionCount ?? 0} question{year.questionCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Link
                        to={`${ROUTES.elearnQuestions}/${examTypeId}/${year.id}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:border-brand-400"
                        aria-label={`Open subjects for ${label}`}
                      >
                        <ChevronRight size={15} aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEditYearId(year.id);
                          setEditYearLabel(label);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:border-brand-400"
                        aria-label={`Edit ${label}`}
                      >
                        <Pencil size={13} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(year)}
                        disabled={busyId === year.id}
                        className="inline-flex h-9 w-9 items-center justify-center rounded border border-line text-rose-600 hover:border-rose-300"
                        aria-label={`Delete ${label}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ElearnExamSubjectsPage = () => {
  const { examTypeId, yearId } = useParams<{ examTypeId: string; yearId: string }>();
  const { data: examTypes = [] } = useElearnStaffList<any>('/exam-types');
  const examType = examTypes.find((type: any) => type.id === examTypeId);
  const { data: years = [] } = useElearnStaffList<any>(
    examTypeId ? `/exam-types/${examTypeId}/years` : null,
  );
  const year = years.find((item: any) => item.id === yearId);
  const { data, loading, error } = useElearnStaffList<any>(
    examTypeId && yearId
      ? `/question-bank/subjects?examTypeId=${encodeURIComponent(examTypeId)}&yearId=${encodeURIComponent(yearId)}`
      : null,
  );

  return (
    <div>
      <BankBreadcrumbs
        items={[
          { label: 'Question Bank', to: ROUTES.elearnQuestions },
          { label: examType?.name ?? 'Exam type', to: `${ROUTES.elearnQuestions}/${examTypeId}` },
          ...(examType?.usesExamSchools
            ? [
                { label: year?.examSchoolName ?? 'Exam school', to: year?.examSchoolId ? `${ROUTES.elearnQuestions}/${examTypeId}/schools/${year.examSchoolId}` : undefined },
              ]
            : []),
          { label: year ? String(year.label ?? year.year) : 'Exam year' },
        ]}
      />
      <PageHeader
        title={`${examType?.name ?? 'Exam'} ${year?.label ?? year?.year ?? ''} subjects`}
        description="Subjects are managed on the Subjects page and appear here automatically. Open a subject to manage its questions for this exam type and year."
        action={
          <Link to={ROUTES.elearnSubjects} className={btnGhost}>
            <BookOpen size={13} aria-hidden="true" /> Manage subjects
          </Link>
        }
      />
      <ErrorBanner message={error} />

      {loading ? (
        <ExamCardsSkeleton />
      ) : data.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No subjects yet. Create subjects on the Subjects page first.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((subject: any) => (
            <Link
              key={subject.slug}
              to={`${ROUTES.elearnQuestions}/${examTypeId}/${yearId}/${subject.slug}`}
              className="group flex items-start gap-3 rounded border border-line bg-white p-4 transition hover:border-brand-400"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                <ElearnIcon name={subjectIconKey(subject.slug, subject.icon)} size={21} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-extrabold text-ink group-hover:text-brand-700">{subject.name}</span>
                <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">{subject.description || 'No description.'}</span>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded bg-cream px-2 py-0.5 text-[10px] font-extrabold text-brand-800">
                  {subject.questionCount ?? 0} question{subject.questionCount === 1 ? '' : 's'}
                </span>
              </span>
              <ChevronRight size={16} className="mt-1 shrink-0 text-muted group-hover:text-brand-700" aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Questions under exam type / year / subject ───────────────────────────────

interface QuestionForm {
  questionType: 'Objective' | 'Theory' | 'Practical';
  topicId: string;
  question: string;
  options: string[];
  answerIndex: number;
  modelAnswer: string;
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  diagramUrl: string;
  order: number;
}

const emptyQuestion: QuestionForm = {
  questionType: 'Objective',
  topicId: '',
  question: '',
  options: ['', '', '', ''],
  answerIndex: 0,
  modelAnswer: '',
  explanation: '',
  difficulty: 'Medium',
  status: 'PUBLISHED',
  diagramUrl: '',
  order: 0,
};

const readImageAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Choose an image file (PNG, JPG, WebP or GIF).'));
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      reject(new Error('Image is too large. Choose an image under 6 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load that image.'));
      img.onload = () => {
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process that image.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

export const ElearnQuestionsPage = () => {
  const { examTypeId, yearId, subjectSlug } = useParams<{
    examTypeId: string;
    yearId: string;
    subjectSlug: string;
  }>();
  const { data: examTypes = [] } = useElearnStaffList<any>('/exam-types');
  const examType = examTypes.find((type: any) => type.id === examTypeId);
  const { data: years = [] } = useElearnStaffList<any>(
    examTypeId ? `/exam-types/${examTypeId}/years` : null,
  );
  const year = years.find((item: any) => item.id === yearId);
  const { data: subjects = [] } = useElearnStaffList<any>(
    examTypeId && yearId
      ? `/question-bank/subjects?examTypeId=${encodeURIComponent(examTypeId)}&yearId=${encodeURIComponent(yearId)}`
      : null,
  );
  const subject = subjects.find((item: any) => item.slug === subjectSlug);
  const { data: topics = [], reload: reloadTopics } = useElearnStaffList<any>(
    subjectSlug ? `/topics?subject=${encodeURIComponent(subjectSlug)}` : null,
  );

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<QuestionForm>({ ...emptyQuestion });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showNewTopic, setShowNewTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');
  const [creatingTopic, setCreatingTopic] = useState(false);
  const [topicError, setTopicError] = useState<string | null>(null);

  const isWaec = examType?.slug === 'waec';

  const list = useElearnPagedList<any>(
    ['elearn-questions', examTypeId ?? '', yearId ?? '', subjectSlug ?? '', query, typeFilter, difficultyFilter, statusFilter, topicFilter],
    '/questions',
    {
      examTypeId,
      examYearId: yearId,
      subject: subjectSlug,
      q: query || undefined,
      questionType: typeFilter === 'all' ? undefined : typeFilter,
      difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
      topicId: topicFilter || undefined,
    },
    { initialLimit: 10 },
  );

  useEffect(() => {
    setSelected(new Set());
  }, [list.page, list.limit, query, typeFilter, difficultyFilter, statusFilter, topicFilter]);

  const toggleSelected = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allSelected = list.rows.length > 0 && list.rows.every((row: any) => selected.has(row.id));
  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(list.rows.map((row: any) => row.id)));
  };

  const resetFilters = () => {
    setSearchInput('');
    setQuery('');
    setTypeFilter('all');
    setDifficultyFilter('all');
    setStatusFilter('all');
    setTopicFilter('');
    list.resetPage();
  };
  const hasFilters = Boolean(
    searchInput || query || typeFilter !== 'all' || difficultyFilter !== 'all' || statusFilter !== 'all' || topicFilter,
  );

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyQuestion, order: list.total, topicId: topicFilter || '', status: 'PUBLISHED' });
    setFormError(null);
    setShowNewTopic(false);
    setNewTopicName('');
    setTopicError(null);
    setOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      questionType: (item.questionType as QuestionForm['questionType']) || 'Objective',
      topicId: item.topicId ?? topics.find((topic: any) => topic.name === item.topic)?.id ?? '',
      question: item.question ?? '',
      options: [...(item.options ?? []), '', '', '', ''].slice(0, Math.max(2, item.options?.length ?? 4)),
      answerIndex: Number(item.answer ?? item.answerIndex ?? 0) || 0,
      modelAnswer: item.modelAnswer ?? '',
      explanation: item.explanation ?? '',
      difficulty: (item.difficulty as QuestionForm['difficulty']) || 'Medium',
      status: (item.status as QuestionForm['status']) || 'PUBLISHED',
      diagramUrl: item.diagramUrl ?? '',
      order: Number(item.order) || 0,
    });
    setFormError(null);
    setShowNewTopic(false);
    setNewTopicName('');
    setTopicError(null);
    setOpen(true);
  };

  const createTopicInline = async () => {
    const name = newTopicName.trim();
    if (!name) {
      setTopicError('Type a topic name first.');
      return;
    }
    if (!subjectSlug) {
      setTopicError('Subject is missing.');
      return;
    }
    setCreatingTopic(true);
    setTopicError(null);
    try {
      const res = await elearnApi.post<any>('staff', '/topics', { subjectSlug, name, status: 'PUBLISHED' });
      await reloadTopics();
      setForm((prev) => ({ ...prev, topicId: res.data.id }));
      setNewTopicName('');
      setShowNewTopic(false);
    } catch (err: any) {
      setTopicError(err?.message ?? 'Could not create topic.');
    } finally {
      setCreatingTopic(false);
    }
  };

  const setOption = (index: number, value: string) => {
    setForm((prev) => {
      const options = [...prev.options];
      options[index] = value;
      return { ...prev, options };
    });
  };

  const removeOption = (index: number) => {
    setForm((prev) => {
      if (prev.options.length <= 2) return prev;
      const options = prev.options.filter((_, optionIndex) => optionIndex !== index);
      const answerIndex = prev.answerIndex >= options.length ? 0 : prev.answerIndex > index ? prev.answerIndex - 1 : prev.answerIndex;
      return { ...prev, options, answerIndex };
    });
  };

  const onDiagramFile = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);
    setUploading(true);
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setForm((prev) => ({ ...prev, diagramUrl: dataUrl }));
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not process that image.');
    } finally {
      setUploading(false);
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const isObjective = form.questionType === 'Objective';
    const trimmedOptions = form.options.map((option) => option.trim());
    if (form.question.trim().length < 2) return setFormError('Write the question text.');
    if (form.questionType !== 'Objective' && !isWaec) {
      return setFormError('Theory and Practical questions are only available for WAEC.');
    }
    if (isObjective) {
      if (trimmedOptions.length < 2 || trimmedOptions.some((option) => !option)) {
        return setFormError('Fill in every option (2–6 options) or remove the empty ones.');
      }
      if (form.answerIndex < 0 || form.answerIndex >= trimmedOptions.length) {
        return setFormError('Mark the correct option.');
      }
    }
    setSaving(true);
    try {
      const payload = {
        examTypeId,
        examYearId: yearId,
        subjectSlug,
        questionType: form.questionType.toUpperCase(),
        topicId: form.topicId || null,
        question: form.question,
        options: isObjective ? trimmedOptions : [],
        answerIndex: isObjective ? form.answerIndex : null,
        modelAnswer: isObjective ? '' : form.modelAnswer,
        explanation: form.explanation,
        difficulty: form.difficulty.toUpperCase(),
        status: form.status,
        diagramUrl: form.diagramUrl.trim() || null,
        order: Number(form.order) || 0,
      };
      if (editing) await elearnApi.patch('staff', `/questions/${editing.id}`, payload);
      else await elearnApi.post('staff', '/questions', payload);
      setOpen(false);
      await list.invalidate();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save question.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: any) => {
    if (!window.confirm('Delete this question? It will be removed from any practice set that uses it.')) return;
    setBusyId(item.id);
    setNotice(null);
    try {
      await elearnApi.del('staff', `/questions/${item.id}`);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not delete question.');
    } finally {
      setBusyId(null);
    }
  };

  const bulk = async (action: string, extra: Record<string, unknown> = {}, confirmMessage?: string) => {
    if (selected.size === 0) return;
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setBulkBusy(true);
    setNotice(null);
    try {
      const res = await elearnApi.post<any>('staff', '/questions/bulk', { ids: [...selected], action, ...extra });
      const succeeded = res.data?.succeeded?.length ?? 0;
      const failed: Array<{ id: string; message: string }> = res.data?.failed ?? [];
      if (failed.length) {
        setNotice(`${succeeded} updated · ${failed.length} skipped (${failed[0]?.message ?? 'not allowed'}).`);
      } else {
        setNotice(`${succeeded} question${succeeded === 1 ? '' : 's'} updated.`);
      }
      setSelected(new Set());
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Bulk action failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const typeBadgeTone = (type: string) =>
    type === 'Objective'
      ? 'bg-brand-100 text-brand-800'
      : type === 'Theory'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-sky-100 text-sky-800';

  const scanHref = `${ROUTES.elearnQuestions}/${examTypeId}/${yearId}/${subjectSlug}/scan`;

  return (
    <div>
      <BankBreadcrumbs
        items={[
          { label: 'Question Bank', to: ROUTES.elearnQuestions },
          { label: examType?.name ?? 'Exam type', to: `${ROUTES.elearnQuestions}/${examTypeId}` },
          ...(examType?.usesExamSchools
            ? [
                {
                  label: year?.examSchoolName ?? 'Exam school',
                  to: year?.examSchoolId ? `${ROUTES.elearnQuestions}/${examTypeId}/schools/${year.examSchoolId}` : undefined,
                },
              ]
            : []),
          { label: year ? String(year.label ?? year.year) : 'Exam year', to: `${ROUTES.elearnQuestions}/${examTypeId}/${yearId}` },
          { label: subject?.name ?? subjectSlug ?? 'Subject' },
        ]}
      />
      <PageHeader
        title={`${subject?.name ?? 'Subject'} · ${examType?.name ?? 'Exam'} ${year?.label ?? year?.year ?? ''}`}
        description={
          isWaec
            ? 'Add WAEC objective, theory or practical questions for this exam year and subject. Objective questions are used by the CBT simulator; all types appear in Past Questions.'
            : 'Add objective questions for this exam type, year and subject. Objective questions are used by the CBT simulator and appear in Past Questions.'
        }
        action={
          <>
            <Link to={scanHref} className={btnGhost}>
              <Sparkles size={14} aria-hidden="true" /> Scan
            </Link>
            <button type="button" onClick={openCreate} className={btnPrimary}>
              <Plus size={14} aria-hidden="true" /> Add question
            </button>
          </>
        }
      />
      <ErrorBanner message={list.isError ? 'Could not load questions.' : null} />
      {notice && (
        <p role="status" className="mb-3 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-semibold text-brand-800">
          {notice}
        </p>
      )}

      <div className="mb-4 rounded border border-line bg-white p-4">
        <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
          <form
            className="flex flex-1 flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(searchInput.trim());
              list.resetPage();
            }}
          >
            <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search questions, topics or explanations…" className="sm:flex-1" />
            <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">
              Search
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:flex xl:flex-wrap">
            <select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                list.resetPage();
              }}
              className={inputClsSm}
              aria-label="Filter by question type"
            >
              <option value="all">All question types</option>
              <option value="Objective">Objective</option>
              {isWaec && <option value="Theory">Theory</option>}
              {isWaec && <option value="Practical">Practical</option>}
            </select>
            <select
              value={difficultyFilter}
              onChange={(event) => {
                setDifficultyFilter(event.target.value);
                list.resetPage();
              }}
              className={inputClsSm}
              aria-label="Filter by difficulty"
            >
              <option value="all">All difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                list.resetPage();
              }}
              className={inputClsSm}
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <select
              value={topicFilter}
              onChange={(event) => {
                setTopicFilter(event.target.value);
                list.resetPage();
              }}
              className={inputClsSm}
              aria-label="Filter by topic"
            >
              <option value="">All topics</option>
              {topics.map((topic: any) => (
                <option key={topic.id} value={topic.id}>{topic.name}</option>
              ))}
            </select>
          </div>
        </div>
        {hasFilters && (
          <div className="mt-2">
            <button type="button" onClick={resetFilters} className="rounded border border-line px-3 py-2 text-[11px] font-bold text-muted hover:text-ink">
              Reset filters
            </button>
          </div>
        )}
      </div>

      <ElearnBulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() => void bulk('status', { status: 'PUBLISHED' })}
          className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
        >
          Publish
        </button>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() => void bulk('status', { status: 'DRAFT' })}
          className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
        >
          Draft
        </button>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() => void bulk('status', { status: 'ARCHIVED' })}
          className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
        >
          Archive
        </button>
        <select
          value=""
          disabled={bulkBusy}
          onChange={(event) => {
            const value = event.target.value;
            if (!value) return;
            void bulk('difficulty', { difficulty: value });
          }}
          aria-label="Set difficulty for selected questions"
          className="min-h-7 rounded border border-line bg-white px-2 text-[10px] font-extrabold text-brand-800"
        >
          <option value="">Set difficulty…</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>
        <select
          value=""
          disabled={bulkBusy}
          onChange={(event) => {
            const value = event.target.value;
            if (!value) return;
            if (value === '__none__') void bulk('topic', { topicId: null });
            else void bulk('topic', { topicId: value });
          }}
          aria-label="Assign topic to selected questions"
          className="min-h-7 max-w-[180px] rounded border border-line bg-white px-2 text-[10px] font-extrabold text-brand-800"
        >
          <option value="">Set topic…</option>
          <option value="__none__">No topic</option>
          {topics.map((topic: any) => (
            <option key={topic.id} value={topic.id}>{topic.name}</option>
          ))}
        </select>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() =>
            void bulk(
              'delete',
              {},
              `Delete ${selected.size} selected question${selected.size === 1 ? '' : 's'}? They will be removed from any practice sets using them.`,
            )
          }
          className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50"
        >
          Delete
        </button>
      </ElearnBulkBar>

      {list.isPending ? (
        <QuestionBankSkeleton />
      ) : list.rows.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          {hasFilters ? 'No questions match your filters. ' : 'No questions here yet. '}
          {!hasFilters && (
            <>
              <button type="button" onClick={openCreate} className="font-extrabold text-brand-700 underline">
                Add the first question
              </button>
              {' or '}
            </>
          )}
          <Link to={scanHref} className="font-extrabold text-brand-700 underline">
            scan question pages with AI
          </Link>
          .
        </div>
      ) : (
        <>
          {list.rows.length > 1 && (
            <label className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold text-muted">
              <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all questions on this page" className="h-4 w-4 accent-brand-700" />
              Select all on this page
            </label>
          )}
          <div className={`space-y-3 transition-opacity ${list.isFetching ? 'opacity-60' : ''}`}>
            {list.rows.map((item: any) => (
              <article key={item.id} className="rounded border border-line bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selected.has(item.id)}
                    onChange={() => toggleSelected(item.id)}
                    aria-label={`Select question: ${String(item.question ?? '').slice(0, 60)}`}
                    className="h-4 w-4 accent-brand-700"
                  />
                  <span className={`rounded px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${typeBadgeTone(item.questionType)}`}>
                    {item.questionType}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
                    <ElearnIcon name={subjectIconKey(item.subjectSlug, item.subjectIcon)} size={13} />
                    {item.topic || 'No topic'}
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    <StatusPill status={item.status} />
                    <span className="text-[10px] font-bold text-muted">{item.difficulty}</span>
                  </span>
                </div>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <p className="whitespace-pre-line text-sm font-bold leading-relaxed text-ink">{item.question}</p>
                    {item.questionType === 'Objective' ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(item.options ?? []).map((option: string, index: number) => (
                          <span
                            key={index}
                            className={`rounded border px-2 py-1 text-[11px] ${
                              index === (item.answer ?? item.answerIndex)
                                ? 'border-brand-300 bg-brand-50 font-bold text-brand-900'
                                : 'border-line bg-cream text-muted'
                            }`}
                          >
                            <span className="font-extrabold">{String.fromCharCode(65 + index)}.</span> {option}
                          </span>
                        ))}
                      </div>
                    ) : (
                      item.modelAnswer && (
                        <p className="mt-2 line-clamp-2 whitespace-pre-line rounded border border-line bg-cream/60 px-3 py-2 text-[11px] text-muted">
                          <span className="font-extrabold text-ink">Model answer: </span>
                          {item.modelAnswer}
                        </p>
                      )
                    )}
                    {item.explanation && (
                      <p className="mt-1.5 line-clamp-2 text-[11px] text-muted">
                        <span className="font-bold text-ink">Explanation: </span>
                        {item.explanation}
                      </p>
                    )}
                  </div>
                  {item.diagramUrl && (
                    <img
                      src={item.diagramUrl}
                      alt="Question diagram"
                      className="h-20 w-28 shrink-0 rounded border border-line bg-white object-contain p-1"
                    />
                  )}
                </div>
                <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-line pt-3">
                  <button type="button" onClick={() => openEdit(item)} className={btnGhost}>
                    <Pencil size={12} aria-hidden="true" /> Edit
                  </button>
                  <button type="button" onClick={() => remove(item)} disabled={busyId === item.id} className={btnDanger}>
                    <Trash2 size={12} aria-hidden="true" /> Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
          <ElearnPager
            className="mt-3 rounded border border-line bg-white"
            total={list.total}
            page={list.page}
            pageCount={list.pageCount}
            limit={list.limit}
            onPage={list.setPage}
            onLimit={list.setLimit}
            disabled={list.isFetching}
            noun="question(s)"
          />
        </>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit question' : `Add ${examType?.name ?? ''} question`}
        description={`${subject?.name ?? 'Subject'} · ${examType?.name ?? 'Exam'} ${year?.label ?? year?.year ?? ''}`}
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="question-form" disabled={saving || uploading} className={btnPrimary}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add question'}
            </button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="question-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Question type">
              <select
                value={form.questionType}
                onChange={(e) => setForm({ ...form, questionType: e.target.value as QuestionForm['questionType'] })}
                className={inputCls}
              >
                <option value="Objective">Objective</option>
                {isWaec && <option value="Theory">Theory</option>}
                {isWaec && <option value="Practical">Practical</option>}
              </select>
            </Field>
            <Field label="Difficulty">
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as QuestionForm['difficulty'] })} className={inputCls}>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as QuestionForm['status'] })} className={inputCls}>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </Field>
          </div>
          {!isWaec && (
            <p className="rounded border border-brand-200 bg-brand-50 px-3 py-2 text-[11px] font-semibold text-brand-800">
              {examType?.name ?? 'This exam type'} questions are objective only. Theory and Practical are only available for WAEC.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <div>
              <p className="text-xs font-bold text-ink">Topic</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <select
                  value={form.topicId}
                  onChange={(e) => setForm({ ...form, topicId: e.target.value })}
                  className={`${inputCls} mt-0 min-w-0 flex-1`}
                >
                  <option value="">No topic</option>
                  {topics.map((topic: any) => (
                    <option key={topic.id} value={topic.id}>{topic.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewTopic((value) => !value);
                    setTopicError(null);
                  }}
                  className={btnGhost}
                >
                  <Plus size={13} aria-hidden="true" /> New topic
                </button>
              </div>
              {showNewTopic && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    value={newTopicName}
                    onChange={(event) => setNewTopicName(event.target.value)}
                    placeholder="e.g. Quadratic Equations"
                    className={`${inputCls} mt-0 min-w-0 flex-1`}
                    maxLength={120}
                  />
                  <button type="button" onClick={() => void createTopicInline()} disabled={creatingTopic} className={btnGhost}>
                    {creatingTopic ? 'Adding…' : 'Create & select'}
                  </button>
                </div>
              )}
              {topicError && <p className="mt-1 text-[11px] font-semibold text-rose-700">{topicError}</p>}
              <p className="mt-1 text-[10px] text-muted">
                Topics belong to {subject?.name ?? 'this subject'} and are shared across all exam years. Manage them on the Topics page.
              </p>
            </div>
            <Field label="Order">
              <input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={inputCls} />
            </Field>
          </div>

          <Field label="Question">
            <textarea value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} rows={3} className={textareaCls} required />
          </Field>

          <div className="rounded border border-line bg-cream/50 p-3">
            <p className="text-[11px] font-extrabold text-ink">Diagram image <span className="font-semibold text-muted">(optional)</span></p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded border border-line bg-white px-3.5 text-xs font-extrabold text-brand-800 hover:border-brand-500">
                <ImagePlus size={14} aria-hidden="true" /> {uploading ? 'Processing…' : 'Upload image'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    void onDiagramFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              {form.diagramUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, diagramUrl: '' })}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-3 text-xs font-bold text-rose-600 hover:border-rose-300"
                >
                  <X size={13} aria-hidden="true" /> Remove image
                </button>
              )}
            </div>
            <input
              value={form.diagramUrl.startsWith('data:') ? '' : form.diagramUrl}
              onChange={(e) => setForm({ ...form, diagramUrl: e.target.value })}
              placeholder="Or paste an image URL (https://…)"
              className={`${inputCls} mt-2`}
            />
            {form.diagramUrl && (
              <img
                src={form.diagramUrl}
                alt="Diagram preview"
                className="mt-3 max-h-52 w-auto max-w-full rounded border border-line bg-white object-contain p-1"
              />
            )}
            <p className="mt-2 text-[10px] text-muted">
              Uploaded images are resized to max 1280px and saved with the question so they appear in Past Questions and CBT sessions.
            </p>
          </div>

          {form.questionType === 'Objective' ? (
            <div>
              <p className="mb-1.5 text-[11px] font-extrabold text-ink">
                Options <span className="font-semibold text-muted">— click the letter to mark the correct answer</span>
              </p>
              <div className="space-y-2">
                {form.options.map((option, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, answerIndex: index })}
                      aria-label={`Mark option ${String.fromCharCode(65 + index)} as correct`}
                      aria-pressed={form.answerIndex === index}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border text-xs font-extrabold transition ${
                        form.answerIndex === index
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-line bg-white text-muted hover:border-brand-400'
                      }`}
                    >
                      {form.answerIndex === index ? <Check size={14} aria-hidden="true" /> : String.fromCharCode(65 + index)}
                    </button>
                    <input
                      value={option}
                      onChange={(e) => setOption(index, e.target.value)}
                      placeholder={`Option ${String.fromCharCode(65 + index)}`}
                      className="min-h-10 flex-1 rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
                    />
                    {form.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(index)}
                        aria-label={`Remove option ${String.fromCharCode(65 + index)}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-muted hover:border-rose-300 hover:text-rose-600"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
                {form.options.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, options: [...form.options, ''] })}
                    className="mt-1 inline-flex min-h-8 items-center gap-1 rounded border border-dashed border-brand-300 px-3 text-[11px] font-extrabold text-brand-800 hover:bg-brand-50"
                  >
                    <Plus size={12} aria-hidden="true" /> Add option
                  </button>
                )}
              </div>
            </div>
          ) : (
            <Field label="Model answer / marking guide">
              <textarea
                value={form.modelAnswer}
                onChange={(e) => setForm({ ...form, modelAnswer: e.target.value })}
                rows={5}
                className={textareaCls}
                placeholder="Expected answer or marking points shown to students when they reveal the answer."
              />
            </Field>
          )}

          <Field label="Explanation">
            <textarea
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              rows={3}
              className={textareaCls}
              placeholder="Explain why the answer is correct (shown after submission / reveal)."
            />
          </Field>
        </form>
      </SlideOver>
    </div>
  );
};

// ─── Practice sets (legacy curated CBT builder) ───────────────────────────────

interface PracticeForm {
  title: string;
  body: 'JAMB' | 'WAEC' | 'NECO' | 'BECE' | 'School';
  description: string;
  durationMins: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  passMark: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  questionIds: string[];
}

const emptyPractice: PracticeForm = {
  title: '',
  body: 'School',
  description: '',
  durationMins: 10,
  difficulty: 'Medium',
  passMark: 50,
  status: 'DRAFT',
  questionIds: [],
};

export const ElearnPracticeSetsPage = () => {
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/practice-sets');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<PracticeForm>({ ...emptyPractice });
  const [options, setOptions] = useState<any[]>([]);
  const [editQuestionMeta, setEditQuestionMeta] = useState<Record<string, any>>({});
  const [optionSearch, setOptionSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadOptions = async () => {
    try {
      const res = await elearnApi.get<any[]>('staff', '/practice-sets/question-options');
      setOptions(res.data ?? []);
    } catch {
      /* handled on save/listing */
    }
  };

  useEffect(() => {
    if (open) loadOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const metaById = useMemo(() => {
    const map: Record<string, any> = { ...editQuestionMeta };
    for (const option of options) map[option.id] = option;
    return map;
  }, [options, editQuestionMeta]);

  const visibleOptions = useMemo(() => {
    const q = optionSearch.trim().toLowerCase();
    return options.filter(
      (option) =>
        !q ||
        `${option.question} ${option.topic} ${option.subjectName} ${option.examTypeName ?? ''} ${option.examYear ?? ''}`
          .toLowerCase()
          .includes(q),
    );
  }, [options, optionSearch]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyPractice, questionIds: [] });
    setEditQuestionMeta({});
    setOptionSearch('');
    setFormError(null);
    setOpen(true);
  };

  const openEdit = async (exam: any) => {
    setEditing(exam);
    setFormError(null);
    setOptionSearch('');
    setOpen(true);
    try {
      const res = await elearnApi.get<any>('staff', `/practice-sets/${exam.id}`);
      const detail = res.data;
      setForm({
        title: detail.title ?? '',
        body: detail.body ?? 'School',
        description: detail.description ?? '',
        durationMins: Number(detail.durationMins) || 10,
        difficulty: detail.difficulty ?? 'Medium',
        passMark: Number(detail.passMark) || 50,
        status: detail.status ?? 'DRAFT',
        questionIds: detail.questionIds ?? [],
      });
      const meta: Record<string, any> = {};
      for (const question of detail.questions ?? []) meta[question.id] = question;
      setEditQuestionMeta(meta);
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not load practice set.');
    }
  };

  const toggleQuestion = (id: string) => {
    setForm((prev) => ({
      ...prev,
      questionIds: prev.questionIds.includes(id)
        ? prev.questionIds.filter((item) => item !== id)
        : [...prev.questionIds, id],
    }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.title.trim()) return setFormError('Practice set title is required.');
    if (form.questionIds.length === 0) return setFormError('Choose at least one question.');
    setSaving(true);
    try {
      const payload = {
        ...form,
        durationMins: Number(form.durationMins) || 10,
        passMark: Number(form.passMark) || 50,
      };
      if (editing) await elearnApi.patch('staff', `/practice-sets/${editing.id}`, payload);
      else await elearnApi.post('staff', '/practice-sets', payload);
      setOpen(false);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save practice set.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (exam: any) => {
    if (!window.confirm(`Delete “${exam.title}”? Student attempts for this set are removed too.`)) return;
    setBusyId(exam.id);
    try {
      await elearnApi.del('staff', `/practice-sets/${exam.id}`);
      await reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete practice set.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Practice Sets"
        description="Curated timed CBT sets assembled from the question bank. Students also have the dynamic CBT Simulator on the public Elearning site."
        action={
          <button type="button" onClick={openCreate} className={btnPrimary}>
            <Plus size={14} aria-hidden="true" /> New practice set
          </button>
        }
      />
      <ErrorBanner message={error} />

      {loading ? (
        <ElearnListSkeleton rows={4} filters={false} />
      ) : data.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No practice sets yet. Build your first curated CBT set.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((exam: any) => (
            <article key={exam.id} className="flex flex-col rounded border border-line bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-brand-900 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">{exam.body}</span>
                <StatusPill status={exam.status} />
              </div>
              <h3 className="mt-2.5 text-sm font-extrabold leading-snug text-ink">{exam.title}</h3>
              <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{exam.description || 'No description.'}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold text-muted">
                <span className="rounded bg-cream px-2 py-0.5">{exam.questionCount} questions</span>
                <span className="rounded bg-cream px-2 py-0.5">{exam.durationMins} min</span>
                <span className="rounded bg-cream px-2 py-0.5">{exam.difficulty}</span>
                <span className="rounded bg-cream px-2 py-0.5">{exam.attempts} attempts</span>
              </div>
              <div className="mt-3 flex gap-1.5 border-t border-line pt-3">
                <button type="button" onClick={() => openEdit(exam)} className={btnGhost}><Pencil size={12} aria-hidden="true" /> Edit</button>
                <button type="button" onClick={() => remove(exam)} disabled={busyId === exam.id} className={btnDanger}><Trash2 size={12} aria-hidden="true" /> Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit practice set' : 'New practice set'}
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="practice-form" disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create practice set'}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="practice-form" onSubmit={save} className="space-y-4">
          <Field label="Title"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} placeholder="JAMB CBT Mock 2027 — Set 1" required /></Field>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className={textareaCls} /></Field>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Field label="Exam body">
              <select value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value as PracticeForm['body'] })} className={inputCls}>
                {['JAMB', 'WAEC', 'NECO', 'BECE', 'School'].map((body) => <option key={body} value={body}>{body}</option>)}
              </select>
            </Field>
            <Field label="Minutes"><input type="number" min={1} value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Difficulty">
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as PracticeForm['difficulty'] })} className={inputCls}>
                <option value="Easy">Easy</option><option value="Medium">Medium</option><option value="Hard">Hard</option>
              </select>
            </Field>
            <Field label="Pass mark %"><input type="number" min={0} max={100} value={form.passMark} onChange={(e) => setForm({ ...form, passMark: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PracticeForm['status'] })} className={inputCls}>
                <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
              </select>
            </Field>
          </div>

          <div className="rounded border border-line bg-cream p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold text-ink">Questions ({form.questionIds.length} selected)</p>
              {form.questionIds.length > 0 && (
                <button type="button" onClick={() => setForm({ ...form, questionIds: [] })} className="text-[10px] font-extrabold text-rose-600 hover:underline">Clear all</button>
              )}
            </div>
            {form.questionIds.length > 0 && (
              <ol className="mt-2 space-y-1 rounded border border-brand-100 bg-white p-2">
                {form.questionIds.map((id, index) => (
                  <li key={id} className="flex items-start gap-2 text-[11px] text-ink">
                    <span className="font-extrabold text-brand-700">{index + 1}.</span>
                    <span className="min-w-0 flex-1 line-clamp-1">{metaById[id]?.question ?? 'Question'}</span>
                    <button type="button" onClick={() => toggleQuestion(id)} aria-label="Remove question" className="text-muted hover:text-rose-600"><X size={12} aria-hidden="true" /></button>
                  </li>
                ))}
              </ol>
            )}
            <SearchField value={optionSearch} onChange={setOptionSearch} placeholder="Find questions by text, topic or subject…" className="mt-3" />
            <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {visibleOptions.length === 0 && (
                <p className="rounded border border-dashed border-line bg-white px-3 py-4 text-center text-[11px] text-muted">No questions found. Add questions in the Question Bank first.</p>
              )}
              {visibleOptions.map((option) => {
                const selected = form.questionIds.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => toggleQuestion(option.id)}
                    aria-pressed={selected}
                    className={`flex w-full items-start gap-2.5 rounded border px-3 py-2 text-left text-xs transition ${
                      selected ? 'border-brand-400 bg-brand-50' : 'border-line bg-white hover:border-brand-300'
                    }`}
                  >
                    <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-transparent'}`}>
                      <Check size={11} strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
                        {option.subjectName} · {option.topic || 'General'} · {option.questionType ?? 'Objective'}{' '}
                        {option.examTypeName ? `· ${option.examTypeName} ${option.examYear ?? ''}` : ''}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs font-semibold text-ink">{option.question}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </SlideOver>
    </div>
  );
};

// ─── Attempts & results ────────────────────────────────────────────────────────

export const ElearnAttemptsPage = () => {
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('ALL');
  const [minScore, setMinScore] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const list = useElearnPagedList<any>(
    ['elearn-attempts', query, kindFilter, minScore, maxScore, fromDate],
    '/attempts',
    {
      q: query || undefined,
      kind: kindFilter === 'ALL' ? undefined : kindFilter,
      minPercent: minScore === '' ? undefined : Number(minScore),
      maxPercent: maxScore === '' ? undefined : Number(maxScore),
      from: fromDate || undefined,
    },
    { initialLimit: 10 },
  );

  useEffect(() => {
    setSelected(new Set());
  }, [list.page, list.limit, query, kindFilter, minScore, maxScore, fromDate]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allSelected = list.rows.length > 0 && list.rows.every((row: any) => selected.has(row.id));
  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(list.rows.map((row: any) => row.id)));
  };

  const hasFilters = Boolean(searchInput || query || kindFilter !== 'ALL' || minScore !== '' || maxScore !== '' || fromDate);
  const resetFilters = () => {
    setSearchInput('');
    setQuery('');
    setKindFilter('ALL');
    setMinScore('');
    setMaxScore('');
    setFromDate('');
    list.resetPage();
  };

  const bulkDelete = async () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Delete ${selected.size} selected attempt(s) and their saved results? This cannot be undone.`)) return;
    setBulkBusy(true);
    setNotice(null);
    try {
      const res = await elearnApi.post<any>('staff', '/attempts/bulk', { ids: [...selected], action: 'delete' });
      const deleted = res.data?.deleted ?? res.data?.succeeded?.length ?? 0;
      setNotice(`${deleted} attempt${deleted === 1 ? '' : 's'} deleted.`);
      setSelected(new Set());
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not delete selected attempts.');
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Attempts & Results"
        description="Every saved practice set attempt and CBT simulator session, graded on the Elearn API. Scores, XP and time are written server-side."
        action={
          <button type="button" onClick={() => list.refetch()} className={btnGhost} disabled={list.isFetching}>
            <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
          </button>
        }
      />
      <ErrorBanner message={list.isError ? 'Could not load attempts.' : null} />
      {notice && (
        <p role="status" className="mb-3 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-semibold text-brand-800">
          {notice}
        </p>
      )}

      <div className="mb-4 rounded border border-line bg-white p-4">
        <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
          <form
            className="flex flex-1 flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(searchInput.trim());
              list.resetPage();
            }}
          >
            <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search by student, email or exam…" className="sm:flex-1" />
            <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">
              Search
            </button>
          </form>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={kindFilter}
              onChange={(event) => {
                setKindFilter(event.target.value);
                list.resetPage();
              }}
              aria-label="Filter attempts by type"
              className="min-h-10 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
            >
              <option value="ALL">All attempt types</option>
              <option value="CBT">CBT simulator</option>
              <option value="PRACTICE">Practice sets</option>
            </select>
            <label className="inline-flex items-center gap-1 text-[11px] font-bold text-muted">
              Min %
              <input
                type="number"
                min={0}
                max={100}
                value={minScore}
                onChange={(event) => {
                  setMinScore(event.target.value);
                  list.resetPage();
                }}
                aria-label="Minimum score percent"
                className="min-h-10 w-16 rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-[11px] font-bold text-muted">
              Max %
              <input
                type="number"
                min={0}
                max={100}
                value={maxScore}
                onChange={(event) => {
                  setMaxScore(event.target.value);
                  list.resetPage();
                }}
                aria-label="Maximum score percent"
                className="min-h-10 w-16 rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-[11px] font-bold text-muted">
              From
              <input
                type="date"
                value={fromDate}
                onChange={(event) => {
                  setFromDate(event.target.value);
                  list.resetPage();
                }}
                aria-label="Submitted on or after"
                className="min-h-10 rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
              />
            </label>
            {hasFilters && (
              <button type="button" onClick={resetFilters} className="min-h-10 rounded border border-line px-3 text-xs font-bold text-muted hover:text-ink">
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <ElearnBulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() => void bulkDelete()}
          className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50"
        >
          Delete selected attempts
        </button>
      </ElearnBulkBar>

      {list.isPending ? (
        <TablePageSkeleton rows={6} filters={false} />
      ) : list.rows.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          <BarChart3 size={22} className="mx-auto mb-2 text-muted/60" aria-hidden="true" />
          {hasFilters
            ? 'No attempts match your filters.'
            : 'No CBT attempts yet. When students submit a practice set or CBT simulator, their results appear here.'}
        </div>
      ) : (
        <div className="overflow-hidden rounded border border-line bg-white">
          <div className="hidden grid-cols-[24px_1.4fr_1.4fr_auto_auto_auto] items-center gap-3 border-b border-line bg-cream px-4 py-2.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-muted md:grid">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all attempts on this page" className="h-4 w-4 accent-brand-700" />
            <span>Student</span><span>Exam</span><span>Score</span><span>Time</span><span>Date</span>
          </div>
          <ul className={`divide-y divide-line transition-opacity ${list.isFetching ? 'opacity-60' : ''}`}>
            {list.rows.map((attempt: any) => (
              <li key={attempt.id} className="grid gap-2 px-4 py-3 md:grid-cols-[24px_1.4fr_1.4fr_auto_auto_auto] md:items-center md:gap-3">
                <input
                  type="checkbox"
                  checked={selected.has(attempt.id)}
                  onChange={() => toggle(attempt.id)}
                  aria-label={`Select ${attempt.studentName}'s attempt`}
                  className="h-4 w-4 accent-brand-700"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-ink">{attempt.studentName}</p>
                  <p className="truncate text-[10px] text-muted">{attempt.studentEmail || 'Guest'}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{attempt.examTitle}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-brand-700">
                    {attempt.kind === 'CBT' ? 'CBT Simulator' : 'Practice Set'} · {attempt.examBody === 'SCHOOL' ? 'School' : attempt.examBody}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded px-2.5 py-0.5 text-[10px] font-extrabold ${attempt.percent >= 70 ? 'bg-brand-100 text-brand-800' : attempt.percent >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                    {attempt.percent}%
                  </span>
                  <span className="text-[10px] font-semibold text-muted">{attempt.score}/{attempt.total}</span>
                </div>
                <span className="text-[10px] font-semibold text-muted">{Math.floor(attempt.timeSpentSec / 60)}m {attempt.timeSpentSec % 60}s</span>
                <span className="text-[10px] font-semibold text-muted">{attempt.date}</span>
              </li>
            ))}
          </ul>
          <ElearnPager
            total={list.total}
            page={list.page}
            pageCount={list.pageCount}
            limit={list.limit}
            onPage={list.setPage}
            onLimit={list.setLimit}
            disabled={list.isFetching}
            noun="attempt(s)"
          />
        </div>
      )}
    </div>
  );
};
