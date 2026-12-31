import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ROUTES } from '@/routes/paths';
import { compressImageFile } from '@/elearning/imageUtils';
import { renderPdfToImages } from '@/elearning/pdfToImages';
import {
  btnGhost,
  btnPrimary,
  ErrorBanner,
  inputCls,
  LoadingBlock,
  PageHeader,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';

const MAX_PAGES = 12;
const MAX_TOTAL_CHARS = 17_000_000;
const inputSm =
  'min-h-10 w-full rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500';

const makeId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `page-${Date.now()}-${Math.random().toString(36).slice(2)}`;

interface ScanPageItem {
  id: string;
  name: string;
  dataUrl: string;
}

interface ScanJob {
  id: string;
  status: 'QUEUED' | 'PROCESSING' | 'REVIEW_READY' | 'IMPORTED' | 'FAILED' | string;
  stage: string;
  progress: number;
  message: string;
  error?: string | null;
  result?: {
    questions?: any[];
    scope?: any;
    warnings?: string[];
  } | null;
}

interface ScanDraft {
  id: string;
  pageIndex: number;
  sourceQuestionNumber: number;
  questionType: 'Objective' | 'Theory' | 'Practical';
  question: string;
  options: string[];
  answerIndex: number | null;
  modelAnswer: string;
  explanation: string;
  topic: string;
  topicSuggestion: string;
  topicId: string | null;
  newTopicMode: boolean;
  confirmNewTopic: boolean;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  diagramUrl: string | null;
  diagramDescription: string;
  confidence?: number;
  needsReview: boolean;
  reviewNotes: string[];
  selected: boolean;
  expanded: boolean;
}

const buildDrafts = (questions: any[], topics: any[]): ScanDraft[] =>
  questions.map((q, index) => {
    const suggestion = String(q.topic ?? '').trim();
    const existing = suggestion
      ? topics.find((topic: any) => String(topic.name).toLowerCase() === suggestion.toLowerCase())
      : undefined;
    const questionTypeRaw = String(q.questionType ?? 'Objective');
    const questionType: ScanDraft['questionType'] =
      questionTypeRaw === 'Theory' ? 'Theory' : questionTypeRaw === 'Practical' ? 'Practical' : 'Objective';
    const options = Array.isArray(q.options) ? q.options.map(String) : [];
    const rawAnswer = q.answerIndex;
    const answerIndex =
      questionType === 'Objective' && Number.isInteger(Number(rawAnswer))
        ? Math.max(0, Math.min(Math.max(0, options.length - 1), Number(rawAnswer)))
        : null;
    const needsReview = Boolean(q.needsReview);
    return {
      id: String(q.id ?? makeId()),
      pageIndex: Number(q.pageIndex) || 0,
      sourceQuestionNumber: Number(q.sourceQuestionNumber) || index + 1,
      questionType,
      question: String(q.question ?? ''),
      options: options.length ? options : ['', '', '', ''],
      answerIndex,
      modelAnswer: String(q.modelAnswer ?? ''),
      explanation: String(q.explanation ?? ''),
      topic: existing ? String(existing.name) : suggestion,
      topicSuggestion: suggestion,
      topicId: existing ? String(existing.id) : null,
      newTopicMode: !existing && Boolean(suggestion),
      confirmNewTopic: false,
      difficulty: q.difficulty === 'Easy' ? 'Easy' : q.difficulty === 'Hard' ? 'Hard' : 'Medium',
      status: 'DRAFT',
      diagramUrl: q.diagramUrl ?? null,
      diagramDescription: String(q.diagramDescription ?? ''),
      confidence: Number.isFinite(Number(q.confidence)) ? Number(q.confidence) : undefined,
      needsReview,
      reviewNotes: Array.isArray(q.reviewNotes) ? q.reviewNotes.map(String) : [],
      selected: !needsReview,
      expanded: needsReview || index === 0,
    };
  });

const confidenceTone = (value?: number) => {
  if (value === undefined || !Number.isFinite(value)) return 'text-muted';
  if (value >= 0.85) return 'text-emerald-700';
  if (value >= 0.65) return 'text-amber-700';
  return 'text-rose-700';
};

export const ElearnQuestionScanPage = () => {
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
  const topicsRef = useRef<any[]>(topics);
  topicsRef.current = topics;

  const isWaec = examType?.slug === 'waec';
  const bankHref = `${ROUTES.elearnQuestions}/${examTypeId}/${yearId}/${subjectSlug}`;

  // Upload state
  const [pages, setPages] = useState<ScanPageItem[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [prepMessage, setPrepMessage] = useState('');
  const [prepError, setPrepError] = useState<string | null>(null);
  const [prepWarnings, setPrepWarnings] = useState<string[]>([]);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  // Job state
  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<ScanJob | null>(null);
  const [pollNonce, setPollNonce] = useState(0);
  const [pollError, setPollError] = useState<string | null>(null);
  const initializedRef = useRef(false);

  // Review state
  const [drafts, setDrafts] = useState<ScanDraft[]>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [importedCount, setImportedCount] = useState(0);

  const totalPageChars = useMemo(() => pages.reduce((sum, page) => sum + page.dataUrl.length, 0), [pages]);
  const selectedCount = drafts.filter((draft) => draft.selected).length;
  const reviewCount = drafts.filter((draft) => draft.needsReview).length;

  // Poll the scan job until review is ready / failed.
  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    let timer = 0;
    const tick = async () => {
      try {
        const res = await elearnApi.get<ScanJob>('staff', `/question-scans/${jobId}`);
        if (cancelled) return;
        const data = res.data;
        setJob(data);
        setPollError(null);
        if (data.status === 'REVIEW_READY') {
          window.clearInterval(timer);
          if (!initializedRef.current) {
            initializedRef.current = true;
            setDrafts(buildDrafts(data.result?.questions ?? [], topicsRef.current));
            setImportError(null);
          }
        } else if (data.status === 'FAILED' || data.status === 'IMPORTED') {
          window.clearInterval(timer);
        }
      } catch (err: any) {
        if (!cancelled) setPollError(err?.message ?? 'Could not read the scan progress.');
      }
    };
    void tick();
    timer = window.setInterval(() => void tick(), 1800);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [jobId, pollNonce]);

  const resetScan = (clearPages: boolean) => {
    initializedRef.current = false;
    setJobId(null);
    setJob(null);
    setDrafts([]);
    setImportError(null);
    setPollError(null);
    setStartError(null);
    setNotice(null);
    setImportedCount(0);
    if (clearPages) {
      setPages([]);
      setPrepWarnings([]);
      setPrepError(null);
    }
  };

  const onFiles = async (fileList: FileList | null) => {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;
    setPrepError(null);
    setStartError(null);
    setPrepWarnings([]);
    setPreparing(true);
    try {
      const next = [...pages];
      const warnings: string[] = [];
      for (const file of files) {
        if (next.length >= MAX_PAGES) {
          warnings.push(`Only ${MAX_PAGES} pages are allowed per scan — extra pages were skipped.`);
          break;
        }
        const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
        if (isPdf) {
          setPrepMessage(`Rendering ${file.name}…`);
          const remaining = MAX_PAGES - next.length;
          const result = await renderPdfToImages(file, { maxPages: remaining });
          if (result.pages.length === 0) {
            warnings.push(`${file.name} did not contain any pages.`);
            continue;
          }
          if (result.truncated) {
            warnings.push(
              `${file.name} has ${result.totalPages} pages; only the first ${result.pages.length} were added (max ${MAX_PAGES} pages per scan).`,
            );
          }
          const baseName = file.name.replace(/\.pdf$/i, '');
          result.pages.forEach((page, index) => {
            next.push({ id: makeId(), name: `${baseName} · page ${index + 1}`, dataUrl: page.dataUrl });
          });
        } else if (file.type.startsWith('image/')) {
          setPrepMessage(`Optimising ${file.name}…`);
          const { dataUrl } = await compressImageFile(file, { maxDim: 1700, quality: 0.82 });
          next.push({ id: makeId(), name: file.name, dataUrl });
        } else {
          warnings.push(`${file.name} is not an image or PDF and was skipped.`);
        }
      }
      let total = next.reduce((sum, page) => sum + page.dataUrl.length, 0);
      while (total > MAX_TOTAL_CHARS && next.length > 0) {
        const removed = next.pop();
        total -= removed?.dataUrl.length ?? 0;
        warnings.push('Some pages were skipped to keep the scan under the upload size limit.');
      }
      setPages(next);
      setPrepWarnings(Array.from(new Set(warnings)));
    } catch (err: any) {
      setPrepError(err?.message ?? 'Could not read those files. Try JPG/PNG images or a smaller PDF.');
    } finally {
      setPreparing(false);
      setPrepMessage('');
    }
  };

  const startScan = async () => {
    if (pages.length === 0) return;
    setStartError(null);
    setPollError(null);
    setStarting(true);
    try {
      initializedRef.current = false;
      const res = await elearnApi.post<any>('staff', '/question-scans', {
        examTypeId,
        examYearId: yearId,
        subjectSlug,
        pages: pages.map((page) => ({ name: page.name, dataUrl: page.dataUrl })),
      });
      setDrafts([]);
      setImportedCount(0);
      setJob({
        id: res.data.id,
        status: res.data.status ?? 'QUEUED',
        stage: res.data.stage ?? 'Queued',
        progress: Number(res.data.progress) || 0,
        message: res.data.message ?? 'Waiting to start',
      });
      setJobId(res.data.id);
      setPollNonce((value) => value + 1);
    } catch (err: any) {
      setStartError(err?.message ?? 'Could not start the scan.');
    } finally {
      setStarting(false);
    }
  };

  const retryScan = async () => {
    if (!jobId) return;
    setStartError(null);
    setPollError(null);
    try {
      const res = await elearnApi.post<any>('staff', `/question-scans/${jobId}/retry`, {});
      setJob((prev) => ({
        ...(prev ?? { id: jobId, stage: 'Queued', progress: 0, message: '' }),
        status: res.data.status ?? 'QUEUED',
        stage: res.data.stage ?? 'Queued',
        progress: Number(res.data.progress) || 0,
        message: 'Retrying scan',
        error: null,
      }));
      initializedRef.current = false;
      setDrafts([]);
      setPollNonce((value) => value + 1);
    } catch (err: any) {
      setStartError(err?.message ?? 'Could not retry the scan.');
    }
  };

  const updateDraft = (id: string, patch: Partial<ScanDraft>) =>
    setDrafts((prev) => prev.map((draft) => (draft.id === id ? { ...draft, ...patch } : draft)));

  const removeDraft = (id: string) => setDrafts((prev) => prev.filter((draft) => draft.id !== id));

  const onDraftDiagram = async (id: string, file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    try {
      const { dataUrl } = await compressImageFile(file, { maxDim: 1280, quality: 0.82 });
      updateDraft(id, { diagramUrl: dataUrl });
    } catch (err: any) {
      setImportError(err?.message ?? 'Could not process that image.');
    }
  };

  const validateDraft = (draft: ScanDraft): string | null => {
    if (!draft.question.trim() || draft.question.trim().length < 2) return 'Question text is required.';
    if (draft.questionType === 'Objective') {
      const options = draft.options.map((option) => option.trim());
      if (options.length < 2 || options.some((option) => !option)) {
        return 'Objective questions need at least two filled options.';
      }
      if (draft.answerIndex === null || draft.answerIndex < 0 || draft.answerIndex >= options.length) {
        return 'Mark the correct answer option.';
      }
    } else if (!isWaec) {
      return 'Only WAEC allows Theory or Practical questions.';
    }
    if (draft.newTopicMode) {
      if (!draft.topic.trim()) return 'Name the new topic or select “No topic”.';
      if (!draft.confirmNewTopic) {
        return `Confirm creating the new topic “${draft.topic.trim()}” before adding this question.`;
      }
    }
    return null;
  };

  const importSelected = async () => {
    if (!jobId) return;
    setImportError(null);
    setNotice(null);
    const selectedDrafts = drafts.filter((draft) => draft.selected);
    if (selectedDrafts.length === 0) {
      setImportError('Select at least one question to add to the Question Bank.');
      return;
    }
    const problems: Array<{ id: string; label: string; message: string }> = [];
    selectedDrafts.forEach((draft) => {
      const problem = validateDraft(draft);
      if (problem) {
        const index = drafts.findIndex((item) => item.id === draft.id);
        problems.push({ id: draft.id, label: `Q${index + 1}`, message: problem });
      }
    });
    if (problems.length > 0) {
      const problemIds = new Set(problems.map((problem) => problem.id));
      setDrafts((prev) => prev.map((draft) => (problemIds.has(draft.id) ? { ...draft, expanded: true } : draft)));
      setImportError(
        `${problems.length} selected question${problems.length === 1 ? '' : 's'} need attention: ${problems
          .slice(0, 2)
          .map((problem) => `${problem.label} — ${problem.message}`)
          .join(' ')}${problems.length > 2 ? ' …' : ''}`,
      );
      return;
    }

    setImporting(true);
    try {
      const payload = selectedDrafts.map((draft) => ({
        questionType: draft.questionType,
        question: draft.question.trim(),
        options: draft.questionType === 'Objective' ? draft.options.map((option) => option.trim()) : [],
        answerIndex: draft.questionType === 'Objective' ? draft.answerIndex : null,
        modelAnswer: draft.questionType === 'Objective' ? '' : draft.modelAnswer.trim(),
        explanation: draft.explanation.trim(),
        topicId: draft.newTopicMode ? undefined : draft.topicId || null,
        topic: draft.newTopicMode ? draft.topic.trim() : undefined,
        difficulty: draft.difficulty,
        status: draft.status,
        diagramUrl: draft.diagramUrl || null,
      }));
      const res = await elearnApi.post<any>('staff', `/question-scans/${jobId}/import`, { questions: payload });
      const created: string[] = res.data?.created ?? [];
      const failed: Array<{ index: number; message: string }> = res.data?.failed ?? [];
      await reloadTopics();
      if (failed.length === 0) {
        setImportedCount(created.length || selectedDrafts.length);
        setJob((prev) =>
          prev
            ? {
                ...prev,
                status: 'IMPORTED',
                stage: 'Imported',
                progress: 100,
                message: `${created.length || selectedDrafts.length} question${created.length === 1 ? '' : 's'} added to the Question Bank as drafts.`,
              }
            : prev,
        );
        setDrafts([]);
        setImportError(null);
      } else {
        const failedIndexes = new Set(failed.map((item) => item.index));
        const keepIds = new Set(selectedDrafts.filter((_, index) => failedIndexes.has(index)).map((draft) => draft.id));
        setDrafts((prev) =>
          prev
            .filter((draft) => !draft.selected || keepIds.has(draft.id))
            .map((draft) => (keepIds.has(draft.id) ? { ...draft, expanded: true } : draft)),
        );
        setNotice(`${created.length} question${created.length === 1 ? '' : 's'} added. ${failed.length} could not be added — fix the highlighted items and add them again.`);
        setImportError(`Could not add: ${failed.slice(0, 2).map((item) => failedMessage(item, selectedDrafts)).join(' ')}`);
      }
    } catch (err: any) {
      setImportError(err?.message ?? 'Could not add the selected questions.');
    } finally {
      setImporting(false);
    }
  };

  const failedMessage = (item: { index: number; message: string }, selectedDrafts: ScanDraft[]) => {
    const draft = selectedDrafts[item.index];
    const draftIndex = draft ? drafts.findIndex((entry) => entry.id === draft.id) : -1;
    return `${draftIndex >= 0 ? `Q${draftIndex + 1}: ` : ''}${item.message}`;
  };

  const scopeCard = (
    <dl className="space-y-2.5 text-xs">
      <div className="flex items-start justify-between gap-3">
        <dt className="font-bold text-muted">Exam type</dt>
        <dd className="text-right font-extrabold text-ink">{examType?.name ?? examTypeId ?? '—'}</dd>
      </div>
      <div className="flex items-start justify-between gap-3">
        <dt className="font-bold text-muted">Exam year</dt>
        <dd className="text-right font-extrabold text-ink">{year?.year ?? yearId ?? '—'}</dd>
      </div>
      <div className="flex items-start justify-between gap-3">
        <dt className="font-bold text-muted">Subject</dt>
        <dd className="text-right font-extrabold text-ink">{subject?.name ?? subjectSlug ?? '—'}</dd>
      </div>
      <div className="flex items-start justify-between gap-3">
        <dt className="font-bold text-muted">Allowed question types</dt>
        <dd className="text-right font-semibold text-ink">{isWaec ? 'Objective, Theory, Practical' : 'Objective'}</dd>
      </div>
      <div className="flex items-start justify-between gap-3">
        <dt className="font-bold text-muted">Subject topics</dt>
        <dd className="text-right font-semibold text-ink">{topics.length} existing topic{topics.length === 1 ? '' : 's'}</dd>
      </div>
    </dl>
  );

  // ── Import success screen ──────────────────────────────────────────────────
  if (jobId && job?.status === 'IMPORTED') {
    return (
      <div>
        <PageHeader
          eyebrow="Question Bank · AI Scanner"
          title="Questions added"
          description={`${subject?.name ?? 'Subject'} · ${examType?.name ?? 'Exam'} ${year?.year ?? ''}`}
        />
        <section className="mx-auto max-w-2xl rounded border border-line bg-white p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <CheckCircle2 size={28} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-extrabold text-ink">
            {importedCount || job.message.match(/^\d+/)?.[0] || 'Selected'} question{importedCount === 1 ? '' : 's'} added
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {job.message || 'The reviewed questions are now in the Question Bank. They were added with the status you chose — the scanner defaults every question to Draft and never auto-publishes.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to={bankHref} className={btnPrimary}>
              Back to Question Bank
            </Link>
            <button type="button" onClick={() => resetScan(true)} className={btnGhost}>
              <Sparkles size={14} aria-hidden="true" /> Scan more pages
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ── Failed screen ──────────────────────────────────────────────────────────
  if (jobId && job?.status === 'FAILED') {
    return (
      <div>
        <PageHeader
          eyebrow="Question Bank · AI Scanner"
          title="Scan failed"
          description={`${subject?.name ?? 'Subject'} · ${examType?.name ?? 'Exam'} ${year?.year ?? ''}`}
        />
        <section className="mx-auto max-w-2xl rounded border border-rose-200 bg-white p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
            <AlertTriangle size={24} aria-hidden="true" />
          </span>
          <h2 className="mt-3 font-display text-lg font-extrabold text-ink">The scanner could not finish this job</h2>
          <p className="mt-2 whitespace-pre-line rounded border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-semibold leading-relaxed text-rose-800">
            {job.error || 'An unexpected error stopped the scan.'}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Your {pages.length} uploaded page{pages.length === 1 ? '' : 's'} are still ready. Retry after checking the school AI
            service is reachable, or start over with clearer pages.
          </p>
          {startError && <div className="mt-3"><ErrorBanner message={startError} /></div>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => void retryScan()} className={btnPrimary}>
              Retry scan
            </button>
            <button type="button" onClick={() => resetScan(false)} className={btnGhost}>
              Start over with these pages
            </button>
            <Link to={bankHref} className={btnGhost}>
              Back to Question Bank
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // ── Progress screen ────────────────────────────────────────────────────────
  if (jobId && (job?.status === 'QUEUED' || job?.status === 'PROCESSING' || !job)) {
    const progress = Math.max(0, Math.min(100, Number(job?.progress) || 0));
    return (
      <div>
        <PageHeader
          eyebrow="Question Bank · AI Scanner"
          title="Scanning question pages"
          description={`${subject?.name ?? 'Subject'} · ${examType?.name ?? 'Exam'} ${year?.year ?? ''}`}
        />
        <section className="overflow-hidden rounded border border-line bg-white">
          <div className="border-b border-line bg-cream/50 px-5 py-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Multi-agent AI pipeline</p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-ink">{job?.stage || 'Starting scan'}</h2>
            <p className="mt-1 text-xs text-muted">{job?.message || 'Preparing your pages…'}</p>
          </div>
          <div className="space-y-4 p-5">
            <div>
              <div className="flex items-center justify-between text-[11px] font-bold text-muted">
                <span>{job?.stage || 'Queued'}</span>
                <span>{progress}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded bg-cream">
                <div className="h-full rounded bg-brand-500 transition-[width] duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="flex items-start gap-2 rounded border border-brand-200 bg-brand-50 px-3.5 py-3 text-xs leading-relaxed text-brand-900">
              <Loader2 size={15} className="mt-0.5 shrink-0 animate-spin" aria-hidden="true" />
              <p>
                Reading each page, solving every question with two independent solvers, resolving disagreements with an arbiter,
                verifying against the page image, then writing explanations and classifying topics. This can take a minute or two
                for a full page of questions. Keep this tab open.
              </p>
            </div>
            {pollError && <ErrorBanner message={pollError} />}
            <div className="rounded border border-line bg-cream/40 p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">Scan scope</p>
              <div className="mt-2">{scopeCard}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => resetScan(false)} className={btnGhost}>
                Cancel and go back
              </button>
              <Link to={bankHref} className={btnGhost}>
                Question Bank
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ── Review screen ──────────────────────────────────────────────────────────
  if (jobId && job?.status === 'REVIEW_READY') {
    const warnings: string[] = Array.isArray(job.result?.warnings) ? job.result!.warnings!.map(String) : [];
    return (
      <div>
        <PageHeader
          eyebrow="Question Bank · AI Scanner"
          title="Review scanned questions"
          description={`${subject?.name ?? 'Subject'} · ${examType?.name ?? 'Exam'} ${year?.year ?? ''} · Every question is editable before you add it. Imported questions default to Draft.`}
          action={
            <Link to={bankHref} className={btnGhost}>
              Back to Question Bank
            </Link>
          }
        />
        {notice && (
          <p role="status" className="mb-3 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-semibold text-brand-800">
            {notice}
          </p>
        )}
        {pollError && <ErrorBanner message={pollError} />}
        {drafts.length === 0 ? (
          <LoadingBlock label="Loading extracted questions…" />
        ) : (
          <div className="space-y-4">
            <section className="rounded border border-line bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-extrabold text-ink">
                    {drafts.length} question{drafts.length === 1 ? '' : 's'} extracted
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    {reviewCount > 0
                      ? `${reviewCount} flagged for review. Flagged questions start unselected — check them and tick to include.`
                      : 'No review flags. Check each question and add the ones you want.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDrafts((prev) => prev.map((draft) => ({ ...draft, selected: true })))}
                    className="rounded border border-line bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrafts((prev) => prev.map((draft) => ({ ...draft, selected: false })))}
                    className="rounded border border-line bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
                  >
                    Select none
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrafts((prev) => prev.map((draft) => ({ ...draft, selected: draft.needsReview })))}
                    className="rounded border border-line bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
                  >
                    Only flagged
                  </button>
                </div>
              </div>
              {warnings.length > 0 && (
                <ul className="mt-3 space-y-1 rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-semibold text-amber-800">
                  {warnings.map((warning, index) => (
                    <li key={index}>• {warning}</li>
                  ))}
                </ul>
              )}
              <div className="mt-4 rounded border border-line bg-cream/40 p-3.5">{scopeCard}</div>
              <p className="mt-2 text-[11px] text-muted">
                Pipeline: extractor → two independent solvers → arbiter on disagreement → verifier against the page image → explanation
                writer → topic/difficulty classifier. Still check every answer before adding.
              </p>
            </section>

            <div className="rounded border border-line bg-white p-4">
              {importError && (
                <div className="mb-3">
                  <ErrorBanner message={importError} />
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-ink">
                  {selectedCount} of {drafts.length} selected · new questions default to <span className="uppercase">Draft</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => resetScan(true)} className={btnGhost}>
                    Start over
                  </button>
                  <button
                    type="button"
                    onClick={() => void importSelected()}
                    disabled={importing || selectedCount === 0}
                    className={btnPrimary}
                  >
                    {importing ? (
                      <>
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Adding…
                      </>
                    ) : (
                      <>
                        <Plus size={14} aria-hidden="true" /> Add {selectedCount} selected to Question Bank
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {drafts.map((draft, index) => {
                const topicsForSubject = topics;
                const topicValue = draft.topicId
                  ? draft.topicId
                  : draft.newTopicMode
                    ? '__new__'
                    : '';
                const isObjective = draft.questionType === 'Objective';
                return (
                  <article
                    key={draft.id}
                    className={`rounded border bg-white ${
                      draft.needsReview ? 'border-amber-300' : 'border-line'
                    } ${draft.selected ? '' : 'opacity-80'}`}
                  >
                    <div className="flex flex-wrap items-start gap-2.5 border-b border-line px-4 py-3">
                      <input
                        type="checkbox"
                        checked={draft.selected}
                        onChange={(event) => updateDraft(draft.id, { selected: event.target.checked })}
                        aria-label={`Include question ${index + 1}`}
                        className="mt-1 h-4 w-4 shrink-0 accent-brand-700"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-brand-900 px-2 py-0.5 text-[10px] font-extrabold text-white">Q{index + 1}</span>
                          <span className="text-[10px] font-bold text-muted">
                            Page {draft.pageIndex + 1} · source #{draft.sourceQuestionNumber}
                          </span>
                          <span className="rounded bg-cream px-2 py-0.5 text-[10px] font-extrabold text-brand-800">{draft.questionType}</span>
                          <span className="rounded bg-cream px-2 py-0.5 text-[10px] font-extrabold text-muted">{draft.difficulty}</span>
                          <span className="rounded bg-cream px-2 py-0.5 text-[10px] font-extrabold uppercase text-muted">{draft.status}</span>
                          {draft.confidence !== undefined && (
                            <span className={`text-[10px] font-extrabold ${confidenceTone(draft.confidence)}`}>
                              {Math.round(draft.confidence * 100)}% confidence
                            </span>
                          )}
                          {draft.needsReview && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              <AlertTriangle size={10} aria-hidden="true" /> Needs review
                            </span>
                          )}
                        </div>
                        {!draft.expanded && (
                          <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-relaxed text-ink">{draft.question || 'No question text yet.'}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateDraft(draft.id, { expanded: !draft.expanded })}
                          className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-400"
                        >
                          {draft.expanded ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
                          {draft.expanded ? 'Hide editor' : 'Edit details'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeDraft(draft.id)}
                          aria-label={`Remove question ${index + 1} from this scan`}
                          className="inline-flex min-h-8 items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-400"
                        >
                          <Trash2 size={12} aria-hidden="true" /> Omit
                        </button>
                      </div>
                    </div>

                    {draft.expanded && (
                      <div className="space-y-4 p-4">
                        {draft.reviewNotes.length > 0 && (
                          <ul className="space-y-1 rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-amber-800">
                            {draft.reviewNotes.map((note, noteIndex) => (
                              <li key={noteIndex}>• {note}</li>
                            ))}
                          </ul>
                        )}

                        <div className="grid gap-3 sm:grid-cols-3">
                          <label className="block text-xs font-bold text-ink">
                            Question type
                            <select
                              value={draft.questionType}
                              onChange={(event) => {
                                const questionType = event.target.value as ScanDraft['questionType'];
                                updateDraft(draft.id, {
                                  questionType,
                                  ...(questionType === 'Objective' && draft.options.length < 2
                                    ? { options: ['', '', '', ''] }
                                    : {}),
                                });
                              }}
                              className={`${inputSm} mt-1.5`}
                            >
                              <option value="Objective">Objective</option>
                              {isWaec && <option value="Theory">Theory</option>}
                              {isWaec && <option value="Practical">Practical</option>}
                            </select>
                          </label>
                          <label className="block text-xs font-bold text-ink">
                            Difficulty
                            <select
                              value={draft.difficulty}
                              onChange={(event) => updateDraft(draft.id, { difficulty: event.target.value as ScanDraft['difficulty'] })}
                              className={`${inputSm} mt-1.5`}
                            >
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>
                          </label>
                          <label className="block text-xs font-bold text-ink">
                            Status when added
                            <select
                              value={draft.status}
                              onChange={(event) => updateDraft(draft.id, { status: event.target.value as ScanDraft['status'] })}
                              className={`${inputSm} mt-1.5`}
                            >
                              <option value="DRAFT">Draft (recommended)</option>
                              <option value="PUBLISHED">Published</option>
                              <option value="ARCHIVED">Archived</option>
                            </select>
                          </label>
                        </div>

                        <div>
                          <p className="text-xs font-bold text-ink">Topic</p>
                          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                            <select
                              value={topicValue}
                              onChange={(event) => {
                                const value = event.target.value;
                                if (!value) {
                                  updateDraft(draft.id, { topicId: null, newTopicMode: false, topic: '', confirmNewTopic: false });
                                } else if (value === '__new__') {
                                  updateDraft(draft.id, {
                                    topicId: null,
                                    newTopicMode: true,
                                    topic: draft.topicSuggestion || draft.topic || '',
                                    confirmNewTopic: false,
                                  });
                                } else {
                                  const topic = topicsForSubject.find((item: any) => item.id === value);
                                  if (topic) {
                                    updateDraft(draft.id, {
                                      topicId: String(topic.id),
                                      newTopicMode: false,
                                      topic: String(topic.name),
                                      confirmNewTopic: false,
                                    });
                                  }
                                }
                              }}
                              className={`${inputSm} sm:max-w-sm`}
                            >
                              <option value="">No topic</option>
                              {topicsForSubject.map((topic: any) => (
                                <option key={topic.id} value={topic.id}>{topic.name}</option>
                              ))}
                              <option value="__new__">
                                {draft.topicSuggestion ? `New topic from AI: “${draft.topicSuggestion}”` : 'Create a new topic…'}
                              </option>
                            </select>
                            {draft.topicSuggestion && (
                              <p className="self-center text-[11px] text-muted">
                                AI suggestion: <span className="font-bold text-brand-800">{draft.topicSuggestion}</span>
                              </p>
                            )}
                          </div>
                          {draft.newTopicMode && (
                            <div className="mt-2 rounded border border-brand-200 bg-brand-50/60 p-3">
                              <label className="block text-xs font-bold text-ink">
                                New topic name
                                <input
                                  value={draft.topic}
                                  onChange={(event) =>
                                    updateDraft(draft.id, { topic: event.target.value, confirmNewTopic: false })
                                  }
                                  placeholder={`e.g. ${draft.topicSuggestion || 'Quadratic Equations'}`}
                                  maxLength={120}
                                  className={`${inputSm} mt-1.5`}
                                />
                              </label>
                              <label className="mt-2 flex items-start gap-2 text-[11px] font-semibold leading-relaxed text-brand-900">
                                <input
                                  type="checkbox"
                                  checked={draft.confirmNewTopic}
                                  disabled={!draft.topic.trim()}
                                  onChange={(event) => updateDraft(draft.id, { confirmNewTopic: event.target.checked })}
                                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-700 disabled:opacity-40"
                                />
                                <span>
                                  I confirm creating the new topic “{draft.topic.trim() || '…'}” under{' '}
                                  {subject?.name ?? 'this subject'} if it does not exist yet.
                                </span>
                              </label>
                            </div>
                          )}
                          <p className="mt-1 text-[10px] text-muted">
                            Topics are shared across exam years for this subject. Existing topics can be picked directly; new topics
                            need your confirmation.
                          </p>
                        </div>

                        <label className="block text-xs font-bold text-ink">
                          Question
                          <textarea
                            value={draft.question}
                            onChange={(event) => updateDraft(draft.id, { question: event.target.value })}
                            rows={3}
                            className={`${inputCls} mt-1.5`}
                          />
                        </label>

                        <div className="rounded border border-line bg-cream/40 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-bold text-ink">
                              Diagram {draft.diagramUrl && <span className="font-semibold text-emerald-700">· cropped from page {draft.pageIndex + 1}</span>}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-500">
                                <ImagePlus size={12} aria-hidden="true" /> {draft.diagramUrl ? 'Replace image' : 'Add diagram'}
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  className="hidden"
                                  onChange={(event) => {
                                    void onDraftDiagram(draft.id, event.target.files?.[0]);
                                    event.target.value = '';
                                  }}
                                />
                              </label>
                              {draft.diagramUrl && (
                                <button
                                  type="button"
                                  onClick={() => updateDraft(draft.id, { diagramUrl: null })}
                                  className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-300"
                                >
                                  <X size={11} aria-hidden="true" /> Remove
                                </button>
                              )}
                            </div>
                          </div>
                          {draft.diagramDescription && (
                            <p className="mt-1.5 text-[11px] text-muted">
                              <span className="font-bold text-ink">Diagram notes: </span>
                              {draft.diagramDescription}
                            </p>
                          )}
                          {draft.diagramUrl ? (
                            <img
                              src={draft.diagramUrl}
                              alt={`Diagram cropped from page ${draft.pageIndex + 1}`}
                              className="mt-2.5 max-h-64 w-auto max-w-full rounded border border-line bg-white object-contain p-1"
                            />
                          ) : (
                            <p className="mt-2 text-[11px] text-muted">
                              No diagram attached. The scanner crops diagrams deterministically from the page; add one here if the question needs a figure.
                            </p>
                          )}
                        </div>

                        {isObjective ? (
                          <div>
                            <p className="text-xs font-bold text-ink">
                              Options <span className="font-semibold text-muted">— click the letter to mark the correct answer</span>
                            </p>
                            <div className="mt-2 space-y-2">
                              {draft.options.map((option, optionIndex) => (
                                <div key={optionIndex} className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => updateDraft(draft.id, { answerIndex: optionIndex })}
                                    aria-label={`Mark option ${String.fromCharCode(65 + optionIndex)} as correct`}
                                    aria-pressed={draft.answerIndex === optionIndex}
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border text-xs font-extrabold transition ${
                                      draft.answerIndex === optionIndex
                                        ? 'border-brand-600 bg-brand-600 text-white'
                                        : 'border-line bg-white text-muted hover:border-brand-400'
                                    }`}
                                  >
                                    {draft.answerIndex === optionIndex ? <CheckCircle2 size={14} aria-hidden="true" /> : String.fromCharCode(65 + optionIndex)}
                                  </button>
                                  <input
                                    value={option}
                                    onChange={(event) => {
                                      const options = [...draft.options];
                                      options[optionIndex] = event.target.value;
                                      updateDraft(draft.id, { options });
                                    }}
                                    placeholder={`Option ${String.fromCharCode(65 + optionIndex)}`}
                                    className="min-h-10 flex-1 rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
                                  />
                                  {draft.options.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const options = draft.options.filter((_, idx) => idx !== optionIndex);
                                        const answerIndex =
                                          draft.answerIndex === null
                                            ? null
                                            : draft.answerIndex >= options.length
                                              ? 0
                                              : draft.answerIndex > optionIndex
                                                ? draft.answerIndex - 1
                                                : draft.answerIndex;
                                        updateDraft(draft.id, { options, answerIndex });
                                      }}
                                      aria-label={`Remove option ${String.fromCharCode(65 + optionIndex)}`}
                                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-muted hover:border-rose-300 hover:text-rose-600"
                                    >
                                      <X size={13} aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              ))}
                              {draft.options.length < 6 && (
                                <button
                                  type="button"
                                  onClick={() => updateDraft(draft.id, { options: [...draft.options, ''] })}
                                  className="inline-flex min-h-8 items-center gap-1 rounded border border-dashed border-brand-300 px-3 text-[11px] font-extrabold text-brand-800 hover:bg-brand-50"
                                >
                                  <Plus size={12} aria-hidden="true" /> Add option
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <label className="block text-xs font-bold text-ink">
                            Model answer / marking guide
                            <textarea
                              value={draft.modelAnswer}
                              onChange={(event) => updateDraft(draft.id, { modelAnswer: event.target.value })}
                              rows={4}
                              className={`${inputCls} mt-1.5`}
                              placeholder="Expected answer or marking points shown to students when they reveal the answer."
                            />
                          </label>
                        )}

                        <label className="block text-xs font-bold text-ink">
                          Explanation
                          <textarea
                            value={draft.explanation}
                            onChange={(event) => updateDraft(draft.id, { explanation: event.target.value })}
                            rows={4}
                            className={`${inputCls} mt-1.5`}
                            placeholder="Detailed explanation shown after submission / reveal."
                          />
                        </label>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-line bg-white p-4">
              <p className="text-xs text-muted">Unselected or omitted questions will not be added.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => resetScan(true)} className={btnGhost}>
                  Start over
                </button>
                <button
                  type="button"
                  onClick={() => void importSelected()}
                  disabled={importing || selectedCount === 0}
                  className={btnPrimary}
                >
                  {importing ? 'Adding…' : `Add ${selectedCount} selected to Question Bank`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Upload / setup screen ──────────────────────────────────────────────────
  return (
    <div>
      <PageHeader
        eyebrow="Question Bank · AI Scanner"
        title="Scan questions into the Question Bank"
        description={`Upload photos or PDF scans of exam pages. The school AI extracts every question, solves and verifies answers, writes explanations and proposes topics — you review and edit everything before adding. Questions default to Draft and never auto-publish.`}
        action={
          <Link to={bankHref} className={btnGhost}>
            Back to Question Bank
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
        <section className="rounded border border-line bg-white p-5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Step 1</p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-ink">Upload question pages</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Images (PNG, JPG, WebP, GIF) and PDFs up to {MAX_PAGES} pages per scan. PDFs are rendered page by page in your browser and
            images are optimised before upload.
          </p>

          <label
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded border border-dashed px-4 py-8 text-center transition ${
              preparing || starting
                ? 'cursor-not-allowed border-line bg-cream/40 opacity-70'
                : 'border-brand-300 bg-brand-50/50 hover:bg-brand-50'
            }`}
          >
            {preparing ? (
              <Loader2 size={26} className="animate-spin text-brand-700" aria-hidden="true" />
            ) : (
              <Upload size={26} className="text-brand-700" aria-hidden="true" />
            )}
            <span className="mt-2 text-sm font-extrabold text-brand-900">
              {preparing ? prepMessage || 'Preparing pages…' : 'Choose images or PDF files'}
            </span>
            <span className="mt-1 text-[11px] text-muted">or drop files using the picker · keeps the original reading order</span>
            <span className="mt-2 inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-brand-800 ring-1 ring-brand-200">
              <FileText size={11} aria-hidden="true" /> Images + PDF
            </span>
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf"
              className="hidden"
              disabled={preparing || starting}
              onChange={(event) => {
                void onFiles(event.target.files);
                event.target.value = '';
              }}
            />
          </label>

          {prepError && <div className="mt-3"><ErrorBanner message={prepError} /></div>}
          {prepWarnings.length > 0 && (
            <ul className="mt-3 space-y-1 rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-semibold text-amber-800">
              {prepWarnings.map((warning, index) => (
                <li key={index}>• {warning}</li>
              ))}
            </ul>
          )}

          {pages.length > 0 && (
            <div className="mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-ink">
                  {pages.length} page{pages.length === 1 ? '' : 's'} ready
                  <span className="ml-2 font-normal text-muted">({(totalPageChars / 1_000_000).toFixed(1)} MB encoded)</span>
                </p>
                <button
                  type="button"
                  onClick={() => setPages([])}
                  disabled={preparing || starting}
                  className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-muted hover:border-rose-300 hover:text-rose-700 disabled:opacity-50"
                >
                  <Trash2 size={11} aria-hidden="true" /> Clear all pages
                </button>
              </div>
              <ol className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {pages.map((page, index) => (
                  <li key={page.id} className="group relative overflow-hidden rounded border border-line bg-cream">
                    <img src={page.dataUrl} alt={`Page ${index + 1}: ${page.name}`} className="h-36 w-full object-cover object-top" />
                    <span className="absolute left-2 top-2 rounded bg-brand-900/90 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPages((prev) => prev.filter((item) => item.id !== page.id))}
                      disabled={preparing || starting}
                      aria-label={`Remove page ${index + 1}`}
                      className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded bg-white/95 text-rose-700 shadow hover:bg-rose-50 disabled:opacity-50"
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                    <p className="truncate px-2 py-1.5 text-[10px] font-semibold text-muted" title={page.name}>
                      {page.name}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        <section className="flex flex-col rounded border border-line bg-white p-5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Step 2</p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-ink">Check scope & start scan</h2>
          <div className="mt-3 rounded border border-line bg-cream/40 p-3.5">{scopeCard}</div>

          <div className="mt-4 space-y-2 rounded border border-brand-200 bg-brand-50/70 p-3.5 text-[11px] leading-relaxed text-brand-900">
            <p className="font-extrabold uppercase tracking-wide">How the multi-agent scan works</p>
            <p>
              Each page is read by an extractor that also locates diagrams for deterministic cropping. Every question is solved by two
              independent solvers; an arbiter resolves disagreements, a verifier re-checks the answer against the page image, then an
              explanation writer and topic/difficulty classifier finish the draft.
            </p>
            <p className="font-semibold">
              Uses the default school AI runtime. Requires the school AI service to accept image input; if it rejects images, the job
              fails with a clear error instead of switching providers.
            </p>
          </div>

          {startError && <div className="mt-3"><ErrorBanner message={startError} /></div>}

          <div className="mt-4 flex-1" />
          <button
            type="button"
            onClick={() => void startScan()}
            disabled={pages.length === 0 || preparing || starting}
            className={`${btnPrimary} mt-4 w-full`}
          >
            {starting ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Starting scan…
              </>
            ) : (
              <>
                <Sparkles size={15} aria-hidden="true" /> Start AI scan ({pages.length} page{pages.length === 1 ? '' : 's'})
              </>
            )}
          </button>
          {pages.length === 0 && (
            <p className="mt-2 text-center text-[11px] text-muted">Upload at least one page to enable scanning.</p>
          )}
          <Link to={bankHref} className={`${btnGhost} mt-2 w-full`}>
            Cancel
          </Link>
        </section>
      </div>
    </div>
  );
};
