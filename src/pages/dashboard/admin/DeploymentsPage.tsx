import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Modal, PageHeader, Pagination, Pill } from '@/components/dashboard/DashboardUI';
import { ROUTES } from '@/routes/paths';
import { useResource } from '@/context/AuthContext';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';
import { usePagedList } from '@/lib/pagedQuery';
import type { ClassItem, ExamDeploymentItem, ExamItem, OnlineDeploymentSettings, SubjectItem } from '@/data/dashboard';
import type { DeploymentSecurityProfileItem } from '@/data/deploymentSecurity';
import { CheckSquare, Cloud, CloudOff, Copy, Play, Plus, Settings2, ShieldCheck, Square, Trash2 } from 'lucide-react';

type ModeFilter = '' | 'ONLINE' | 'OFFLINE';

interface OfflineDeployment extends ExamDeploymentItem {
  scope?: { classIds?: string[]; examIds?: string[]; subjectIds?: string[] } | null;
}

interface SubjectRow extends SubjectItem {
  exams?: Array<{ id: string; exam_name: string }>;
}

interface ExamRow extends ExamItem {
  classId: string;
  classIds?: string[];
  offerings?: Array<{ id: string; classId: string; combinationId?: string | null }>;
  exam_type?: string | null;
  session?: string | null;
  term?: string | null;
  class?: { name: string } | null;
}

const checkRow = 'flex cursor-pointer items-center gap-2.5 rounded border border-line px-3 py-2 text-sm hover:border-brand-500';
const fieldCls = 'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

const defaultOnlineSettings: OnlineDeploymentSettings = {
  questionsPerSubject: null,
  perSubjectCounts: {},
  randomizeQuestions: true,
  shuffleQuestions: true,
  shuffleOptions: true,
  timeLimitMinutes: null,
  passMark: null,
  showScoreImmediately: false,
  showCorrectAnswers: false,
  allowRetake: false,
  maxAttempts: 1,
  allowCalculator: true,
  instructions: null,
  opensAt: null,
  closesAt: null,
  graceMinutes: 0,
  negativeMarking: 0,
};

const isoToLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const localInputToIso = (value: string) => (value ? new Date(value).toISOString() : null);

const numberOfInput = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

const onlineSettingsOf = (raw?: OnlineDeploymentSettings | null): OnlineDeploymentSettings => ({
  ...defaultOnlineSettings,
  ...(raw ?? {}),
  perSubjectCounts: { ...(raw?.perSubjectCounts ?? {}) },
});

