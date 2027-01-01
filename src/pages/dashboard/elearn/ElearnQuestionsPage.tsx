import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bot, Check, ChevronRight, ImagePlus, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ROUTES } from '@/routes/paths';
import { ElearnIcon, subjectIconKey } from '@/elearning/icons';
import { RichText } from '@/elearning/components/RichText';
import {
  FORMAT_OPTIONS,
  extractBlankIds,
  formatLabel,
  getQuestionFormat,
  parseAcceptedInput,
} from '@/elearning/questionUtils';
import { compressImageFile } from '@/elearning/imageUtils';
import type { QuestionFormat } from '@/elearning/types';
import {
  btnDanger,
  btnGhost,
  btnPrimary,
  ErrorBanner,
  Field,
  PageHeader,
  SearchField,
  SlideOver,
  StatusPill,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';
import { ElearnBulkBar, ElearnPager, useElearnPagedList } from '@/components/elearn-admin/ElearnListUI';
import { QuestionAiDrawer } from '@/components/elearn-admin/QuestionAiDrawer';
import { QuestionBankSkeleton } from '@/components/ui/PageSkeletons';

const RichEditor = lazy(() => import('@/lib/mdxEditor').then((m) => ({ default: m.RichEditor })));

const inputClsSm =
  'min-h-10 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500';

const EditorFallback = () => (
  <div className="flex min-h-28 items-center justify-center rounded border border-line bg-cream/40 text-xs font-semibold text-muted">
    Loading rich editor…
  </div>
);

interface BlankForm {
  accepted: string;
  ignoreCase: boolean;
  numeric: boolean;
  tolerance: number;
}

interface QForm {
  questionFormat: QuestionFormat;
  question: string;
  options: string[];
  answerIndex: number;
  correctIndexes: number[];
  blanks: Record<string, BlankForm>;
  modelAnswer: string;
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  diagramUrl: string;
  order: number;
  topicIds: string[];
  sharedContentId: string;
}

const emptyForm: QForm = {
  questionFormat: 'MCQ_SINGLE',
  question: '',
  options: ['', '', '', ''],
  answerIndex: 0,
  correctIndexes: [],
  blanks: {},
  modelAnswer: '',
  explanation: '',
  difficulty: 'Medium',
  status: 'PUBLISHED',
  diagramUrl: '',
  order: 0,
  topicIds: [],
  sharedContentId: '',
};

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
  const { data: sharedContents = [], reload: reloadShared } = useElearnStaffList<any>(
    subjectSlug ? `/shared-contents?subjectSlug=${encodeURIComponent(subjectSlug)}` : null,
  );
  const isWaec = examType?.slug === 'waec';

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('');
  const [sharedFilter, setSharedFilter] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<QForm>({ ...emptyForm });
  const [formKey, setFormKey] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newTopicName, setNewTopicName] = useState('');
  const [creatingTopic, setCreatingTopic] = useState(false);

  const [transferOpen, setTransferOpen] = useState(false);
  const [transferMode, setTransferMode] = useState<'copy' | 'move'>('copy');
  const [targetExamTypeId, setTargetExamTypeId] = useState('');
  const [targetYearId, setTargetYearId] = useState('');
  const [transferStatus, setTransferStatus] = useState('keep');
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferResult, setTransferResult] = useState<any | null>(null);
  const { data: targetYears = [] } = useElearnStaffList<any>(
    transferOpen && targetExamTypeId ? `/exam-types/${targetExamTypeId}/years` : null,
  );

  const base = `${ROUTES.elearnQuestions}/${examTypeId}/${yearId}/${subjectSlug}`;
  const scanHref = `${base}/scan`;

  const list = useElearnPagedList<any>(
    [
      'elearn-questions',
      examTypeId ?? '',
      yearId ?? '',
      subjectSlug ?? '',
      query,
      formatFilter,
      difficultyFilter,
      statusFilter,
      topicFilter,
      sharedFilter,
    ],
    '/questions',
    {
      examTypeId,
      examYearId: yearId,
      subject: subjectSlug,
      q: query || undefined,
      questionFormat: formatFilter === 'all' ? undefined : formatFilter,
      difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
      topicId: topicFilter || undefined,
      sharedContentId: sharedFilter || undefined,
    },
    { initialLimit: 10 },
  );

  useEffect(() => {
    setSelected(new Set());
  }, [list.page, list.limit, query, formatFilter, difficultyFilter, statusFilter, topicFilter, sharedFilter]);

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

  const hasFilters = Boolean(
    searchInput ||
      query ||
      formatFilter !== 'all' ||
      difficultyFilter !== 'all' ||
      statusFilter !== 'all' ||
      topicFilter ||
      sharedFilter,
  );
  const resetFilters = () => {
    setSearchInput('');
    setQuery('');
    setFormatFilter('all');
    setDifficultyFilter('all');
    setStatusFilter('all');
    setTopicFilter('');
    setSharedFilter('');
    list.resetPage();
  };

  const blankIds = useMemo(() => extractBlankIds(form.question), [form.question]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      options: ['', '', '', ''],
      order: list.total,
      topicIds: topicFilter ? [topicFilter] : [],
      sharedContentId: sharedFilter && sharedFilter !== 'none' ? sharedFilter : '',
      status: 'PUBLISHED',
    });
    setFormKey((value) => value + 1);
    setFormError(null);
    setNewTopicName('');
    setOpen(true);
  };

  const openEdit = (item: any) => {
    const format = getQuestionFormat(item);
    const config = item.answerConfig && typeof item.answerConfig === 'object' ? item.answerConfig : {};
    const blanks: Record<string, BlankForm> = {};
    for (const blank of Array.isArray(config.blanks) ? config.blanks : []) {
      blanks[String(blank.id)] = {
        accepted: (Array.isArray(blank.accepted) ? blank.accepted : []).join('\n'),
        ignoreCase: blank.ignoreCase !== false,
        numeric: Boolean(blank.numeric),
        tolerance: Number(blank.tolerance) || 0,
      };
    }
    for (const id of extractBlankIds(item.question)) {
      if (!blanks[id]) blanks[id] = { accepted: '', ignoreCase: true, numeric: false, tolerance: 0 };
    }
    setEditing(item);
    setForm({
      questionFormat: format,
      question: item.question ?? '',
      options: Array.isArray(item.options) && item.options.length >= 2 ? item.options.map(String) : ['', '', '', ''],
      answerIndex: Number(item.answer ?? item.answerIndex ?? 0) || 0,
      correctIndexes: format === 'MCQ_MULTIPLE' && Array.isArray(config.correctIndexes) ? config.correctIndexes.map(Number) : [],
      blanks,
      modelAnswer: item.modelAnswer ?? '',
      explanation: item.explanation ?? '',
      difficulty: (item.difficulty as QForm['difficulty']) || 'Medium',
      status: (item.status as QForm['status']) || 'PUBLISHED',
      diagramUrl: item.diagramUrl ?? '',
      order: Number(item.order) || 0,
      topicIds: Array.isArray(item.topicIds) ? [...item.topicIds] : item.topicId ? [item.topicId] : [],
      sharedContentId: item.sharedContentId ?? '',
    });
    setFormKey((value) => value + 1);
    setFormError(null);
    setNewTopicName('');
    setOpen(true);
  };

  const setOption = (index: number, value: string) =>
    setForm((prev) => {
      const options = [...prev.options];
      options[index] = value;
      return { ...prev, options };
    });
  const removeOption = (index: number) =>
    setForm((prev) => {
      if (prev.options.length <= 2) return prev;
      const options = prev.options.filter((_, idx) => idx !== index);
      const answerIndex = prev.answerIndex >= options.length ? 0 : prev.answerIndex > index ? prev.answerIndex - 1 : prev.answerIndex;
      const correctIndexes = prev.correctIndexes
        .filter((idx) => idx !== index)
        .map((idx) => (idx > index ? idx - 1 : idx));
      return { ...prev, options, answerIndex, correctIndexes };
    });
  const toggleTopic = (topicId: string) =>
    setForm((prev) => {
      const exists = prev.topicIds.includes(topicId);
      return { ...prev, topicIds: exists ? prev.topicIds.filter((id) => id !== topicId) : [...prev.topicIds, topicId] };
    });

  const createTopicInline = async () => {
    const name = newTopicName.trim();
    if (!name || !subjectSlug) return;
    setCreatingTopic(true);
    setFormError(null);
    try {
      const res = await elearnApi.post<any>('staff', '/topics', { subjectSlug, name, status: 'PUBLISHED' });
      await reloadTopics();
      setForm((prev) => ({ ...prev, topicIds: Array.from(new Set([...prev.topicIds, res.data.id])) }));
      setNewTopicName('');
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not create topic.');
    } finally {
      setCreatingTopic(false);
    }
  };

  const updateBlank = (id: string, patch: Partial<BlankForm>) =>
    setForm((prev) => ({
      ...prev,
      blanks: {
        ...prev.blanks,
        [id]: { ...{ accepted: '', ignoreCase: true, numeric: false, tolerance: 0 }, ...(prev.blanks[id] ?? {}), ...patch },
      },
    }));

  const onDiagramFile = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);
    setUploading(true);
    try {
      const { dataUrl } = await compressImageFile(file, { maxDim: 1280, quality: 0.82 });
      if (dataUrl.length > 1_900_000) throw new Error('That image is too large. Try a smaller diagram.');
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
    const isObjectiveChoice = form.questionFormat === 'MCQ_SINGLE' || form.questionFormat === 'MCQ_MULTIPLE';
    const isNonObjective = form.questionFormat === 'THEORY' || form.questionFormat === 'PRACTICAL';
    if (form.question.trim().length < 2) return setFormError('Write the question text.');
    if (isNonObjective && !isWaec) return setFormError('Theory and Practical questions are only available for WAEC.');
    const trimmedOptions = form.options.map((option) => option.trim());
    let answerConfig: any = null;
    if (isObjectiveChoice) {
      if (trimmedOptions.length < 2 || trimmedOptions.some((option) => !option)) {
        return setFormError('Fill in every option (2–6 options) or remove the empty ones.');
      }
      if (form.questionFormat === 'MCQ_SINGLE') {
        if (form.answerIndex < 0 || form.answerIndex >= trimmedOptions.length) return setFormError('Mark the correct option.');
      } else {
        const validIndexes = Array.from(new Set(form.correctIndexes)).filter((index) => index >= 0 && index < trimmedOptions.length);
        if (validIndexes.length < 2) return setFormError('Mark at least two correct options for a multiple-answer question.');
        answerConfig = { correctIndexes: validIndexes.sort((a, b) => a - b) };
      }
    }
    if (form.questionFormat === 'FILL_BLANK') {
      if (blankIds.length === 0) {
        return setFormError('Add at least one blank to the question using the “Insert blank” button in the editor.');
      }
      for (const id of blankIds) {
        if (parseAcceptedInput(form.blanks[id]?.accepted ?? '').length === 0) {
          return setFormError(`Add at least one accepted answer for blank ${id}.`);
        }
      }
      const blanks = blankIds.map((id) => {
        const entry = form.blanks[id] ?? { accepted: '', ignoreCase: true, numeric: false, tolerance: 0 };
        return {
          id,
          accepted: parseAcceptedInput(entry.accepted),
          ignoreCase: entry.ignoreCase,
          numeric: entry.numeric,
          tolerance: entry.numeric ? Math.max(0, Number(entry.tolerance) || 0) : 0,
        };
      });
      answerConfig = { blanks };
    }

    setSaving(true);
    try {
      const payload = {
        examTypeId,
        examYearId: yearId,
        subjectSlug,
        questionFormat: form.questionFormat,
        question: form.question,
        options: isObjectiveChoice ? trimmedOptions : [],
        answerIndex: form.questionFormat === 'MCQ_SINGLE' ? form.answerIndex : null,
        answerConfig: form.questionFormat === 'MCQ_MULTIPLE' || form.questionFormat === 'FILL_BLANK' ? answerConfig : null,
        modelAnswer: isNonObjective ? form.modelAnswer : '',
        explanation: form.explanation,
        difficulty: form.difficulty.toUpperCase(),
        status: form.status,
        diagramUrl: form.diagramUrl.trim() || null,
        order: Number(form.order) || 0,
        topicIds: form.topicIds,
        sharedContentId: form.sharedContentId || null,
      };
      if (editing) await elearnApi.patch('staff', `/questions/${editing.id}`, payload);
      else await elearnApi.post('staff', '/questions', payload);
      setOpen(false);
      setNotice(editing ? 'Question updated.' : 'Question added.');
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

  const openTransfer = () => {
    if (selected.size === 0) return;
    setTransferMode('copy');
    setTargetExamTypeId(examTypeId ?? '');
    setTargetYearId('');
    setTransferStatus('keep');
    setTransferError(null);
    setTransferResult(null);
    setTransferOpen(true);
  };

  const runTransfer = async () => {
    if (!targetExamTypeId || !targetYearId) {
      setTransferError('Choose the target exam type and year.');
      return;
    }
    setTransferBusy(true);
    setTransferError(null);
    setTransferResult(null);
    try {
      const res = await elearnApi.post<any>('staff', '/questions/transfer', {
        ids: [...selected],
        targetExamTypeId,
        targetExamYearId: targetYearId,
        mode: transferMode,
        status: transferStatus,
      });
      setTransferResult(res.data);
      await list.invalidate();
    } catch (err: any) {
      setTransferError(err?.message ?? 'Could not transfer questions.');
    } finally {
      setTransferBusy(false);
    }
  };

  const typeTone = (format: QuestionFormat | string) =>
    format === 'THEORY' || format === 'PRACTICAL'
      ? 'bg-amber-100 text-amber-800'
      : format === 'FILL_BLANK'
        ? 'bg-violet-100 text-violet-800'
        : format === 'MCQ_MULTIPLE'
          ? 'bg-sky-100 text-sky-800'
          : 'bg-brand-100 text-brand-800';

  // Keep option editor keys stable until an option is removed/added.
  const bumpEditorSession = () => setFormKey((value) => value + 1);

  return (
    <div>
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-muted" aria-label="Breadcrumb">
        <Link to={ROUTES.elearnQuestions} className="text-brand-700 hover:underline">Question Bank</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link to={`${ROUTES.elearnQuestions}/${examTypeId}`} className="text-brand-700 hover:underline">{examType?.name ?? 'Exam type'}</Link>
        <ChevronRight size={12} aria-hidden="true" />
        {examType?.usesExamSchools && year?.examSchoolName ? (
          <>
            <Link to={`${ROUTES.elearnQuestions}/${examTypeId}/schools/${year.examSchoolId}`} className="text-brand-700 hover:underline">{year.examSchoolName}</Link>
            <ChevronRight size={12} aria-hidden="true" />
          </>
        ) : null}
        <Link to={`${ROUTES.elearnQuestions}/${examTypeId}/${yearId}`} className="text-brand-700 hover:underline">{year ? String(year.label ?? year.year) : 'Exam year'}</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link to={base} className="text-brand-700 hover:underline">{subject?.name ?? subjectSlug ?? 'Subject'}</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span className="text-ink">Questions</span>
      </nav>
      <PageHeader
        title={`${subject?.name ?? 'Subject'} · ${examType?.name ?? 'Exam'} ${year?.label ?? year?.year ?? ''}`}
        description="Questions for this subject and year. Supports multiple choice, multiple answers, fill-in-the-gaps, theory and practical questions, with multiple topics and shared materials."
        action={
          <>
            <Link to={base} className={btnGhost}>Subject overview</Link>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              disabled={!subject?.id}
              title={!subject?.id ? 'Subject details are still loading.' : undefined}
              className={btnGhost}
            >
              <Bot size={14} aria-hidden="true" /> Ask AI
            </button>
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
            <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search questions, topics, shared materials or explanations…" className="sm:flex-1" />
            <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">Search</button>
          </form>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:flex xl:flex-wrap">
            <select value={formatFilter} onChange={(event) => { setFormatFilter(event.target.value); list.resetPage(); }} className={inputClsSm} aria-label="Filter by question format">
              <option value="all">All formats</option>
              {FORMAT_OPTIONS.filter((option) => isWaec || (option.value !== 'THEORY' && option.value !== 'PRACTICAL')).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <select value={difficultyFilter} onChange={(event) => { setDifficultyFilter(event.target.value); list.resetPage(); }} className={inputClsSm} aria-label="Filter by difficulty">
              <option value="all">All difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); list.resetPage(); }} className={inputClsSm} aria-label="Filter by status">
              <option value="all">All statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <select value={topicFilter} onChange={(event) => { setTopicFilter(event.target.value); list.resetPage(); }} className={inputClsSm} aria-label="Filter by topic">
              <option value="">All topics</option>
              {topics.map((topic: any) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
            </select>
            <select value={sharedFilter} onChange={(event) => { setSharedFilter(event.target.value); list.resetPage(); }} className={inputClsSm} aria-label="Filter by shared question">
              <option value="">All shared materials</option>
              <option value="none">No shared material</option>
              {sharedContents.map((shared: any) => <option key={shared.id} value={shared.id}>{shared.title}</option>)}
            </select>
          </div>
        </div>
        {hasFilters && (
          <div className="mt-2">
            <button type="button" onClick={resetFilters} className="rounded border border-line px-3 py-2 text-[11px] font-bold text-muted hover:text-ink">Reset filters</button>
          </div>
        )}
      </div>

      <ElearnBulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button type="button" disabled={bulkBusy} onClick={() => void bulk('status', { status: 'PUBLISHED' })} className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50">Publish</button>
        <button type="button" disabled={bulkBusy} onClick={() => void bulk('status', { status: 'DRAFT' })} className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50">Draft</button>
        <button type="button" disabled={bulkBusy} onClick={() => void bulk('status', { status: 'ARCHIVED' })} className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50">Archive</button>
        <select
          value=""
          disabled={bulkBusy}
          onChange={(event) => { const value = event.target.value; if (value) void bulk('difficulty', { difficulty: value }); }}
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
          onChange={(event) => { const value = event.target.value; if (!value) return; if (value === '__clear__') void bulk('topic', { topicIds: [] }); else void bulk('topic', { topicIds: [value] }); }}
          aria-label="Set topic for selected questions"
          className="min-h-7 max-w-[180px] rounded border border-line bg-white px-2 text-[10px] font-extrabold text-brand-800"
        >
          <option value="">Set topic…</option>
          <option value="__clear__">Clear topics</option>
          {topics.map((topic: any) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
        </select>
        <select
          value=""
          disabled={bulkBusy}
          onChange={(event) => { const value = event.target.value; if (!value) return; if (value === '__none__') void bulk('shared', { sharedContentId: null }); else void bulk('shared', { sharedContentId: value }); }}
          aria-label="Assign shared material to selected questions"
          className="min-h-7 max-w-[180px] rounded border border-line bg-white px-2 text-[10px] font-extrabold text-brand-800"
        >
          <option value="">Assign shared…</option>
          <option value="__none__">No shared material</option>
          {sharedContents.map((shared: any) => <option key={shared.id} value={shared.id}>{shared.title}</option>)}
        </select>
        <button type="button" disabled={bulkBusy} onClick={openTransfer} className="rounded border border-brand-300 bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-500 disabled:opacity-50">
          Copy / move to year…
        </button>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() => void bulk('delete', {}, `Delete ${selected.size} selected question${selected.size === 1 ? '' : 's'}? They will be removed from any practice sets using them.`)}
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
              <button type="button" onClick={openCreate} className="font-extrabold text-brand-700 underline">Add the first question</button>
              {' or '}
            </>
          )}
          <Link to={scanHref} className="font-extrabold text-brand-700 underline">scan question pages with AI</Link>.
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
            {list.rows.map((item: any) => {
              const format = getQuestionFormat(item);
              const topicNames = (item.topics ?? []).map((topic: any) => topic.name).filter(Boolean);
              const isObjectiveChoice = format === 'MCQ_SINGLE' || format === 'MCQ_MULTIPLE';
              const correctIndexes = format === 'MCQ_MULTIPLE' ? (item.answerConfig?.correctIndexes ?? []).map(Number) : [];
              return (
                <article key={item.id} className="rounded border border-line bg-white p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={() => toggleSelected(item.id)}
                      aria-label={`Select question: ${String(item.question ?? '').slice(0, 60)}`}
                      className="h-4 w-4 accent-brand-700"
                    />
                    <span className={`rounded px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${typeTone(format)}`}>
                      {item.questionFormatLabel || formatLabel(format)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
                      <ElearnIcon name={subjectIconKey(item.subjectSlug, item.subjectIcon)} size={13} />
                      {topicNames.length ? topicNames.join(' · ') : 'No topic'}
                    </span>
                    {item.sharedContent && (
                      <span className="inline-flex items-center rounded bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 ring-1 ring-amber-200">
                        Shared: {item.sharedContent.title}
                      </span>
                    )}
                    <span className="ml-auto flex items-center gap-2">
                      <StatusPill status={item.status} />
                      <span className="text-[10px] font-bold text-muted">{item.difficulty}</span>
                    </span>
                  </div>
                  <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      {item.sharedContent && (
                        <p className="mb-1.5 rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
                          Uses shared material: <span className="font-extrabold">{item.sharedContent.title}</span>
                        </p>
                      )}
                      <RichText content={item.question} className="text-sm font-bold leading-relaxed text-ink" />
                      {isObjectiveChoice && Array.isArray(item.options) && item.options.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.options.map((option: string, index: number) => {
                            const isAnswer = format === 'MCQ_MULTIPLE' ? correctIndexes.includes(index) : index === (item.answer ?? item.answerIndex);
                            return (
                              <div
                                key={index}
                                className={`inline-flex max-w-full items-start gap-1 rounded border px-2 py-1 text-[11px] ${
                                  isAnswer ? 'border-brand-300 bg-brand-50 font-bold text-brand-900' : 'border-line bg-cream text-muted'
                                }`}
                              >
                                <span className="font-extrabold">{String.fromCharCode(65 + index)}.</span>
                                <RichText content={option} className="text-[11px] leading-snug" />
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {format === 'FILL_BLANK' && (
                        <div className="mt-2 space-y-1 rounded border border-line bg-cream/50 px-3 py-2 text-[11px] text-muted">
                          {(item.answerConfig?.blanks ?? []).map((blank: any) => (
                            <p key={blank.id}>
                              <span className="font-extrabold text-ink">Blank {blank.id}: </span>
                              {(blank.accepted ?? []).join(' / ')}
                            </p>
                          ))}
                        </div>
                      )}
                      {!isObjectiveChoice && format !== 'FILL_BLANK' && item.modelAnswer && (
                        <div className="mt-2 line-clamp-2 rounded border border-line bg-cream/60 px-3 py-2 text-[11px] text-muted">
                          <span className="font-extrabold text-ink">Model answer: </span>
                          <RichText content={item.modelAnswer} className="inline text-[11px]" />
                        </div>
                      )}
                      {item.explanation && (
                        <div className="mt-1.5 line-clamp-2 text-[11px] text-muted">
                          <span className="font-bold text-ink">Explanation: </span>
                          <RichText content={item.explanation} className="text-[11px]" />
                        </div>
                      )}
                    </div>
                    {item.diagramUrl && (
                      <img src={item.diagramUrl} alt="Question diagram" className="h-20 w-28 shrink-0 rounded border border-line bg-white object-contain p-1" />
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-line pt-3">
                    <button type="button" onClick={() => openEdit(item)} className={btnGhost}><Pencil size={12} aria-hidden="true" /> Edit</button>
                    <button type="button" onClick={() => remove(item)} disabled={busyId === item.id} className={btnDanger}><Trash2 size={12} aria-hidden="true" /> Delete</button>
                  </div>
                </article>
              );
            })}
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Question format">
              <select
                value={form.questionFormat}
                onChange={(event) => setForm((prev) => ({ ...prev, questionFormat: event.target.value as QuestionFormat }))}
                className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500"
              >
                {FORMAT_OPTIONS.filter((option) => isWaec || (option.value !== 'THEORY' && option.value !== 'PRACTICAL')).map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Difficulty">
              <select value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value as QForm['difficulty'] })} className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500">
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as QForm['status'] })} className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500">
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </Field>
            <Field label="Order">
              <input type="number" value={form.order} onChange={(event) => setForm({ ...form, order: Number(event.target.value) })} className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500" />
            </Field>
          </div>
          {!isWaec && (
            <p className="rounded border border-brand-200 bg-brand-50 px-3 py-2 text-[11px] font-semibold text-brand-800">
              {examType?.name ?? 'This exam type'} supports multiple choice, multiple-answer and fill-in-the-gap objective questions. Theory and Practical are only available for WAEC.
            </p>
          )}

          <div className="rounded border border-line bg-cream/30 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-ink">Topics (multiple allowed)</p>
                <p className="mt-0.5 text-[11px] text-muted">Assign one or more topics. Students can filter by any linked topic.</p>
              </div>
              <span className="rounded bg-white px-2 py-0.5 text-[10px] font-extrabold text-brand-800 ring-1 ring-line">{form.topicIds.length} selected</span>
            </div>
            <div className="mt-2.5 grid max-h-40 gap-1.5 overflow-y-auto rounded border border-line bg-white p-2 sm:grid-cols-2 lg:grid-cols-3">
              {topics.length === 0 ? (
                <p className="col-span-full px-1 py-2 text-[11px] text-muted">No topics yet for this subject — create one below.</p>
              ) : (
                topics.map((topic: any) => {
                  const checked = form.topicIds.includes(topic.id);
                  return (
                    <label key={topic.id} className={`flex cursor-pointer items-center gap-2 rounded border px-2.5 py-1.5 text-[11px] font-semibold ${checked ? 'border-brand-300 bg-brand-50 text-brand-900' : 'border-line bg-white text-ink hover:border-brand-200'}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleTopic(topic.id)} className="h-3.5 w-3.5 accent-brand-700" />
                      <span className="truncate">{topic.name}</span>
                    </label>
                  );
                })
              )}
            </div>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                value={newTopicName}
                onChange={(event) => setNewTopicName(event.target.value)}
                placeholder="Create a new topic and attach it…"
                maxLength={120}
                className="min-h-10 flex-1 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
              />
              <button type="button" onClick={() => void createTopicInline()} disabled={creatingTopic || !newTopicName.trim()} className={btnGhost}>
                <Plus size={13} aria-hidden="true" /> {creatingTopic ? 'Adding…' : 'Create & attach topic'}
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
            <div>
              <p className="text-xs font-bold text-ink">Shared question / material (optional)</p>
              <select
                value={form.sharedContentId}
                onChange={(event) => setForm({ ...form, sharedContentId: event.target.value })}
                className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500"
              >
                <option value="">No shared material</option>
                {sharedContents.map((shared: any) => (
                  <option key={shared.id} value={shared.id}>{shared.title} ({shared.questionCount ?? 0} linked)</option>
                ))}
              </select>
              <p className="mt-1 text-[10px] text-muted">
                Shared passages, diagrams or data appear automatically before the question. <Link to={`${base}/shared`} className="font-bold text-brand-700 underline">Manage shared questions</Link>.
              </p>
            </div>
            <div className="flex items-end">
              {form.sharedContentId && (
                <button type="button" onClick={() => { setForm({ ...form, sharedContentId: '' }); void reloadShared(); }} className={btnGhost}>
                  Remove shared material
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-ink">Question</p>
              <span className="text-[10px] text-muted">
                {form.questionFormat === 'FILL_BLANK'
                  ? 'Use “Insert blank” for every gap; each gap becomes [[blank:1]], [[blank:2]]…'
                  : 'Use the Formula button for KaTeX math ($...$ inline, $$...$$ block).'}
              </span>
            </div>
            <div className="mt-1.5">
              <Suspense fallback={<EditorFallback />}>
                <RichEditor
                  key={`${formKey}-question`}
                  initialValue={form.question}
                  onChange={(markdown) => setForm((prev) => ({ ...prev, question: markdown }))}
                  placeholder="Write the question text here…"
                  showBlank={form.questionFormat === 'FILL_BLANK'}
                />
              </Suspense>
            </div>
          </div>

          {(form.questionFormat === 'MCQ_SINGLE' || form.questionFormat === 'MCQ_MULTIPLE') && (
            <div>
              <p className="text-xs font-bold text-ink">
                Options <span className="font-semibold text-muted">— click the letter to {form.questionFormat === 'MCQ_MULTIPLE' ? 'mark all correct answers' : 'mark the correct answer'}</span>
              </p>
              <div className="mt-2 space-y-2.5">
                {form.options.map((option, index) => {
                  const marked =
                    form.questionFormat === 'MCQ_MULTIPLE' ? form.correctIndexes.includes(index) : form.answerIndex === index;
                  return (
                    <div key={`${formKey}-option-${index}`} className="rounded border border-line bg-white p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (form.questionFormat === 'MCQ_MULTIPLE') {
                              setForm((prev) => ({
                                ...prev,
                                correctIndexes: prev.correctIndexes.includes(index)
                                  ? prev.correctIndexes.filter((value) => value !== index)
                                  : [...prev.correctIndexes, index].sort((a, b) => a - b),
                              }));
                            } else {
                              setForm((prev) => ({ ...prev, answerIndex: index }));
                            }
                          }}
                          aria-label={`Mark option ${String.fromCharCode(65 + index)} as ${form.questionFormat === 'MCQ_MULTIPLE' ? 'correct' : 'the correct answer'}`}
                          aria-pressed={marked}
                          className={`inline-flex min-h-8 items-center gap-1.5 rounded border px-2.5 text-[11px] font-extrabold transition ${
                            marked ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-muted hover:border-brand-400'
                          }`}
                        >
                          <span className="flex h-5 w-5 items-center justify-center rounded bg-black/10 text-[10px]">{String.fromCharCode(65 + index)}</span>
                          {marked && <Check size={13} aria-hidden="true" />}
                          {marked ? (form.questionFormat === 'MCQ_MULTIPLE' ? 'Correct option' : 'Correct answer') : 'Mark correct'}
                        </button>
                        {form.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => { removeOption(index); bumpEditorSession(); }}
                            aria-label={`Remove option ${String.fromCharCode(65 + index)}`}
                            className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2 text-[10px] font-extrabold text-rose-700 hover:border-rose-300"
                          >
                            <X size={12} aria-hidden="true" /> Remove
                          </button>
                        )}
                      </div>
                      <div className="mt-2">
                        <Suspense fallback={<EditorFallback />}>
                          <RichEditor
                            key={`${formKey}-option-editor-${index}`}
                            initialValue={option}
                            onChange={(markdown) => setOption(index, markdown)}
                            placeholder={`Option ${String.fromCharCode(65 + index)}`}
                            compact
                          />
                        </Suspense>
                      </div>
                    </div>
                  );
                })}
                {form.options.length < 6 && (
                  <button
                    type="button"
                    onClick={() => { setForm((prev) => ({ ...prev, options: [...prev.options, ''] })); bumpEditorSession(); }}
                    className="inline-flex min-h-9 items-center gap-1 rounded border border-dashed border-brand-300 px-3 text-[11px] font-extrabold text-brand-800 hover:bg-brand-50"
                  >
                    <Plus size={12} aria-hidden="true" /> Add option
                  </button>
                )}
              </div>
            </div>
          )}

          {form.questionFormat === 'FILL_BLANK' && (
            <div className="rounded border border-line bg-cream/30 p-3.5">
              <p className="text-xs font-extrabold text-ink">Blank answers</p>
              <p className="mt-0.5 text-[11px] text-muted">
                Insert blanks in the question text using “Insert blank”. Add accepted answers (one per line or separated by |). Matching is case-insensitive unless unchecked.
              </p>
              {blankIds.length === 0 ? (
                <p className="mt-2.5 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                  No blank tokens found yet. Click “Insert blank” in the question editor to add [[blank:1]], [[blank:2]]…
                </p>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {blankIds.map((id) => {
                    const entry = form.blanks[id] ?? { accepted: '', ignoreCase: true, numeric: false, tolerance: 0 };
                    return (
                      <div key={id} className="rounded border border-line bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded bg-brand-900 px-2 py-0.5 text-[10px] font-extrabold text-white">Blank {id}</span>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-ink">
                            <label className="inline-flex items-center gap-1.5">
                              <input type="checkbox" checked={entry.ignoreCase} onChange={(event) => updateBlank(id, { ignoreCase: event.target.checked })} className="h-3.5 w-3.5 accent-brand-700" />
                              Ignore case
                            </label>
                            <label className="inline-flex items-center gap-1.5">
                              <input type="checkbox" checked={entry.numeric} onChange={(event) => updateBlank(id, { numeric: event.target.checked })} className="h-3.5 w-3.5 accent-brand-700" />
                              Numeric
                            </label>
                            {entry.numeric && (
                              <label className="inline-flex items-center gap-1">
                                ± tolerance
                                <input type="number" min={0} step="any" value={entry.tolerance} onChange={(event) => updateBlank(id, { tolerance: Number(event.target.value) || 0 })} className="min-h-7 w-20 rounded border border-line px-2 text-[11px]" />
                              </label>
                            )}
                          </div>
                        </div>
                        <textarea
                          value={entry.accepted}
                          onChange={(event) => updateBlank(id, { accepted: event.target.value })}
                          rows={2}
                          placeholder="One accepted answer per line, e.g. 12&#10;12.0"
                          className="mt-2 w-full rounded border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-500"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(form.questionFormat === 'THEORY' || form.questionFormat === 'PRACTICAL') && (
            <div>
              <p className="text-xs font-bold text-ink">Model answer / marking guide</p>
              <div className="mt-1.5">
                <Suspense fallback={<EditorFallback />}>
                  <RichEditor
                    key={`${formKey}-model`}
                    initialValue={form.modelAnswer}
                    onChange={(markdown) => setForm((prev) => ({ ...prev, modelAnswer: markdown }))}
                    placeholder="Expected answer or marking points shown to students when they reveal the answer…"
                  />
                </Suspense>
              </div>
            </div>
          )}

          <div className="rounded border border-line bg-cream/50 p-3">
            <p className="text-[11px] font-extrabold text-ink">Diagram image <span className="font-semibold text-muted">(optional)</span></p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded border border-line bg-white px-3.5 text-xs font-extrabold text-brand-800 hover:border-brand-500">
                <ImagePlus size={14} aria-hidden="true" /> {uploading ? 'Processing…' : 'Upload image'}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(event) => { void onDiagramFile(event.target.files?.[0]); event.target.value = ''; }} />
              </label>
              {form.diagramUrl && (
                <button type="button" onClick={() => setForm({ ...form, diagramUrl: '' })} className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-3 text-xs font-bold text-rose-600 hover:border-rose-300">
                  <X size={13} aria-hidden="true" /> Remove image
                </button>
              )}
            </div>
            <input
              value={form.diagramUrl.startsWith('data:') ? '' : form.diagramUrl}
              onChange={(event) => setForm({ ...form, diagramUrl: event.target.value })}
              placeholder="Or paste an image URL (https://…)"
              className="mt-2 min-h-10 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
            />
            {form.diagramUrl && (
              <img src={form.diagramUrl} alt="Diagram preview" className="mt-3 max-h-52 w-auto max-w-full rounded border border-line bg-white object-contain p-1" />
            )}
            <p className="mt-2 text-[10px] text-muted">Uploaded images are resized to max 1280px and saved with the question.</p>
          </div>

          <div>
            <p className="text-xs font-bold text-ink">Explanation</p>
            <div className="mt-1.5">
              <Suspense fallback={<EditorFallback />}>
                <RichEditor
                  key={`${formKey}-explanation`}
                  initialValue={form.explanation}
                  onChange={(markdown) => setForm((prev) => ({ ...prev, explanation: markdown }))}
                  placeholder="Explain why the answer is correct — supports rich formatting and formulas."
                />
              </Suspense>
            </div>
          </div>
        </form>
      </SlideOver>

      {transferOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Copy or move questions">
          <div className="w-full max-w-lg rounded border border-line bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">Question transfer</p>
                <h3 className="font-display text-base font-extrabold text-ink">Copy / move {selected.size} selected question{selected.size === 1 ? '' : 's'}</h3>
              </div>
              <button type="button" onClick={() => setTransferOpen(false)} className={btnGhost}><X size={14} aria-hidden="true" /> Close</button>
            </div>
            <div className="space-y-4 p-5">
              {transferResult ? (
                <div className="space-y-3">
                  <div className="rounded border border-brand-200 bg-brand-50 px-3.5 py-3 text-xs font-semibold text-brand-900">
                    <p className="font-extrabold">
                      {transferResult.mode === 'move' ? 'Moved' : 'Copied'}: {transferResult.createdCount ?? 0} copied · {transferResult.movedCount ?? 0} moved
                    </p>
                    <p className="mt-1">Target: {transferResult.targetExamType?.name} {transferResult.targetYear?.label ?? transferResult.targetYear?.year}</p>
                    {transferResult.skippedCount > 0 && (
                      <p className="mt-1 text-amber-800">
                        Skipped {transferResult.skippedCount}: {transferResult.skipped?.[0]?.reason ?? 'duplicate'}
                      </p>
                    )}
                    {transferResult.failedCount > 0 && (
                      <p className="mt-1 text-rose-700">
                        Failed {transferResult.failedCount}: {transferResult.failed?.[0]?.message ?? 'not allowed'}
                      </p>
                    )}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => { setTransferOpen(false); setSelected(new Set()); }} className={btnPrimary}>Done</button>
                  </div>
                </div>
              ) : (
                <>
                  <ErrorBanner message={transferError} />
                  <p className="text-xs leading-relaxed text-muted">
                    Questions are transferred within the same subject ({subject?.name ?? subjectSlug}). Topics, shared-material links, formulas, answer keys and diagrams are preserved. Duplicate questions already in the target year are skipped.
                  </p>
                  <Field label="Mode">
                    <select value={transferMode} onChange={(event) => setTransferMode(event.target.value as 'copy' | 'move')} className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500">
                      <option value="copy">Copy — keep the original questions in this year</option>
                      <option value="move">Move — remove them from this year and place them in the target year</option>
                    </select>
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Target exam type">
                      <select value={targetExamTypeId} onChange={(event) => { setTargetExamTypeId(event.target.value); setTargetYearId(''); }} className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500">
                        <option value="">Choose exam type</option>
                        {examTypes.map((type: any) => <option key={type.id} value={type.id}>{type.name}</option>)}
                      </select>
                    </Field>
                    <Field label="Target year">
                      <select value={targetYearId} onChange={(event) => setTargetYearId(event.target.value)} className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500">
                        <option value="">Choose year</option>
                        {targetYears.filter((item: any) => item.id !== yearId || targetExamTypeId !== examTypeId).map((item: any) => (
                          <option key={item.id} value={item.id}>{item.label ?? item.year}{item.examSchoolName ? ` · ${item.examSchoolName}` : ''}</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Status in target year">
                    <select value={transferStatus} onChange={(event) => setTransferStatus(event.target.value)} className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-brand-500">
                      <option value="keep">Keep each question’s current status</option>
                      <option value="DRAFT">Add as Draft</option>
                      <option value="PUBLISHED">Add as Published</option>
                    </select>
                  </Field>
                  <div className="flex justify-end gap-2 border-t border-line pt-3">
                    <button type="button" onClick={() => setTransferOpen(false)} className={btnGhost}>Cancel</button>
                    <button type="button" onClick={() => void runTransfer()} disabled={transferBusy || !targetYearId} className={btnPrimary}>
                      {transferBusy ? 'Transferring…' : transferMode === 'move' ? `Move ${selected.size} question(s)` : `Copy ${selected.size} question(s)`}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <QuestionAiDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        scope={{
          examTypeId: examTypeId ?? '',
          examTypeName: examType?.name ?? '',
          examYearId: yearId ?? '',
          examYearLabel: String(year?.label ?? year?.year ?? ''),
          examSchoolName: year?.examSchoolName || undefined,
          subjectId: subject?.id ?? '',
          subjectSlug: subjectSlug ?? '',
          subjectName: subject?.name ?? '',
          isWaec,
        }}
        filters={{
          q: query,
          questionFormat: formatFilter === 'all' ? '' : formatFilter,
          difficulty: difficultyFilter === 'all' ? '' : difficultyFilter.toUpperCase(),
          status: statusFilter === 'all' ? '' : statusFilter,
          topicId: topicFilter,
          sharedContentId: sharedFilter,
        }}
        filterLabels={[
          query ? `Search: “${query}”` : '',
          formatFilter !== 'all' ? `Format: ${FORMAT_OPTIONS.find((option) => option.value === formatFilter)?.label ?? formatFilter}` : '',
          difficultyFilter !== 'all' ? `Difficulty: ${difficultyFilter}` : '',
          statusFilter !== 'all' ? `Status: ${statusFilter}` : '',
          topicFilter ? `Topic: ${topics.find((topic: any) => topic.id === topicFilter)?.name ?? topicFilter}` : '',
          sharedFilter
            ? `Shared: ${
                sharedFilter === 'none'
                  ? 'No shared material'
                  : sharedContents.find((shared: any) => shared.id === sharedFilter)?.title ?? sharedFilter
              }`
            : '',
        ].filter(Boolean)}
        selectedIds={[...selected]}
        topicOptions={topics.map((topic: any) => ({ id: String(topic.id), name: String(topic.name) }))}
        sharedOptions={sharedContents.map((shared: any) => ({ id: String(shared.id), title: String(shared.title) }))}
        onApplied={async () => {
          setNotice('AI proposal applied. The question list has been refreshed.');
          await list.invalidate();
        }}
      />
    </div>
  );
};
