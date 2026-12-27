import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BellRing,
  Pencil,
  RotateCcw,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Card,
  CardHead,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Pill,
} from '@/components/dashboard/DashboardUI';
import {
  DEFAULT_FEE_NOTICE_DESIGN,
  FEE_NOTICE_PRESETS,
  RichNotificationContent,
  type FeeNoticeDesign,
} from '@/components/dashboard/RichNotificationContent';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';
import { UploadButton } from '@/lib/uploadthing';
import { ROUTES } from '@/routes/paths';

const NewsEditor = lazy(() => import('@/lib/mdxEditor').then((m) => ({ default: m.NewsEditor })));

interface AudienceOptions {
  classes: Array<{ id: string; name: string }>;
  students: Array<{
    id: string;
    name: string;
    classId?: string | null;
    className?: string;
    admissionNumber?: string;
  }>;
}

interface FeeNoticeRow {
  id: string;
  title: string;
  message: string;
  contentMarkdown?: string | null;
  kind: string;
  type: string;
  design?: FeeNoticeDesign | null;
  feeFilter?: any;
  link?: string | null;
  active: boolean;
  status: string;
  createdAt: string;
  updatedAt?: string;
  counts: { recipients: number; read: number; dismissed: number };
}

interface PreviewResult {
  count: number;
  recipients: number;
  sample: Array<{ id: string; name: string; className?: string }>;
  session: string;
  term: string;
  outstandingOnly: boolean;
}

const inputClass =
  'mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';
const labelClass = 'block text-xs font-bold uppercase tracking-wide text-muted';

const statusTone = (status: string) =>
  status === 'ACTIVE' ? 'emerald' : status === 'SCHEDULED' ? 'sky' : status === 'INACTIVE' ? 'rose' : 'ink';

