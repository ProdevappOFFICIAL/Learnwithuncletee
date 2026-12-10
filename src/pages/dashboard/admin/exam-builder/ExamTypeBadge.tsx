import { Pill } from '@/components/dashboard/DashboardUI';
import type { ExamType } from '@/data/dashboard';

export const EXAM_TYPE_OPTIONS: Array<{ value: ExamType; label: string }> = [
  { value: 'CBT1', label: 'CBT 1' },
  { value: 'CBT2', label: 'CBT 2' },
  { value: 'EXAM', label: 'Exam' },
  { value: 'TEST', label: 'Test' },
  { value: 'OTHER', label: 'Other' },
];

const TONES: Record<string, 'sky' | 'violet' | 'amber' | 'emerald' | 'rose'> = {
  CBT1: 'sky',
  CBT2: 'violet',
  EXAM: 'emerald',
  TEST: 'amber',
  OTHER: 'rose',
};

export const examTypeLabel = (type?: string | null) => {
  if (!type) return '';
  return EXAM_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type.replace(/_/g, ' ');
};

export const ExamTypeBadge = ({ type }: { type?: string | null }) => {
  if (!type) return null;
  return <Pill tone={TONES[type] ?? 'rose'}>{examTypeLabel(type)}</Pill>;
};

/** Normalise an API value into an ExamType the select can bind to. */
export const toExamType = (value?: string | null): ExamType | '' => {
  if (!value) return '';
  return EXAM_TYPE_OPTIONS.some((option) => option.value === value) ? (value as ExamType) : '';
};

export const examClassIds = (exam: {
  classId?: string | null;
  offerings?: Array<{ classId?: string | null }> | null;
}) => {
  const ids = new Set<string>();
  if (exam.classId) ids.add(exam.classId);
  for (const offering of exam.offerings ?? []) {
    if (offering.classId) ids.add(offering.classId);
  }
  return [...ids];
};