const OnlineSettingsFields = ({
  settings,
  subjects,
  onChange,
}: {
  settings: OnlineDeploymentSettings;
  subjects: SubjectRow[];
  onChange: (patch: Partial<OnlineDeploymentSettings>) => void;
}) => {
  const toggle = (key: keyof OnlineDeploymentSettings, label: string) => (
    <label className="flex items-center gap-2 text-sm font-semibold">
      <input
        type="checkbox"
        checked={Boolean(settings[key])}
        onChange={(event) => onChange({ [key]: event.target.checked } as Partial<OnlineDeploymentSettings>)}
        className="h-4 w-4 accent-brand-700"
      />
      {label}
    </label>
  );

  const setCount = (subjectId: string, value: number | null) => {
    const next = { ...settings.perSubjectCounts };
    if (value == null || value < 1) delete next[subjectId];
    else next[subjectId] = value;
    onChange({ perSubjectCounts: next });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Questions per subject <span className="font-normal text-muted">(blank = all)</span>
          <input
            type="number"
            min={1}
            value={settings.questionsPerSubject ?? ''}
            onChange={(event) => onChange({ questionsPerSubject: numberOfInput(event.target.value) })}
            placeholder="All questions"
            className={fieldCls}
          />
        </label>
        <label className="block text-sm font-semibold">
          Time limit in minutes <span className="font-normal text-muted">(blank = exam default)</span>
          <input
            type="number"
            min={1}
            value={settings.timeLimitMinutes ?? ''}
            onChange={(event) => onChange({ timeLimitMinutes: numberOfInput(event.target.value) })}
            placeholder="Exam default"
            className={fieldCls}
          />
        </label>
        <label className="block text-sm font-semibold">
          Pass mark (%) <span className="font-normal text-muted">(optional)</span>
          <input
            type="number"
            min={0}
            max={100}
            value={settings.passMark ?? ''}
            onChange={(event) => onChange({ passMark: numberOfInput(event.target.value) })}
            placeholder="e.g. 50"
            className={fieldCls}
          />
        </label>
        <label className="block text-sm font-semibold">
          Negative marking <span className="font-normal text-muted">(0–1 per wrong answer)</span>
          <input
            type="number"
            min={0}
            max={1}
            step={0.01}
            value={settings.negativeMarking}
            onChange={(event) => onChange({ negativeMarking: numberOfInput(event.target.value) ?? 0 })}
            className={fieldCls}
          />
        </label>
      </div>

      {subjects.length > 0 && (
        <div className="rounded border border-line p-3">
          <p className="text-sm font-semibold">
            Per-subject question counts <span className="font-normal text-muted">(optional overrides)</span>
          </p>
          <div className="mt-2 grid gap-2">
            {subjects.map((subject) => (
              <label key={subject.id} className="flex items-center gap-3 text-sm">
                <span className="min-w-0 flex-1 font-semibold">{subject.name}</span>
                <input
                  type="number"
                  min={1}
                  value={settings.perSubjectCounts[subject.id] ?? ''}
                  placeholder={settings.questionsPerSubject ? String(settings.questionsPerSubject) : 'All'}
                  onChange={(event) => setCount(subject.id, numberOfInput(event.target.value))}
                  className="w-24 rounded border border-line bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-500"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {toggle('randomizeQuestions', 'Randomise each pupil’s questions')}
        {toggle('shuffleQuestions', 'Shuffle question order')}
        {toggle('shuffleOptions', 'Shuffle answer options')}
        {toggle('allowRetake', 'Allow retakes')}
        {toggle('showScoreImmediately', 'Show score immediately')}
        {toggle('showCorrectAnswers', 'Show correct answers after submit')}
        {toggle('allowCalculator', 'Allow calculator')}
      </div>

      {settings.allowRetake && (
        <label className="block max-w-xs text-sm font-semibold">
          Maximum attempts
          <input
            type="number"
            min={2}
            max={20}
            value={settings.maxAttempts}
            onChange={(event) => onChange({ maxAttempts: numberOfInput(event.target.value) ?? 2 })}
            className={fieldCls}
          />
        </label>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Opens at <span className="font-normal text-muted">(optional)</span>
          <input
            type="datetime-local"
            value={isoToLocalInput(settings.opensAt)}
            onChange={(event) => onChange({ opensAt: localInputToIso(event.target.value) })}
            className={fieldCls}
          />
        </label>
        <label className="block text-sm font-semibold">
          Closes at <span className="font-normal text-muted">(optional)</span>
          <input
            type="datetime-local"
            value={isoToLocalInput(settings.closesAt)}
            onChange={(event) => onChange({ closesAt: localInputToIso(event.target.value) })}
            className={fieldCls}
          />
        </label>
        <label className="block text-sm font-semibold">
          Grace period (minutes)
          <input
            type="number"
            min={0}
            max={180}
            value={settings.graceMinutes}
            onChange={(event) => onChange({ graceMinutes: numberOfInput(event.target.value) ?? 0 })}
            className={fieldCls}
          />
        </label>
      </div>

      <label className="block text-sm font-semibold">
        Instructions <span className="font-normal text-muted">(shown before the pupil starts)</span>
        <textarea
          rows={3}
          value={settings.instructions ?? ''}
          onChange={(event) => onChange({ instructions: event.target.value.trim() ? event.target.value : null })}
          placeholder="Read each question carefully before answering."
          className={`${fieldCls} py-2`}
        />
      </label>
    </div>
  );
};

export const DeploymentsPage = () => {
  const [modeFilter, setModeFilter] = useState<ModeFilter>('');
  const [listClassId, setListClassId] = useState('');
  const [listStatus, setListStatus] = useState('');
  const [listSearch, setListSearch] = useState('');
  const list = usePagedList<OfflineDeployment>(
    ['deployments', modeFilter, listClassId, listStatus, listSearch],
    (page, limit) =>
      apiGet<OfflineDeployment[]>('/exam-deployments', {
        mode: modeFilter || undefined,
        classId: listClassId || undefined,
        status: listStatus || undefined,
        searchTerm: listSearch || undefined,
        page,
        limit,
      }),
  );
  const exams = useResource<ExamRow[]>('/exams', { limit: 200 });
  const classes = useResource<ClassItem[]>('/classes', { limit: 200 });
  const subjects = useResource<SubjectRow[]>('/subjects', { limit: 200 });
  const securityProfiles = useResource<DeploymentSecurityProfileItem[]>('/deployment-security', { limit: 100 });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [examId, setExamId] = useState('');
  const [busy, setBusy] = useState(false);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [liveCode, setLiveCode] = useState<{ code: string; id: string } | null>(null);

  // ── Offline composer state ────────────────────────────────────────────────
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [selClasses, setSelClasses] = useState<string[]>([]);
  const [selExams, setSelExams] = useState<string[]>([]);
  const [selSubjects, setSelSubjects] = useState<string[]>([]);

  // ── Online composer state ─────────────────────────────────────────────────
  const [onlineClassId, setOnlineClassId] = useState('');
  const [onlineSubjects, setOnlineSubjects] = useState<string[]>([]);
  const [onlineSettings, setOnlineSettings] = useState<OnlineDeploymentSettings>(defaultOnlineSettings);

  // ── Online settings gear (draft deployments) ──────────────────────────────
  const [onlineGearFor, setOnlineGearFor] = useState<OfflineDeployment | null>(null);
  const [onlineGearClassId, setOnlineGearClassId] = useState('');
  const [onlineGearSubjects, setOnlineGearSubjects] = useState<string[]>([]);
  const [onlineGearSettings, setOnlineGearSettings] = useState<OnlineDeploymentSettings>(defaultOnlineSettings);

  // ── Subject gear (per offline deployment) ─────────────────────────────────
  const [gearFor, setGearFor] = useState<OfflineDeployment | null>(null);
  const [gearSubjects, setGearSubjects] = useState<string[]>([]);

  // ── Security profiles ─────────────────────────────────────────────────────
  const [securityId, setSecurityId] = useState('');
  const [offlineSecurityId, setOfflineSecurityId] = useState('');
  const [securityFor, setSecurityFor] = useState<OfflineDeployment | null>(null);
  const [assignSecurityId, setAssignSecurityId] = useState('');

  const examList = useMemo(() => exams.data ?? [], [exams.data]);
  const classList = useMemo(() => classes.data ?? [], [classes.data]);
  const subjectList = useMemo(() => subjects.data ?? [], [subjects.data]);
  const onlineSecurity = useMemo(
    () => (securityProfiles.data ?? []).filter((profile) => profile.mode === 'ONLINE'),
    [securityProfiles.data],
  );
  const offlineSecurity = useMemo(
    () => (securityProfiles.data ?? []).filter((profile) => profile.mode === 'OFFLINE'),
    [securityProfiles.data],
  );
  const classNameOf = (id: string) => classList.find((c) => c.id === id)?.name ?? 'Class';

  /** Shared papers can belong to several classes through ExamOffering. */
  const examClassIds = (exam: ExamRow) => {
    const ids = new Set<string>();
    if (exam.classId) ids.add(exam.classId);
    for (const id of exam.classIds ?? []) ids.add(id);
    for (const offering of exam.offerings ?? []) if (offering.classId) ids.add(offering.classId);
    return ids;
  };

  const onlineExamOptions = useMemo(
    () => examList.filter((exam) => !onlineClassId || examClassIds(exam).has(onlineClassId)),
    [examList, onlineClassId],
  );
  const onlineExamSubjects = useMemo(
    () => (examId ? subjectList.filter((subject) => (subject.exams ?? []).some((exam) => exam.id === examId)) : []),
    [subjectList, examId],
  );
  const visibleOnlineSubjects = useMemo(
    () => (onlineSubjects.length
      ? onlineExamSubjects.filter((subject) => onlineSubjects.includes(subject.id))
      : onlineExamSubjects),
    [onlineExamSubjects, onlineSubjects],
  );
  const onlineGearSubjectOptions = useMemo(
    () => (onlineGearFor?.exam?.id
      ? subjectList.filter((subject) => (subject.exams ?? []).some((exam) => exam.id === onlineGearFor.exam!.id))
      : []),
    [subjectList, onlineGearFor],
  );
  const onlineGearVisibleSubjects = useMemo(
    () => (onlineGearSubjects.length
      ? onlineGearSubjectOptions.filter((subject) => onlineGearSubjects.includes(subject.id))
      : onlineGearSubjectOptions),
    [onlineGearSubjectOptions, onlineGearSubjects],
  );

  const examsByClass = useMemo(() => {
    const map = new Map<string, ExamRow[]>();
    for (const exam of examList) {
      for (const classId of examClassIds(exam)) {
        if (!selClasses.includes(classId)) continue;
        const arr = map.get(classId) ?? [];
        arr.push(exam);
        map.set(classId, arr);
      }
    }
    return [...map.entries()];
  }, [examList, selClasses]);

  const composerSubjects = useMemo(() => {
    if (selExams.length === 0) return [];
    return subjectList.filter((s) => (s.exams ?? []).some((e) => selExams.includes(e.id)));
  }, [subjectList, selExams]);

  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const toggleClass = (id: string) => {
    const next = toggle(selClasses, id);
    setSelClasses(next);
    if (!next.includes(id)) {
      // Unchecking a class drops its exams (and now-orphaned subject picks stay harmless).
      const classExamIds = new Set(examList.filter((e) => examClassIds(e).has(id)).map((e) => e.id));
      setSelExams((prev) => prev.filter((x) => !classExamIds.has(x)));
    }
  };

  const toggleAllInClass = (classId: string) => {
    const ids = examList.filter((e) => examClassIds(e).has(classId)).map((e) => e.id);
    const allOn = ids.every((x) => selExams.includes(x));
    setSelExams((prev) => (allOn ? prev.filter((x) => !ids.includes(x)) : [...new Set([...prev, ...ids])]));
  };

  const openOffline = () => {
    setSelClasses([]);
    setSelExams([]);
    setSelSubjects([]);
    setLiveCode(null);
    setNotice(null);
    setOfflineSecurityId(offlineSecurity.find((profile) => profile.isDefault)?.id ?? '');
    setOfflineOpen(true);
  };

  const deployOffline = async (startNow: boolean) => {
    if (selExams.length === 0) {
      setNotice('Select at least one class and exam first.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await apiPost<OfflineDeployment>('/exam-deployments', {
        mode: 'OFFLINE',
        scope: { classIds: selClasses, examIds: selExams, subjectIds: selSubjects },
        deploymentSecurityId: offlineSecurityId || null,
      });
      if (startNow) {
        const started = await apiPost<OfflineDeployment>(`/exam-deployments/${res.data.id}/start`, {});
        setLiveCode({ code: started.data.code, id: started.data.id });
        setNotice(`Offline deployment LIVE — enter code ${started.data.code} in the desktop host app.`);
      } else {
        setNotice(`Offline draft created (${res.data.code}). Start it when ready.`);
      }
      setSelClasses([]);
      setSelExams([]);
      setSelSubjects([]);
      list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Deploy failed');
    } finally {
      setBusy(false);
    }
  };

  const openGear = (d: OfflineDeployment) => {
    setGearFor(d);
    setGearSubjects(d.scope?.subjectIds ?? []);
    setNotice(null);
  };

  const gearOptions = useMemo(() => {
    if (!gearFor) return [];
    const examIds = gearFor.scope?.examIds?.length
      ? gearFor.scope.examIds
      : gearFor.exam?.id
        ? [gearFor.exam.id]
        : [];
    if (!examIds.length) return subjectList;
    return subjectList.filter((s) => (s.exams ?? []).some((e) => examIds.includes(e.id)));
  }, [gearFor, subjectList]);

  const saveGear = async () => {
    if (!gearFor) return;
    setBusy(true);
    try {
      await apiPatch(`/exam-deployments/${gearFor.id}/scope`, { scope: { subjectIds: gearSubjects } });
      setNotice(`Subjects updated for ${gearFor.code} (${gearSubjects.length === 0 ? 'all subjects' : `${gearSubjects.length} selected`}).`);
      setGearFor(null);
      list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not update subjects');
    } finally {
      setBusy(false);
    }
  };

  const openOnlineGear = (d: OfflineDeployment) => {
    setOnlineGearFor(d);
    const offeringClass =
      (d as any).offerings?.[0]?.classId ??
      d.exam?.classId ??
      d.scope?.classIds?.[0] ??
      '';
    setOnlineGearClassId(d.scope?.classIds?.[0] ?? offeringClass);
    setOnlineGearSubjects(d.scope?.subjectIds ?? []);
    setOnlineGearSettings(onlineSettingsOf(d.settings));
    setNotice(null);
  };

  const saveOnlineGear = async () => {
    if (!onlineGearFor?.exam?.id) return;
    setBusy(true);
    try {
      const perSubjectCounts = onlineGearSubjects.length
        ? Object.fromEntries(
            Object.entries(onlineGearSettings.perSubjectCounts).filter(([subjectId]) =>
              onlineGearSubjects.includes(subjectId),
            ),
          )
        : onlineGearSettings.perSubjectCounts;
      await apiPatch(`/exam-deployments/${onlineGearFor.id}/settings`, {
        scope: {
          classIds: onlineGearClassId ? [onlineGearClassId] : [],
          examIds: [onlineGearFor.exam.id],
          subjectIds: onlineGearSubjects,
        },
        settings: { ...onlineGearSettings, perSubjectCounts },
      });
      setNotice(`Online settings updated for ${onlineGearFor.code}.`);
      setOnlineGearFor(null);
      list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not update online settings');
    } finally {
      setBusy(false);
    }
  };

  const openSecurity = (d: OfflineDeployment) => {
    setSecurityFor(d);
    setAssignSecurityId(d.deploymentSecurity?.id ?? '');
    setNotice(null);
  };

  const saveSecurity = async () => {
    if (!securityFor) return;
    setBusy(true);
    try {
      await apiPatch(`/exam-deployments/${securityFor.id}/security`, {
        deploymentSecurityId: assignSecurityId || null,
      });
      setNotice(
        assignSecurityId
          ? `Security profile assigned to ${securityFor.code}.`
          : `Security profile cleared from ${securityFor.code}.`,
      );
      setSecurityFor(null);
      list.invalidate();
      securityProfiles.reload();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not update the security profile');
    } finally {
      setBusy(false);
    }
  };

  const openDialog = () => {
    setExamId('');
    setOnlineClassId('');
    setOnlineSubjects([]);
    setOnlineSettings({ ...defaultOnlineSettings, perSubjectCounts: {} });
    setLiveCode(null);
    setNotice(null);
    setSecurityId(onlineSecurity.find((profile) => profile.isDefault)?.id ?? '');
    setDialogOpen(true);
  };

  const deploy = async (startNow: boolean) => {
    if (!onlineClassId) {
      setNotice('Select a class first.');
      return;
    }
    if (!examId) {
      setNotice('Select an exam first.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const perSubjectCounts = onlineSubjects.length
        ? Object.fromEntries(
            Object.entries(onlineSettings.perSubjectCounts).filter(([subjectId]) =>
              onlineSubjects.includes(subjectId),
            ),
          )
        : onlineSettings.perSubjectCounts;
      const res = await apiPost<ExamDeploymentItem>('/exam-deployments', {
        examId,
        mode: 'ONLINE',
        scope: {
          classIds: onlineClassId ? [onlineClassId] : [],
          examIds: [examId],
          subjectIds: onlineSubjects,
        },
        settings: { ...onlineSettings, perSubjectCounts },
        deploymentSecurityId: securityId || null,
      });
      if (startNow) {
        const started = await apiPost<ExamDeploymentItem>(`/exam-deployments/${res.data.id}/start`, {});
        setLiveCode({ code: started.data.code, id: started.data.id });
        setNotice(`Deployment is LIVE — share code ${started.data.code} with pupils.`);
      } else {
        setNotice(`Draft deployment created (${res.data.code}). Start it when ready.`);
      }
      setExamId('');
      setOnlineClassId('');
      setOnlineSubjects([]);
      list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Deploy failed');
    } finally {
      setBusy(false);
    }
  };

  const startRow = async (d: OfflineDeployment) => {
    setRowBusy(d.id);
    try {
      const res = await apiPost<OfflineDeployment>(`/exam-deployments/${d.id}/start`, {});
      setNotice(
        d.mode === 'OFFLINE'
          ? `Offline deployment LIVE — enter code ${res.data.code} in the desktop host app.`
          : `Deployment is LIVE — code ${res.data.code}.`,
      );
      list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not start');
    } finally {
      setRowBusy(null);
    }
  };

  const end = async (id: string) => {
    if (!confirm('End this deployment? Pupils will no longer be able to join.')) return;
    setRowBusy(id);
    try {
      await apiPost(`/exam-deployments/${id}/end`, {});
      list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not end deployment');
    } finally {
      setRowBusy(null);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this deployment? This cannot be undone.')) return;
    setRowBusy(id);
    try {
      await apiDelete(`/exam-deployments/${id}`);
      list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Delete failed');
    } finally {
      setRowBusy(null);
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setNotice(`Code ${code} copied.`);
    } catch {
      setNotice(`Code: ${code}`);
    }
  };

  const scopeSummary = (d: OfflineDeployment) => {
    const s = d.scope;
    if (!s) return d.exam?.exam_name ?? 'Single exam';
    const bits: string[] = [];
    if (s.classIds?.length) bits.push(`${s.classIds.length} class${s.classIds.length === 1 ? '' : 'es'}`);
    if (s.examIds?.length) bits.push(`${s.examIds.length} exam${s.examIds.length === 1 ? '' : 's'}`);
    bits.push(s.subjectIds?.length ? `${s.subjectIds.length} subjects` : 'all subjects');
    return bits.join(' · ');
  };

  const statusTone = (s: string) => (s === 'LIVE' ? 'emerald' : s === 'ENDED' ? 'rose' : 'amber') as 'emerald' | 'rose' | 'amber';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Exam & Test"
        title="Deployments"
        text="Put an exam live so pupils can sit it at /examination/:code, or pack an offline bundle for the desktop host app."
        actions={
          <Link
            to={ROUTES.adminDeploymentSecurity}
            className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 py-2.5 text-sm font-bold hover:border-brand-500 hover:text-brand-700"
          >
            <ShieldCheck aria-hidden="true" size={16} className="mr-2" /> Security profiles
          </Link>
        }
      />
      {notice && !dialogOpen && !offlineOpen && !gearFor && !securityFor && !onlineGearFor && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={openDialog}
          className="border border-line bg-white p-6 text-left hover:border-brand-500"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500 text-white">
            <Cloud size={22} aria-hidden="true" />
          </span>
          <span className="mt-4 block font-display text-xl font-extrabold">Online deployment</span>
          <span className="mt-1 block text-sm text-muted">Deploy an exam with a join code. Pupils log in at the examination page and submit — scores land in test Results.</span>
          <span className="mt-4 inline-block text-sm font-bold text-brand-700">Deploy this exam →</span>
        </button>
        <button
          type="button"
          onClick={openOffline}
          className="border border-line bg-white p-6 text-left hover:border-brand-500"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-900 text-white">
            <CloudOff size={22} aria-hidden="true" />
          </span>
          <span className="mt-4 block font-display text-xl font-extrabold">Offline deployment</span>
          <span className="mt-1 block text-sm text-muted">Pack classes + exams + subjects for the desktop host app. Pupils sit over LAN; results sync back later.</span>
          <span className="mt-4 inline-block text-sm font-bold text-brand-700">Build offline bundle →</span>
        </button>
      </div>

      <Card>
        <CardHead title="Deployments" sub={`${list.total} — all modes and states`} />
        <div className="space-y-3 border-b border-line px-5 py-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by mode">
            {(['', 'ONLINE', 'OFFLINE'] as ModeFilter[]).map((m) => (
              <button
                key={m || 'all'}
                type="button"
                onClick={() => { setModeFilter(m); list.resetPage(); }}
                aria-pressed={modeFilter === m}
                className={`min-h-10 rounded px-4 py-2 text-sm font-semibold ${modeFilter === m ? 'bg-brand-700 text-white' : 'border border-line text-muted hover:border-brand-500 hover:text-brand-700'}`}
              >
                {m === '' ? 'All' : m === 'ONLINE' ? 'Online' : 'Offline'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={listSearch}
              onChange={(event) => { setListSearch(event.target.value); list.resetPage(); }}
              placeholder="Search code or exam…"
              aria-label="Search deployments"
              className="min-h-10 w-full max-w-xs rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
            />
            <select
              value={listClassId}
              onChange={(event) => { setListClassId(event.target.value); list.resetPage(); }}
              aria-label="Filter by class"
              className="min-h-10 rounded border border-line bg-white px-3 text-sm font-semibold"
            >
              <option value="">All classes</option>
              {classList.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <select
              value={listStatus}
              onChange={(event) => { setListStatus(event.target.value); list.resetPage(); }}
              aria-label="Filter by status"
              className="min-h-10 rounded border border-line bg-white px-3 text-sm font-semibold"
            >
              <option value="">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="LIVE">Live</option>
              <option value="ENDED">Ended</option>
            </select>
            {(listSearch || listClassId || listStatus) && (
              <button
                type="button"
                onClick={() => { setListSearch(''); setListClassId(''); setListStatus(''); list.resetPage(); }}
                className="min-h-10 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
        {list.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={4} /></div>
        ) : list.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load deployments" onRetry={() => list.refetch()} /></div>
        ) : list.rows.length === 0 ? (
          <div className="px-5 py-5"><EmptyState message="No deployments yet. Deploy an exam to get a join code." /></div>
        ) : (
          <>
            <ul className={`divide-y divide-line transition-opacity ${list.isFetching ? 'opacity-60' : ''}`}>
              {list.rows.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      {d.mode === 'OFFLINE' ? 'Offline bundle' : (d.exam?.exam_name ?? 'Exam')}
                      <Pill tone={d.mode === 'ONLINE' ? 'sky' : 'amber'}>{d.mode}</Pill>
                      <Pill tone={statusTone(d.status)}>{d.status}</Pill>
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-mono font-bold text-ink">{d.code}</span>
                      <button type="button" onClick={() => copyCode(d.code)} aria-label={`Copy code ${d.code}`} title="Copy code" className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
                        <Copy size={12} aria-hidden="true" /> Copy
                      </button>
                      <span>·</span>
                      {d.mode === 'ONLINE' ? (
                        <Link to={`/examination/${d.code}`} className="font-bold text-brand-700 hover:underline">/examination/{d.code}</Link>
                      ) : (
                        <span title="Enter this code in the desktop host app">Host app code — LAN server defaults to :8787</span>
                      )}
                    </p>
                    {(d.scope || d.exam) && <p className="mt-1 text-xs text-muted">{scopeSummary(d)}</p>}
                    {d.mode === 'ONLINE' && d.settings && (
                      <p className="mt-1 text-xs text-muted">
                        {d.settings.questionsPerSubject
                          ? `${d.settings.questionsPerSubject} per subject`
                          : 'All questions'}
                        {d.settings.randomizeQuestions ? ' · random per pupil' : ''}
                        {d.settings.allowRetake ? ` · up to ${d.settings.maxAttempts} attempts` : ''}
                        {d.settings.timeLimitMinutes ? ` · ${d.settings.timeLimitMinutes} min` : ''}
                      </p>
                    )}
                    <p className="mt-1 flex items-center gap-1.5 text-xs">
                      <ShieldCheck size={12} aria-hidden="true" className={d.deploymentSecurity ? 'text-brand-700' : 'text-muted'} />
                      {d.deploymentSecurity ? (
                        <span className="font-semibold text-brand-700">{d.deploymentSecurity.name}</span>
                      ) : (
                        <span className="text-muted">No security profile</span>
                      )}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openSecurity(d)}
                      aria-label={`Assign security profile to ${d.code}`}
                      title="Assign security profile"
                      className="inline-flex items-center rounded border border-line px-3 py-1.5 text-xs font-bold hover:border-brand-500 hover:text-brand-700"
                    >
                      <ShieldCheck size={14} aria-hidden="true" />
                    </button>
                    {d.mode === 'OFFLINE' && (
                      <button
                        type="button"
                        onClick={() => openGear(d)}
                        aria-label={`Filter subjects for ${d.code}`}
                        title="Filter subjects"
                        className="inline-flex items-center rounded border border-line px-3 py-1.5 text-xs font-bold hover:border-brand-500 hover:text-brand-700"
                      >
                        <Settings2 size={14} aria-hidden="true" />
                      </button>
                    )}
                    {d.mode === 'ONLINE' && d.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => openOnlineGear(d)}
                        aria-label={`Edit online settings for ${d.code}`}
                        title="Edit online settings"
                        className="inline-flex items-center rounded border border-line px-3 py-1.5 text-xs font-bold hover:border-brand-500 hover:text-brand-700"
                      >
                        <Settings2 size={14} aria-hidden="true" />
                      </button>
                    )}
                    {d.status !== 'LIVE' && d.status !== 'ENDED' && (
                      <button
                        type="button"
                        disabled={rowBusy === d.id}
                        onClick={() => startRow(d)}
                        className="inline-flex items-center rounded bg-brand-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                      >
                        <Play size={14} aria-hidden="true" className="mr-1" /> Start
                      </button>
                    )}
                    {d.status === 'LIVE' && (
                      <button
                        type="button"
                        disabled={rowBusy === d.id}
                        onClick={() => end(d.id)}
                        className="inline-flex items-center rounded border border-line px-3 py-1.5 text-xs font-bold hover:border-brand-500 hover:text-brand-700 disabled:opacity-60"
                      >
                        <Square size={14} aria-hidden="true" className="mr-1" /> End
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={rowBusy === d.id}
                      onClick={() => remove(d.id)}
                      className="inline-flex items-center rounded border border-line px-3 py-1.5 text-xs font-bold text-rose-700 hover:border-rose-300 disabled:opacity-60"
                    >
                      <Trash2 size={14} aria-hidden="true" className="mr-1" /> Delete
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            <Pagination
              total={list.total}
              page={list.page}
              pageCount={list.pageCount}
              limit={list.limit}
              onPage={list.setPage}
              onLimit={list.setLimit}
              disabled={list.isFetching}
              noun="deployment(s)"
            />
          </>
        )}
      </Card>

      <Modal open={dialogOpen} onClose={() => setDialogOpen(false)} title="Deploy this exam">
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Class
              <select
                value={onlineClassId}
                onChange={(event) => {
                  setOnlineClassId(event.target.value);
                  setExamId('');
                  setOnlineSubjects([]);
                }}
                className={fieldCls}
              >
                <option value="">— Select a class —</option>
                {classList.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">Exam
              <select
                value={examId}
                onChange={(event) => {
                  setExamId(event.target.value);
                  setOnlineSubjects([]);
                }}
                disabled={!onlineClassId}
                className={`${fieldCls} disabled:bg-cream disabled:text-muted`}
              >
                <option value="">{onlineClassId ? '— Select an exam —' : 'Select a class first'}</option>
                {onlineExamOptions.map((item) => (
                  <option key={item.id} value={item.id}>{item.exam_name} ({item.minutes} mins)</option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <p className="text-sm font-semibold">
              Subjects <span className="font-normal text-muted">(leave all unticked = every subject)</span>
            </p>
            {!examId ? (
              <p className="mt-2 text-xs text-muted">Select an exam to list its subjects — or leave blank for all subjects.</p>
            ) : onlineExamSubjects.length === 0 ? (
              <p className="mt-2 text-xs text-muted">No subjects linked to this exam — the deployment will carry all of them.</p>
            ) : (
              <div className="mt-2 grid max-h-40 gap-1.5 overflow-y-auto">
                {onlineExamSubjects.map((subject) => (
                  <label key={subject.id} className={checkRow}>
                    <input
                      type="checkbox"
                      checked={onlineSubjects.includes(subject.id)}
                      onChange={() => setOnlineSubjects((prev) =>
                        prev.includes(subject.id) ? prev.filter((id) => id !== subject.id) : [...prev, subject.id],
                      )}
                      className="h-4 w-4 accent-brand-700"
                    />
                    <span className="font-semibold">{subject.name}</span>
                    {subject.code && <span className="ml-auto text-xs text-muted">{subject.code}</span>}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="rounded border border-line p-3">
            <p className="text-sm font-semibold">Online settings</p>
            <div className="mt-3">
              <OnlineSettingsFields
                settings={onlineSettings}
                subjects={visibleOnlineSubjects}
                onChange={(patch) => setOnlineSettings((prev) => ({ ...prev, ...patch }))}
              />
            </div>
          </div>

          <label className="block text-sm font-semibold">Security profile
            <select value={securityId} onChange={(e) => setSecurityId(e.target.value)} className={fieldCls}>
              <option value="">— No profile (default protections) —</option>
              {onlineSecurity.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}{profile.isDefault ? ' · default' : ''}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs font-normal text-muted">
              Manage online profiles on the Deployment Security page.
            </span>
          </label>

          <p className="text-xs leading-relaxed text-muted">
            <b>{onlineClassId ? classNameOf(onlineClassId) : 'No class'}</b>
            {' · '}
            {examList.find((item) => item.id === examId)?.exam_name ?? 'No exam'}
            {' · '}
            {onlineSubjects.length === 0 ? 'all subjects' : `${onlineSubjects.length} subjects`}
            {' · '}
            {onlineSettings.questionsPerSubject ? `${onlineSettings.questionsPerSubject} per subject` : 'all questions'}
            {onlineSettings.randomizeQuestions ? ' · random per pupil' : ''}
          </p>

          {liveCode && (
            <p role="status" className="border border-lime-accent bg-brand-50 p-4 text-sm">
              <span className="font-extrabold text-brand-800">Live! Pupils join at:</span>
              <span className="mt-1 block font-mono text-base font-bold">/examination/{liveCode.code}</span>
            </p>
          )}
          {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setDialogOpen(false)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Close
            </button>
            <button type="button" disabled={busy || !onlineClassId || !examId} onClick={() => deploy(false)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold hover:border-brand-500 hover:text-brand-700 disabled:opacity-60">
              {busy ? '…' : 'Save draft'}
            </button>
            <button type="button" disabled={busy || !onlineClassId || !examId} onClick={() => deploy(true)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              <Plus aria-hidden="true" size={15} className="mr-1" /> {busy ? '…' : 'Start'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={offlineOpen} onClose={() => setOfflineOpen(false)} title="Offline bundle">
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold">1 · Classes <span className="font-normal text-muted">(tick any)</span></p>
            <div className="mt-2 grid max-h-44 gap-1.5 overflow-y-auto">
              {classList.map((c) => (
                <label key={c.id} className={checkRow}>
                  <input type="checkbox" checked={selClasses.includes(c.id)} onChange={() => toggleClass(c.id)} className="h-4 w-4 accent-brand-700" />
                  <span className="font-semibold">{c.name}</span>
                </label>
              ))}
              {classList.length === 0 && <p className="text-xs text-muted">No classes found.</p>}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold">2 · Exams <span className="font-normal text-muted">(one class + all its exams, or hand-picked)</span></p>
            {selClasses.length === 0 ? (
              <p className="mt-2 text-xs text-muted">Select classes above to list their exams.</p>
            ) : (
              <div className="mt-2 space-y-3">
                {examsByClass.map(([classId, items]) => (
                  <div key={classId}>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-widest text-brand-700">{classNameOf(classId)}</p>
                      <button type="button" onClick={() => toggleAllInClass(classId)} className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline">
                        <CheckSquare size={13} aria-hidden="true" />
                        {items.every((x) => selExams.includes(x.id)) ? 'Clear all' : 'All in class'}
                      </button>
                    </div>
                    <div className="mt-1.5 grid gap-1.5">
                      {items.map((x) => (
                        <label key={x.id} className={checkRow}>
                          <input type="checkbox" checked={selExams.includes(x.id)} onChange={() => setSelExams((prev) => toggle(prev, x.id))} className="h-4 w-4 accent-brand-700" />
                          <span className="font-semibold">{x.exam_name}</span>
                          <span className="ml-auto text-xs text-muted">{x.minutes} mins</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold">3 · Subjects <span className="font-normal text-muted">(leave all unticked = every subject)</span></p>
            {selExams.length === 0 ? (
              <p className="mt-2 text-xs text-muted">Select exams to list their subjects — or leave blank for all subjects.</p>
            ) : composerSubjects.length === 0 ? (
              <p className="mt-2 text-xs text-muted">No subjects linked to the selected exams — the bundle will carry all of them.</p>
            ) : (
              <div className="mt-2 grid max-h-44 gap-1.5 overflow-y-auto">
                {composerSubjects.map((s) => (
                  <label key={s.id} className={checkRow}>
                    <input type="checkbox" checked={selSubjects.includes(s.id)} onChange={() => setSelSubjects((prev) => toggle(prev, s.id))} className="h-4 w-4 accent-brand-700" />
                    <span className="font-semibold">{s.name}</span>
                    {s.code && <span className="ml-auto text-xs text-muted">{s.code}</span>}
                  </label>
                ))}
              </div>
            )}
          </div>
          <label className="block text-sm font-semibold">4 · Security profile
            <select value={offlineSecurityId} onChange={(e) => setOfflineSecurityId(e.target.value)} className="mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm">
              <option value="">— No profile (default protections) —</option>
              {offlineSecurity.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}{profile.isDefault ? ' · default' : ''}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs font-normal text-muted">
              Manage offline profiles on the Deployment Security page.
            </span>
          </label>
          <p className="text-xs leading-relaxed text-muted">
            Bundle: <b>{selClasses.length}</b> classes · <b>{selExams.length}</b> exams · <b>{selSubjects.length === 0 ? 'all' : selSubjects.length}</b> subjects.
            The host app downloads it by code and serves pupils over LAN.
          </p>
          {liveCode && (
            <p role="status" className="border border-lime-accent bg-brand-50 p-4 text-sm">
              <span className="font-extrabold text-brand-800">Live! Enter this code in the host app:</span>
              <span className="mt-1 block font-mono text-base font-bold">{liveCode.code}</span>
            </p>
          )}
          {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setOfflineOpen(false)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Close
            </button>
            <button type="button" disabled={busy || selExams.length === 0} onClick={() => deployOffline(false)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold hover:border-brand-500 hover:text-brand-700 disabled:opacity-60">
              {busy ? '…' : 'Save draft'}
            </button>
            <button type="button" disabled={busy || selExams.length === 0} onClick={() => deployOffline(true)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              <Plus aria-hidden="true" size={15} className="mr-1" /> {busy ? '…' : 'Start'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={gearFor !== null} onClose={() => setGearFor(null)} title={`Subjects — ${gearFor?.code ?? ''}`}>
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-muted">
            Tick the subjects this deployment serves. <b>Untick everything for all subjects.</b>
          </p>
          <div className="grid max-h-64 gap-1.5 overflow-y-auto">
            {gearOptions.map((s) => (
              <label key={s.id} className={checkRow}>
                <input type="checkbox" checked={gearSubjects.includes(s.id)} onChange={() => setGearSubjects((prev) => toggle(prev, s.id))} className="h-4 w-4 accent-brand-700" />
                <span className="font-semibold">{s.name}</span>
                {s.code && <span className="ml-auto text-xs text-muted">{s.code}</span>}
              </label>
            ))}
            {gearOptions.length === 0 && <p className="text-xs text-muted">No subjects linked to this deployment's exams.</p>}
          </div>
          {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setGearFor(null)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={saveGear} className="min-h-11 flex-1 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              {busy ? 'Saving…' : 'Save subjects'}
            </button>
          </div>
        </div>
      </Modal>
      <Modal open={securityFor !== null} onClose={() => setSecurityFor(null)} title={`Security profile — ${securityFor?.code ?? ''}`}>
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-muted">
            Choose a {securityFor?.mode === 'OFFLINE' ? 'offline' : 'online'} security profile for this deployment.
            <b> Leave it blank to use default protections.</b>
          </p>
          <label className="block text-sm font-semibold">Profile
            <select
              value={assignSecurityId}
              onChange={(e) => setAssignSecurityId(e.target.value)}
              className="mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm"
            >
              <option value="">— No security profile —</option>
              {(securityFor?.mode === 'OFFLINE' ? offlineSecurity : onlineSecurity).map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}{profile.isDefault ? ' · default' : ''}
                </option>
              ))}
            </select>
          </label>
          {assignSecurityId && (
            <p className="border border-line bg-cream px-4 py-3 text-xs leading-relaxed text-muted">
              {(() => {
                const profile = [...onlineSecurity, ...offlineSecurity].find((row) => row.id === assignSecurityId);
                if (!profile) return 'Profile selected.';
                const assignedCount = profile.deployments?.length ?? 0;
                return `"${profile.name}" currently protects ${assignedCount} deployment${assignedCount === 1 ? '' : 's'}.`;
              })()}
            </p>
          )}
          {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setSecurityFor(null)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={saveSecurity} className="min-h-11 flex-1 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              {busy ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={onlineGearFor !== null} onClose={() => setOnlineGearFor(null)} title={`Online settings — ${onlineGearFor?.code ?? ''}`}>
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-muted">
            Settings can only be changed while the deployment is a <b>draft</b>. Once it starts, the served questions and timer are locked for every pupil.
          </p>
          <div className="rounded border border-line bg-cream px-4 py-3 text-sm">
            <p className="font-semibold">{classNameOf(onlineGearClassId)}</p>
            <p className="text-xs text-muted">{onlineGearFor?.exam?.exam_name ?? 'Exam'} · {onlineGearFor?.exam?.minutes ?? '—'} minutes</p>
          </div>
          <div>
            <p className="text-sm font-semibold">
              Subjects <span className="font-normal text-muted">(leave all unticked = every subject)</span>
            </p>
            {onlineGearSubjectOptions.length === 0 ? (
              <p className="mt-2 text-xs text-muted">No subjects linked to this exam.</p>
            ) : (
              <div className="mt-2 grid max-h-44 gap-1.5 overflow-y-auto">
                {onlineGearSubjectOptions.map((subject) => (
                  <label key={subject.id} className={checkRow}>
                    <input
                      type="checkbox"
                      checked={onlineGearSubjects.includes(subject.id)}
                      onChange={() => setOnlineGearSubjects((prev) =>
                        prev.includes(subject.id) ? prev.filter((id) => id !== subject.id) : [...prev, subject.id],
                      )}
                      className="h-4 w-4 accent-brand-700"
                    />
                    <span className="font-semibold">{subject.name}</span>
                    {subject.code && <span className="ml-auto text-xs text-muted">{subject.code}</span>}
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="rounded border border-line p-3">
            <OnlineSettingsFields
              settings={onlineGearSettings}
              subjects={onlineGearVisibleSubjects}
              onChange={(patch) => setOnlineGearSettings((prev) => ({ ...prev, ...patch }))}
            />
          </div>
          {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setOnlineGearFor(null)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={saveOnlineGear} className="min-h-11 flex-1 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              {busy ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