export const FeeNoticesPage = () => {
  const qc = useQueryClient();
  const academic = useAcademicSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const autoEditRef = useRef<string | null>(null);
  const [title, setTitle] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [editorKey, setEditorKey] = useState(0);
  const [type, setType] = useState('WARNING');
  const [link, setLink] = useState('/dashboard/student/transactions');
  const [design, setDesign] = useState<Required<FeeNoticeDesign>>({
    ...DEFAULT_FEE_NOTICE_DESIGN,
  });
  const [session, setSession] = useState('');
  const [term, setTerm] = useState('');
  const [classIds, setClassIds] = useState<string[]>([]);
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [outstandingOnly, setOutstandingOnly] = useState(true);
  const [classSearch, setClassSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [sendBusy, setSendBusy] = useState(false);
  const [historyBusy, setHistoryBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<FeeNoticeRow | null>(null);
  const [audienceDirty, setAudienceDirty] = useState(false);
  const [notifyAgain, setNotifyAgain] = useState(false);
  const [publishDraft, setPublishDraft] = useState(false);
  const [correcting, setCorrecting] = useState<'title' | 'content' | null>(null);
  const [aiUndo, setAiUndo] = useState<{ title: string; markdown: string } | null>(null);
  const [settingsRow, setSettingsRow] = useState<FeeNoticeRow | null>(null);
  const [settingsFlags, setSettingsFlags] = useState({
    showOnLogin: true,
    showOnce: true,
    forceOpen: false,
  });
  const [settingsBusy, setSettingsBusy] = useState<'save' | 'resend' | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [generateInstruction, setGenerateInstruction] = useState('');
  const [aiBusy, setAiBusy] = useState<'generate' | 'enhance' | null>(null);

  useEffect(() => {
    if (!session && academic.data?.data.session) setSession(academic.data.data.session);
    if (!term && academic.data?.data.term) setTerm(academic.data.data.term);
  }, [academic.data?.data.session, academic.data?.data.term, session, term]);

  const options = useQuery({
    queryKey: ['fee-notice-audience-options'],
    queryFn: async () =>
      (await apiGet<AudienceOptions>('/finance/fee-notices/audience-options')).data,
  });

  const history = useQuery({
    queryKey: ['fee-notices'],
    queryFn: async () => (await apiGet<FeeNoticeRow[]>('/finance/fee-notices')).data,
  });

  const filteredClasses = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    return (options.data?.classes ?? []).filter((cls) => !q || cls.name.toLowerCase().includes(q));
  }, [options.data?.classes, classSearch]);

  const eligibleStudents = useMemo(() => {
    const list = options.data?.students ?? [];
    const byClass = classIds.length ? list.filter((student) => student.classId && classIds.includes(student.classId)) : list;
    const q = studentSearch.trim().toLowerCase();
    if (!q) return byClass;
    return byClass.filter((student) =>
      [student.name, student.admissionNumber ?? '', student.className ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [options.data?.students, classIds, studentSearch]);

  const markAudienceDirty = () => {
    if (editing) setAudienceDirty(true);
  };

  const toggleClass = (id: string) => {
    const next = classIds.includes(id)
      ? classIds.filter((value) => value !== id)
      : [...classIds, id];
    setClassIds(next);
    if (next.length) {
      const allowed = new Set(
        (options.data?.students ?? [])
          .filter((student) => student.classId && next.includes(student.classId))
          .map((student) => student.id),
      );
      setStudentIds((prev) => prev.filter((studentId) => allowed.has(studentId)));
    }
    markAudienceDirty();
    setPreview(null);
  };

  const toggleStudent = (id: string) => {
    setStudentIds((prev) => (prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]));
    markAudienceDirty();
    setPreview(null);
  };

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setMarkdown('');
    setEditorKey((key) => key + 1);
    setType('WARNING');
    setLink('/dashboard/student/transactions');
    setDesign({ ...DEFAULT_FEE_NOTICE_DESIGN });
    setClassIds([]);
    setStudentIds([]);
    setOutstandingOnly(true);
    setClassSearch('');
    setStudentSearch('');
    setPreview(null);
    setNotifyAgain(false);
    setAudienceDirty(false);
    setPublishDraft(false);
    setAiUndo(null);
    setError(null);
  };

  const startCreate = () => {
    resetForm();
    setSession(academic.data?.data.session ?? '');
    setTerm(academic.data?.data.term ?? '');
  };

  const startEdit = (row: FeeNoticeRow) => {
    const savedDesign = {
      ...DEFAULT_FEE_NOTICE_DESIGN,
      ...((row.design as Partial<FeeNoticeDesign> | null | undefined) ?? {}),
    } as Required<FeeNoticeDesign>;
    const filter = (row.feeFilter ?? {}) as any;
    setEditing(row);
    setTitle(row.title ?? '');
    const body = row.contentMarkdown ?? row.message ?? '';
    setMarkdown(body);
    setEditorKey((key) => key + 1);
    setType(row.type || 'WARNING');
    const actionLink =
      row.link || savedDesign.buttonLink || '/dashboard/student/transactions';
    setLink(actionLink);
    setDesign(savedDesign);
    setSession(filter.session || academic.data?.data.session || '');
    setTerm(filter.term || academic.data?.data.term || '');
    setClassIds(Array.isArray(filter.classIds) ? filter.classIds : []);
    setStudentIds(Array.isArray(filter.studentIds) ? filter.studentIds : []);
    setOutstandingOnly(filter.outstandingOnly !== undefined ? Boolean(filter.outstandingOnly) : true);
    setClassSearch('');
    setStudentSearch('');
    setPreview(null);
    setNotifyAgain(false);
    setAudienceDirty(false);
    setPublishDraft(!row.active);
    setAiUndo(null);
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const editId = searchParams.get('edit');
    if (!editId || !history.data || autoEditRef.current === editId) return;
    const row = history.data.find((item) => item.id === editId);
    if (!row) return;
    autoEditRef.current = editId;
    startEdit(row);
    const next = new URLSearchParams(searchParams);
    next.delete('edit');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, history.data]);

  const askSchoolAgent = (prompt?: string) => {
    window.dispatchEvent(
      new CustomEvent('lwu:ai-draft', {
        detail: {
          prompt:
            prompt ||
            'Create a fee notice draft for students with outstanding fees in the current term. Ask me for the title, message, class or students if needed, and save it as a draft for review.',
        },
      }),
    );
  };

  const correctWithAi = async (field: 'title' | 'content') => {
    const source = field === 'title' ? title.trim() : markdown.trim();
    if (!source) {
      setError(field === 'title' ? 'Enter a title first.' : 'Write the notification content first.');
      return;
    }
    setError(null);
    setNotice(null);
    setCorrecting(field);
    try {
      const response = await apiPost<{ corrected: string; model?: string }>(
        '/ai/agent/correct-text',
        { text: source, context: 'fee-notice' },
      );
      const corrected = String(response.data?.corrected ?? '').trim();
      if (!corrected) throw new Error('AI returned empty corrected text');
      setAiUndo({ title, markdown });
      if (field === 'title') {
        setTitle(corrected.slice(0, 140));
        setNotice('AI corrected the title. Review it and undo if needed.');
      } else {
        setMarkdown(corrected);
        setEditorKey((key) => key + 1);
        setNotice('AI corrected the fee notice text. Review it and undo if needed.');
      }
    } catch (err: any) {
      setError(err?.message ?? 'AI correction failed');
    } finally {
      setCorrecting(null);
    }
  };

  const undoAiChange = () => {
    if (!aiUndo) return;
    setTitle(aiUndo.title);
    setMarkdown(aiUndo.markdown);
    setEditorKey((key) => key + 1);
    setAiUndo(null);
    setNotice('AI change undone.');
  };

  const runAiNotice = async (mode: 'generate' | 'enhance') => {
    if (mode === 'enhance' && !title.trim() && !markdown.trim()) {
      setError('Write or generate the fee notice first, then enhance it with AI.');
      return;
    }
    setError(null);
    setNotice(null);
    setAiBusy(mode);
    try {
      const response = await apiPost<{ title: string; contentMarkdown: string }>(
        '/finance/fee-notices/ai',
        {
          ...payload(),
          mode,
          instruction: mode === 'generate' ? generateInstruction.trim() : '',
        },
      );
      const nextTitle = String(response.data?.title ?? '').trim().slice(0, 140);
      const nextMarkdown = String(response.data?.contentMarkdown ?? '').trim();
      if (!nextTitle && !nextMarkdown) throw new Error('AI returned empty notice content');
      setAiUndo({ title, markdown });
      if (nextTitle) setTitle(nextTitle);
      if (nextMarkdown) setMarkdown(nextMarkdown);
      setEditorKey((key) => key + 1);
      setGenerateOpen(false);
      setGenerateInstruction('');
      setNotice(
        mode === 'generate'
          ? 'AI generated a draft fee notice. Review and edit it before sending.'
          : 'AI enhanced the fee notice. Review it and undo if needed.',
      );
    } catch (err: any) {
      setError(err?.message ?? 'AI fee notice request failed');
    } finally {
      setAiBusy(null);
    }
  };

  const openSettings = (row: FeeNoticeRow) => {
    const saved = { ...DEFAULT_FEE_NOTICE_DESIGN, ...((row.design as Partial<FeeNoticeDesign>) ?? {}) };
    setSettingsRow(row);
    setSettingsFlags({
      showOnLogin: saved.showOnLogin !== false,
      showOnce: saved.showOnce !== false,
      forceOpen: saved.forceOpen === true,
    });
    setError(null);
  };

  const saveSettings = async () => {
    if (!settingsRow) return;
    setSettingsBusy('save');
    setError(null);
    try {
      await apiPatch(`/finance/fee-notices/${settingsRow.id}/settings`, settingsFlags);
      await qc.invalidateQueries({ queryKey: ['fee-notices'] });
      setNotice(`Popup settings saved for "${settingsRow.title}".`);
      setSettingsRow(null);
    } catch (err: any) {
      setError(err?.message ?? 'Could not save fee notice settings');
    } finally {
      setSettingsBusy(null);
    }
  };

  const resendFromSettings = async () => {
    if (!settingsRow) return;
    setSettingsBusy('resend');
    setError(null);
    try {
      const response = await apiPost<FeeNoticeRow>(`/finance/fee-notices/${settingsRow.id}/resend`, {});
      await qc.invalidateQueries({ queryKey: ['fee-notices'] });
      setNotice(
        response.message ?? `Fee notice re-sent to ${response.data?.counts?.recipients ?? 0} student(s).`,
      );
      setSettingsRow(null);
    } catch (err: any) {
      setError(err?.message ?? 'Could not resend fee notice');
    } finally {
      setSettingsBusy(null);
    }
  };

  const updateDesign = <K extends keyof FeeNoticeDesign>(key: K, value: FeeNoticeDesign[K]) => {
    setDesign((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (presetId: string) => {
    const preset = FEE_NOTICE_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setDesign((prev) => ({
      ...prev,
      ...DEFAULT_FEE_NOTICE_DESIGN,
      ...preset.design,
      preset: preset.id,
      bannerUrl: prev.bannerUrl,
      logoUrl: prev.logoUrl,
      buttonLabel: prev.buttonLabel,
      buttonLink: prev.buttonLink,
      showIcon: prev.showIcon,
      pinned: prev.pinned,
    }));
  };

  const payload = () => ({
    title: title.trim(),
    contentMarkdown: markdown.trim(),
    type,
    link: link.trim(),
    session,
    term,
    classIds,
    studentIds,
    outstandingOnly,
    design: {
      ...design,
      buttonLink: design.buttonLink || link || '/dashboard/student/transactions',
    },
  });

  const runPreview = async () => {
    setError(null);
    setPreviewBusy(true);
    try {
      const response = await apiPost<PreviewResult>('/finance/fee-notices/preview', payload());
      setPreview(response.data);
    } catch (err: any) {
      setError(err?.message ?? 'Could not check audience');
    } finally {
      setPreviewBusy(false);
    }
  };

  const send = async () => {
    setError(null);
    setNotice(null);
    if (!title.trim()) {
      setError('Enter a notification title.');
      return;
    }
    if (!markdown.trim()) {
      setError('Write the notification content in the editor.');
      return;
    }
    setSendBusy(true);
    try {
      if (editing) {
        const response = await apiPatch<FeeNoticeRow>(`/finance/fee-notices/${editing.id}`, {
          ...payload(),
          syncAudience: audienceDirty,
          notifyAgain,
          active: editing.active ? true : publishDraft,
        });
        const recipients = response.data.counts?.recipients ?? preview?.count ?? 0;
        setNotice(
          !editing.active && !publishDraft
            ? `Fee notice draft updated for ${recipients} student(s).`
            : notifyAgain
              ? `Fee notice updated and re-sent to ${recipients} student(s).`
              : `Fee notice updated for ${recipients} student(s).`,
        );
        resetForm();
        await qc.invalidateQueries({ queryKey: ['fee-notices'] });
      } else {
        const response = await apiPost<FeeNoticeRow>('/finance/fee-notices', payload());
        setNotice(
          `Fee notice sent to ${response.data.counts?.recipients ?? preview?.count ?? 0} student(s).`,
        );
        setTitle('');
        setMarkdown('');
        setEditorKey((key) => key + 1);
        setPreview(null);
        setAiUndo(null);
        await qc.invalidateQueries({ queryKey: ['fee-notices'] });
      }
    } catch (err: any) {
      setError(err?.message ?? (editing ? 'Could not update fee notice' : 'Could not send fee notice'));
    } finally {
      setSendBusy(false);
    }
  };

  const setHistoryActive = async (row: FeeNoticeRow, active: boolean) => {
    setHistoryBusy(`active:${row.id}`);
    setError(null);
    try {
      await apiPost(`/finance/fee-notices/${row.id}/active`, { active });
      await qc.invalidateQueries({ queryKey: ['fee-notices'] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not update fee notice');
    } finally {
      setHistoryBusy(null);
    }
  };

  const removeHistory = async (row: FeeNoticeRow) => {
    if (!window.confirm(`Delete fee notification "${row.title}"?`)) return;
    setHistoryBusy(`delete:${row.id}`);
    setError(null);
    try {
      await apiDelete(`/finance/fee-notices/${row.id}`);
      await qc.invalidateQueries({ queryKey: ['fee-notices'] });
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete fee notice');
    } finally {
      setHistoryBusy(null);
    }
  };

  const appendUploadedImage = (url: string) => {
    setMarkdown((prev) => `${prev}${prev.trim() ? '\n\n' : ''}![Fee notice image](${url})\n`);
    setEditorKey((key) => key + 1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Finance · Admin only"
        title="Fee Notifications"
        text="Compose a rich fee reminder, choose classes or individual students, style the popup, and send it to student accounts in real time."
        actions={
          <>
            <button
              type="button"
              onClick={() => askSchoolAgent()}
              className="inline-flex min-h-11 items-center rounded border border-brand-500 bg-brand-50 px-4 text-sm font-bold text-brand-800 hover:bg-brand-100"
            >
              <Sparkles size={15} className="mr-2" /> Ask School Agent
            </button>
            {editing && (
              <button
                type="button"
                onClick={startCreate}
                className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 text-sm font-bold text-brand-800 hover:border-brand-500"
              >
                <Pencil size={15} className="mr-2" /> New notice
              </button>
            )}
            <Link
              to={ROUTES.adminFinance}
              className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 text-sm font-bold text-brand-800 hover:border-brand-500"
            >
              <ArrowLeft size={15} className="mr-2" /> Payments & Transactions
            </Link>
          </>
        }
      />
      {editing && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
              <Pencil size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-extrabold">
                  Editing {editing.active ? 'sent' : 'draft'} fee notice: “{editing.title}”
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-900/80">
                  Content and style changes update the existing notice. Recipient changes are synced
                  only when you change the audience controls.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-semibold">
                  {!editing.active && (
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={publishDraft}
                        onChange={(event) => setPublishDraft(event.target.checked)}
                        className="h-4 w-4 accent-brand-700"
                      />
                      Publish and send this draft
                    </label>
                  )}
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={notifyAgain}
                      onChange={(event) => setNotifyAgain(event.target.checked)}
                      className="h-4 w-4 accent-brand-700"
                    />
                    Notify recipients again (re-show popup)
                  </label>
                  {audienceDirty && (
                    <span className="rounded-full bg-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-950">
                      Audience edited — recipients will be recalculated
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                startCreate();
                setNotice('Edit cancelled.');
              }}
              className="inline-flex min-h-9 items-center rounded border border-amber-300 bg-white px-3 text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              <X size={13} className="mr-1" /> Cancel edit
            </button>
          </div>
        </div>
      )}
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

      <div className="grid gap-4 xl:grid-cols-[310px_minmax(0,1fr)_300px]">
        {/* LEFT: audience */}
        <div className="space-y-4">
          <Card>
            <CardHead title="Audience" sub="All students, selected classes or individual students." />
            <div className="space-y-4 p-4">
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs font-bold text-muted">
                  Session
                  <select
                    value={session}
                    onChange={(event) => {
                      setSession(event.target.value);
                      markAudienceDirty();
                      setPreview(null);
                    }}
                    className={inputClass}
                  >
                    {(academic.data?.data.sessionOptions ?? []).map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-bold text-muted">
                  Term
                  <select
                    value={term}
                    onChange={(event) => {
                      setTerm(event.target.value);
                      markAudienceDirty();
                      setPreview(null);
                    }}
                    className={inputClass}
                  >
                    {['First Term', 'Second Term', 'Third Term'].map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="flex items-start gap-2 rounded border border-line bg-cream/70 p-3 text-sm font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={outstandingOnly}
                  onChange={(event) => {
                    setOutstandingOnly(event.target.checked);
                    markAudienceDirty();
                    setPreview(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-brand-700"
                />
                <span>
                  Only students with outstanding fees
                  <span className="block text-xs font-normal text-muted">Uncheck to include paid-up students.</span>
                </span>
              </label>

              <section>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">
                    Classes {classIds.length ? `(${classIds.length})` : '(all)'}
                  </p>
                  {classIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setClassIds([]);
                        markAudienceDirty();
                        setPreview(null);
                      }}
                      className="text-[11px] font-bold text-brand-700 hover:underline"
                    >
                      All classes
                    </button>
                  )}
                </div>
                <label className="relative mt-2 block">
                  <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={classSearch}
                    onChange={(event) => setClassSearch(event.target.value)}
                    placeholder="Filter classes…"
                    className="min-h-9 w-full rounded border border-line bg-white pl-8 pr-2 text-xs outline-none focus:border-brand-500"
                  />
                </label>
                <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded border border-line p-2">
                  {filteredClasses.length === 0 ? (
                    <li className="py-2 text-center text-xs text-muted">No classes found</li>
                  ) : (
                    filteredClasses.map((cls) => (
                      <li key={cls.id}>
                        <label className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1.5 text-xs font-semibold hover:bg-brand-50">
                          <input
                            type="checkbox"
                            checked={classIds.includes(cls.id)}
                            onChange={() => toggleClass(cls.id)}
                            className="h-4 w-4 accent-brand-700"
                          />
                          {cls.name}
                        </label>
                      </li>
                    ))
                  )}
                </ul>
              </section>

              <section>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">
                    Students {studentIds.length ? `(${studentIds.length})` : '(all matching)'}
                  </p>
                  {studentIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStudentIds([]);
                        markAudienceDirty();
                        setPreview(null);
                      }}
                      className="text-[11px] font-bold text-brand-700 hover:underline"
                    >
                      Clear students
                    </button>
                  )}
                </div>
                <label className="relative mt-2 block">
                  <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={studentSearch}
                    onChange={(event) => setStudentSearch(event.target.value)}
                    placeholder="Filter by name or admission no…"
                    className="min-h-9 w-full rounded border border-line bg-white pl-8 pr-2 text-xs outline-none focus:border-brand-500"
                  />
                </label>
                <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded border border-line p-2">
                  {options.isPending ? (
                    <li className="p-2"><LoadingSkeleton rows={2} /></li>
                  ) : eligibleStudents.length === 0 ? (
                    <li className="py-2 text-center text-xs text-muted">No students match this filter</li>
                  ) : (
                    eligibleStudents.map((student) => (
                      <li key={student.id}>
                        <label className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1.5 text-xs hover:bg-brand-50">
                          <input
                            type="checkbox"
                            checked={studentIds.includes(student.id)}
                            onChange={() => toggleStudent(student.id)}
                            className="h-4 w-4 accent-brand-700"
                          />
                          <span className="min-w-0">
                            <span className="block truncate font-bold text-ink">{student.name}</span>
                            <span className="block truncate text-[10px] text-muted">
                              {student.admissionNumber || student.className || 'Student'}
                            </span>
                          </span>
                        </label>
                      </li>
                    ))
                  )}
                </ul>
              </section>
            </div>
          </Card>

          <Card>
            <CardHead title="Delivery settings" sub="Message type, click-through and optional pin." />
            <div className="space-y-3 p-4">
              <label className="block">
                <span className={labelClass}>Notice style</span>
                <select value={type} onChange={(event) => setType(event.target.value)} className={inputClass}>
                  <option value="INFO">Info</option>
                  <option value="WARNING">Fee reminder</option>
                  <option value="CRITICAL">Urgent</option>
                  <option value="SUCCESS">Positive</option>
                  <option value="EVENT">Event</option>
                  <option value="SYSTEM">System</option>
                </select>
              </label>
              <label className="block">
                <span className={labelClass}>Click-through link</span>
                <input
                  value={link}
                  onChange={(event) => setLink(event.target.value)}
                  placeholder="/dashboard/student/transactions"
                  className={inputClass}
                />
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={design.pinned}
                  onChange={(event) => updateDesign('pinned', event.target.checked)}
                  className="h-4 w-4 accent-brand-700"
                />
                Pin notification
              </label>
            </div>
          </Card>
        </div>

        {/* CENTER: content + preview */}
        <Card>
          <CardHead title="Notification content" sub="Markdown rich text with MDXEditor, images supported." />
          <div className="space-y-4 p-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={labelClass}>Title</span>
                <button
                  type="button"
                  onClick={() => void correctWithAi('title')}
                  disabled={correcting !== null || !title.trim()}
                  className="inline-flex items-center gap-1.5 rounded border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-[11px] font-bold text-brand-800 hover:border-brand-500 disabled:opacity-50"
                >
                  <Sparkles size={12} aria-hidden="true" />
                  {correcting === 'title' ? 'Correcting…' : 'Correct title with AI'}
                </button>
              </div>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Fee reminder for First Term"
                maxLength={140}
                className="mt-1.5 min-h-12 w-full rounded border border-line bg-white px-3 font-display text-lg font-bold outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setGenerateOpen(true);
                }}
                disabled={aiBusy !== null || correcting !== null}
                className="inline-flex min-h-11 items-center rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                <Sparkles size={14} className="mr-2" aria-hidden="true" />
                {aiBusy === 'generate' ? 'Generating…' : 'Generate with AI'}
              </button>
              <button
                type="button"
                onClick={() => void runAiNotice('enhance')}
                disabled={aiBusy !== null || correcting !== null || (!title.trim() && !markdown.trim())}
                title="Rewrite the current title and content to be clearer and more professional"
                className="inline-flex min-h-11 items-center rounded border border-brand-300 bg-brand-50 px-4 text-sm font-bold text-brand-800 hover:border-brand-500 disabled:opacity-50"
              >
                <Sparkles size={14} className="mr-2" aria-hidden="true" />
                {aiBusy === 'enhance' ? 'Enhancing…' : 'Enhance with AI'}
              </button>
              <button
                type="button"
                onClick={() => void correctWithAi('content')}
                disabled={correcting !== null || !markdown.trim()}
                className="inline-flex min-h-11 items-center rounded border border-brand-200 bg-brand-50 px-4 text-sm font-bold text-brand-800 hover:border-brand-500 disabled:opacity-50"
              >
                <Sparkles size={14} className="mr-2" aria-hidden="true" />
                {correcting === 'content' ? 'Correcting text…' : 'Correct text with AI'}
              </button>
              {aiUndo && (
                <button
                  type="button"
                  onClick={undoAiChange}
                  disabled={correcting !== null || aiBusy !== null}
                  className="inline-flex min-h-11 items-center rounded border border-line bg-white px-3 text-xs font-bold text-muted hover:border-amber-300 hover:text-amber-800 disabled:opacity-50"
                >
                  <RotateCcw size={13} className="mr-1.5" aria-hidden="true" />
                  Undo AI change
                </button>
              )}
              <UploadButton
                endpoint="feeNoticeUploader"
                label="Upload image into content"
                accept="image/*"
                onClientUploadComplete={(res) => {
                  const url = res?.[0]?.ufsUrl;
                  if (url) appendUploadedImage(url);
                }}
                onUploadError={(e) => setError(e?.message ?? 'Image upload failed')}
              />
              <span className="text-xs text-muted">Adds the uploaded image to the end of the content.</span>
            </div>

            <div className="overflow-hidden rounded border border-line bg-white">
              <Suspense fallback={<div className="p-6 text-sm text-muted">Loading editor…</div>}>
                <NewsEditor
                  key={editorKey}
                  initialValue={markdown}
                  onChange={(next) => setMarkdown(next)}
                />
              </Suspense>
            </div>

            <div className="rounded border border-line bg-cream p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">Live preview</p>
                <span className="text-[11px] text-muted">Student popup card preview</span>
              </div>
              <div className="flex justify-center">
                <RichNotificationContent
                  title={title || 'Fee reminder for this term'}
                  markdown={markdown || 'Your fee notice content will appear here.'}
                  design={design}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* RIGHT: style inspector + send */}
        <div className="space-y-4">
          <Card>
            <CardHead title="Style inspector" sub="Presets, corners, text sizes, colours and images." />
            <div className="space-y-4 p-4">
              <div>
                <p className={labelClass}>Template preset</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {FEE_NOTICE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`rounded border px-2 py-2 text-left text-[11px] font-bold transition ${
                        design.preset === preset.id
                          ? 'border-brand-500 bg-brand-50 text-brand-900'
                          : 'border-line bg-white text-muted hover:border-brand-300'
                      }`}
                    >
                      <span
                        className="mb-1 block h-3 w-8 rounded"
                        style={{
                          background: preset.design.accentColor,
                          borderRadius: Math.min(12, preset.design.radius ?? 12),
                        }}
                      />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['accentColor', 'Accent'],
                    ['backgroundColor', 'Background'],
                    ['textColor', 'Text'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block text-[10px] font-bold uppercase text-muted">
                    {label}
                    <input
                      type="color"
                      value={String(design[key])}
                      onChange={(event) => updateDesign(key, event.target.value)}
                      className="mt-1 h-10 w-full cursor-pointer rounded border border-line bg-white p-1"
                    />
                  </label>
                ))}
              </div>

              <label className="block">
                <span className={labelClass}>Font</span>
                <select
                  value={design.fontFamily}
                  onChange={(event) => updateDesign('fontFamily', event.target.value)}
                  className={inputClass}
                >
                  <option value="inherit">School default</option>
                  <option value="Georgia, serif">Classic Serif</option>
                  <option value="ui-rounded, system-ui, sans-serif">Friendly Rounded</option>
                  <option value="ui-monospace, monospace">Monospace</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-muted">
                  Text size: {design.fontSize}px
                  <input
                    type="range"
                    min={12}
                    max={24}
                    value={design.fontSize}
                    onChange={(event) => updateDesign('fontSize', Number(event.target.value))}
                    className="mt-2 w-full accent-brand-700"
                  />
                </label>
                <label className="block text-xs font-bold text-muted">
                  Heading: {design.headingSize}px
                  <input
                    type="range"
                    min={16}
                    max={40}
                    value={design.headingSize}
                    onChange={(event) => updateDesign('headingSize', Number(event.target.value))}
                    className="mt-2 w-full accent-brand-700"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-muted">
                  Corner radius: {design.radius}px
                  <input
                    type="range"
                    min={0}
                    max={44}
                    value={design.radius}
                    onChange={(event) => updateDesign('radius', Number(event.target.value))}
                    className="mt-2 w-full accent-brand-700"
                  />
                </label>
                <label className="block text-xs font-bold text-muted">
                  Card width: {design.width}px
                  <input
                    type="range"
                    min={320}
                    max={620}
                    step={10}
                    value={design.width}
                    onChange={(event) => updateDesign('width', Number(event.target.value))}
                    className="mt-2 w-full accent-brand-700"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <span className={labelClass}>Text alignment</span>
                <div className="grid grid-cols-2 gap-1 rounded border border-line bg-cream p-1">
                  {(['left', 'center'] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => updateDesign('alignment', value)}
                      className={`min-h-9 rounded text-xs font-bold capitalize ${
                        design.alignment === value ? 'bg-brand-900 text-white' : 'text-muted'
                      }`}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3">
                <div>
                  <span className={labelClass}>Banner image</span>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <UploadButton
                      endpoint="feeNoticeUploader"
                      label={design.bannerUrl ? 'Replace banner' : 'Upload banner'}
                      accept="image/*"
                      onClientUploadComplete={(res) => {
                        const url = res?.[0]?.ufsUrl;
                        if (url) updateDesign('bannerUrl', url);
                      }}
                      onUploadError={(e) => setError(e?.message ?? 'Banner upload failed')}
                    />
                    {design.bannerUrl && (
                      <button
                        type="button"
                        onClick={() => updateDesign('bannerUrl', null)}
                        className="text-xs font-bold text-rose-700 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {design.bannerUrl && (
                    <img src={design.bannerUrl} alt="" className="mt-2 h-20 w-full rounded border border-line object-cover" />
                  )}
                </div>
                <div>
                  <span className={labelClass}>Logo / avatar image</span>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <UploadButton
                      endpoint="feeNoticeUploader"
                      label={design.logoUrl ? 'Replace logo' : 'Upload logo'}
                      accept="image/*"
                      onClientUploadComplete={(res) => {
                        const url = res?.[0]?.ufsUrl;
                        if (url) updateDesign('logoUrl', url);
                      }}
                      onUploadError={(e) => setError(e?.message ?? 'Logo upload failed')}
                    />
                    {design.logoUrl && (
                      <button
                        type="button"
                        onClick={() => updateDesign('logoUrl', null)}
                        className="text-xs font-bold text-rose-700 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={design.showIcon}
                  onChange={(event) => updateDesign('showIcon', event.target.checked)}
                  className="h-4 w-4 accent-brand-700"
                />
                Show fee bell icon
              </label>

              <label className="block">
                <span className={labelClass}>Action button label</span>
                <input
                  value={design.buttonLabel ?? ''}
                  onChange={(event) => updateDesign('buttonLabel', event.target.value)}
                  placeholder="View my fees"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className={labelClass}>Action button link</span>
                <input
                  value={design.buttonLink ?? ''}
                  onChange={(event) => updateDesign('buttonLink', event.target.value)}
                  placeholder="/dashboard/student/transactions"
                  className={inputClass}
                />
              </label>
            </div>
          </Card>

          <Card>
            <CardHead
              title="Send"
              sub={
                editing
                  ? 'Save your edits to the existing fee notice.'
                  : 'Preview the audience first, then deliver.'
              }
            />
            <div className="space-y-3 p-4">
              <div className="flex items-start gap-2 rounded border border-line bg-cream p-3 text-xs text-muted">
                <Users size={15} className="mt-0.5 shrink-0 text-brand-700" />
                <span>
                  {classIds.length ? `${classIds.length} class(es)` : 'All classes'}
                  {' · '}
                  {studentIds.length ? `${studentIds.length} student(s)` : 'all matching students'}
                  {' · '}
                  {outstandingOnly ? 'outstanding only' : 'all balances'}
                </span>
              </div>
              {preview && (
                <div className="rounded border border-brand-200 bg-brand-50 p-3 text-xs text-brand-900">
                  <p className="font-extrabold">
                    {preview.count} recipient{preview.count === 1 ? '' : 's'} · {preview.session} · {preview.term}
                  </p>
                  {preview.sample.length > 0 && (
                    <p className="mt-1 leading-relaxed text-brand-800">
                      {preview.sample.map((student) => student.name).join(', ')}
                      {preview.count > preview.sample.length ? ` and ${preview.count - preview.sample.length} more` : ''}
                    </p>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => void runPreview()}
                disabled={previewBusy}
                className="inline-flex min-h-11 w-full items-center justify-center rounded border border-line bg-white px-4 text-sm font-bold text-brand-800 hover:border-brand-500 disabled:opacity-60"
              >
                <Search size={15} className="mr-2" />
                {previewBusy ? 'Checking…' : 'Preview recipients'}
              </button>
              <button
                type="button"
                onClick={() => void send()}
                disabled={sendBusy}
                className="inline-flex min-h-11 w-full items-center justify-center rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                <Send size={15} className="mr-2" />
                {sendBusy
                  ? 'Saving…'
                  : editing
                    ? editing.active
                      ? 'Save changes'
                      : publishDraft
                        ? 'Save & send draft'
                        : 'Save draft changes'
                    : 'Send fee notice'}
              </button>
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                <BellRing size={13} className="mt-0.5 shrink-0" />
                Students receive a live popup and a persistent notification in their notifications drawer.
              </p>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHead title="Sent fee notices" sub="Delivery counts, status and moderation." />
        {history.isPending ? (
          <div className="p-5"><LoadingSkeleton rows={3} /></div>
        ) : history.isError ? (
          <div className="p-5"><ErrorState message="Could not load fee notices" onRetry={() => history.refetch()} /></div>
        ) : !history.data?.length ? (
          <div className="p-5"><EmptyState message="No fee notices sent yet." /></div>
        ) : (
          <ul className="divide-y divide-line">
            {history.data.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-ink">{row.title}</p>
                    <Pill tone={statusTone(row.status)}>{row.status}</Pill>
                    <Pill tone="sky">{row.type}</Pill>
                  </div>
                  <p className="mt-1 line-clamp-2 max-w-3xl text-xs leading-relaxed text-muted">{row.message}</p>
                  <p className="mt-1 text-[11px] text-muted">
                    {row.counts.recipients} recipient(s) · {row.counts.read} read ·{' '}
                    {new Date(row.createdAt).toLocaleString()}
                    {row.updatedAt && row.updatedAt !== row.createdAt && (
                      <> · edited {new Date(row.updatedAt).toLocaleString()}</>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openSettings(row)}
                    className="inline-flex min-h-9 items-center rounded border border-line bg-white px-3 text-xs font-bold text-brand-800 hover:border-brand-500"
                  >
                    <Settings size={13} className="mr-1" /> Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(row)}
                    className="inline-flex min-h-9 items-center rounded border border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-800 hover:border-brand-500"
                  >
                    <Pencil size={13} className="mr-1" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={historyBusy === `active:${row.id}`}
                    onClick={() => void setHistoryActive(row, !row.active)}
                    className="min-h-9 rounded border border-line px-3 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:opacity-50"
                  >
                    {row.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    disabled={historyBusy === `delete:${row.id}`}
                    onClick={() => void removeHistory(row)}
                    className="inline-flex min-h-9 items-center rounded border border-rose-200 px-3 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 size={13} className="mr-1" /> Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={generateOpen}
        onClose={() => {
          if (aiBusy !== 'generate') setGenerateOpen(false);
        }}
        title="Generate fee notice with AI"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            AI will draft a title and message using the current class/student selection,{' '}
            {outstandingOnly ? 'outstanding balances only' : 'all balances'}, and the{' '}
            {session || 'current'} · {term || 'current term'} period. Nothing is sent until you click
            “Send fee notice”.
          </p>
          <label className="block">
            <span className={labelClass}>Instructions for AI (optional)</span>
            <textarea
              value={generateInstruction}
              onChange={(event) => setGenerateInstruction(event.target.value)}
              maxLength={600}
              rows={4}
              placeholder="e.g. Friendly reminder about First Term fees with a gentle warning about the deadline…"
              className={`${inputClass} min-h-28 py-2.5`}
            />
          </label>
          {error && (
            <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setGenerateOpen(false)}
              disabled={aiBusy === 'generate'}
              className="min-h-10 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void runAiNotice('generate')}
              disabled={aiBusy === 'generate'}
              className="inline-flex min-h-10 items-center rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <Sparkles size={14} className="mr-2" aria-hidden="true" />
              {aiBusy === 'generate' ? 'Generating draft…' : 'Generate draft'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(settingsRow)}
        onClose={() => {
          if (!settingsBusy) setSettingsRow(null);
        }}
        title={settingsRow ? `Settings — ${settingsRow.title}` : 'Fee notice settings'}
      >
        {settingsRow && (
          <div className="space-y-4">
            <div className="space-y-3">
              <label className="flex items-start gap-3 rounded border border-line bg-cream p-3 text-sm">
                <input
                  type="checkbox"
                  checked={settingsFlags.showOnLogin}
                  onChange={(event) =>
                    setSettingsFlags((prev) => ({ ...prev, showOnLogin: event.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-brand-700"
                />
                <span>
                  <span className="block font-bold text-ink">Show on login</span>
                  <span className="block text-xs leading-relaxed text-muted">
                    Show this fee notice popup every time a student signs in, even if they read it before.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-3 rounded border border-line bg-cream p-3 text-sm">
                <input
                  type="checkbox"
                  checked={settingsFlags.showOnce}
                  onChange={(event) =>
                    setSettingsFlags((prev) => ({ ...prev, showOnce: event.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-brand-700"
                />
                <span>
                  <span className="block font-bold text-ink">Show once per login</span>
                  <span className="block text-xs leading-relaxed text-muted">
                    Show the popup only once per login session after the student closes or acts on it.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-3 rounded border border-amber-200 bg-amber-50 p-3 text-sm">
                <input
                  type="checkbox"
                  checked={settingsFlags.forceOpen}
                  onChange={(event) =>
                    setSettingsFlags((prev) => ({ ...prev, forceOpen: event.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-brand-700"
                />
                <span>
                  <span className="block font-bold text-ink">Force open (lock dashboard)</span>
                  <span className="block text-xs leading-relaxed text-muted">
                    Students cannot close the popup. The dashboard stays blurred and locked until they click the
                    “View fees” button and open the transactions page. Only works while this notice is active.
                  </span>
                </span>
              </label>
            </div>

            {!settingsRow.active && (
              <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                This notice is currently inactive. Saving settings does not activate it; use Resend to push it
                to students now.
              </p>
            )}
            {error && (
              <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => void resendFromSettings()}
                disabled={settingsBusy !== null}
                className="inline-flex min-h-11 items-center rounded border border-brand-500 bg-brand-50 px-4 text-sm font-bold text-brand-800 hover:bg-brand-100 disabled:opacity-50"
              >
                <Send size={14} className="mr-2" aria-hidden="true" />
                {settingsBusy === 'resend'
                  ? 'Resending…'
                  : `Resend to ${settingsRow.counts?.recipients ?? 0} student(s)`}
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsRow(null)}
                  disabled={settingsBusy !== null}
                  className="min-h-10 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void saveSettings()}
                  disabled={settingsBusy !== null}
                  className="min-h-10 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {settingsBusy === 'save' ? 'Saving…' : 'Save settings'}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
