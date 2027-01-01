import type { FillBlankConfig, MultiSelectConfig, QuestionFormat } from './types';

export const FORMAT_OPTIONS: Array<{ value: QuestionFormat; label: string; broad: 'Objective' | 'Theory' | 'Practical' }> = [
  { value: 'MCQ_SINGLE', label: 'Multiple choice (one answer)', broad: 'Objective' },
  { value: 'MCQ_MULTIPLE', label: 'Multiple choice (multiple answers)', broad: 'Objective' },
  { value: 'FILL_BLANK', label: 'Fill in the gaps', broad: 'Objective' },
  { value: 'THEORY', label: 'Theory', broad: 'Theory' },
  { value: 'PRACTICAL', label: 'Practical', broad: 'Practical' },
];

export const formatLabel = (value?: unknown): string => {
  const raw = String(value ?? '').toUpperCase();
  const found = FORMAT_OPTIONS.find((option) => option.value === raw);
  if (found) return found.label;
  if (raw === 'OBJECTIVE') return 'Multiple choice (one answer)';
  if (raw === 'THEORY') return 'Theory';
  if (raw === 'PRACTICAL') return 'Practical';
  return 'Multiple choice (one answer)';
};

export const getQuestionFormat = (question: any): QuestionFormat => {
  const raw = String(question?.questionFormat ?? '').toUpperCase();
  if (raw === 'MCQ_SINGLE' || raw === 'MCQ_MULTIPLE' || raw === 'FILL_BLANK' || raw === 'THEORY' || raw === 'PRACTICAL') {
    return raw;
  }
  const type = String(question?.questionType ?? '').toUpperCase();
  if (type === 'THEORY') return 'THEORY';
  if (type === 'PRACTICAL') return 'PRACTICAL';
  return 'MCQ_SINGLE';
};

export const isAutoQuestion = (question: any) => {
  const format = getQuestionFormat(question);
  return format !== 'THEORY' && format !== 'PRACTICAL';
};

export const extractBlankIds = (markdown?: string | null): string[] => {
  const ids = new Set<string>();
  for (const match of String(markdown ?? '').matchAll(/\[\[blank:(\d+)\]\]/g)) {
    ids.add(String(Number(match[1])));
  }
  return Array.from(ids).sort((a, b) => Number(a) - Number(b));
};

export const countBlanks = (markdown?: string | null) => extractBlankIds(markdown).length;

export const isAnsweredValue = (question: any, value: unknown): boolean => {
  const format = getQuestionFormat(question);
  if (format === 'FILL_BLANK') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    return Object.values(value as Record<string, unknown>).some((entry) => String(entry ?? '').trim().length > 0);
  }
  if (format === 'MCQ_MULTIPLE') return Array.isArray(value) && value.length > 0;
  if (format === 'THEORY' || format === 'PRACTICAL') return String(value ?? '').trim().length > 0;
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
};

const normalizeText = (value: unknown, ignoreCase = true) => {
  let text = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (ignoreCase) text = text.toLowerCase();
  return text;
};

export const isQuestionCorrect = (question: any, rawValue: unknown): boolean => {
  const format = getQuestionFormat(question);
  if (format === 'THEORY' || format === 'PRACTICAL') return false;
  if (format === 'FILL_BLANK') {
    const config = (question?.answerConfig ?? {}) as FillBlankConfig;
    const blanks = Array.isArray(config.blanks) ? config.blanks : [];
    if (blanks.length === 0) return false;
    const answers = rawValue && typeof rawValue === 'object' && !Array.isArray(rawValue) ? (rawValue as Record<string, unknown>) : {};
    return blanks.every((blank) => {
      const value = String(answers[blank.id] ?? answers[Number(blank.id) as any] ?? '').trim();
      if (!value) return false;
      if (blank.numeric) {
        const num = Number(value.replace(/,/g, ''));
        if (!Number.isFinite(num)) return false;
        return (blank.accepted ?? []).some((accepted) => {
          const target = Number(String(accepted).replace(/,/g, ''));
          return Number.isFinite(target) && Math.abs(num - target) <= (Number(blank.tolerance) || 0) + 1e-9;
        });
      }
      const normalized = normalizeText(value, blank.ignoreCase !== false);
      return (blank.accepted ?? []).some((accepted) => normalizeText(accepted, blank.ignoreCase !== false) === normalized);
    });
  }
  if (format === 'MCQ_MULTIPLE') {
    const config = (question?.answerConfig ?? {}) as MultiSelectConfig;
    const correct = new Set((config.correctIndexes ?? []).map(Number));
    const chosen = new Set((Array.isArray(rawValue) ? rawValue : []).map(Number));
    if (chosen.size === 0 || chosen.size !== correct.size) return false;
    for (const index of chosen) if (!correct.has(index)) return false;
    return true;
  }
  const chosen = Number(rawValue);
  const correct = Number(question?.answer ?? question?.answerIndex);
  return Number.isInteger(chosen) && Number.isInteger(correct) && chosen === correct;
};

export const isCorrectOption = (question: any, optionIndex: number): boolean => {
  const format = getQuestionFormat(question);
  if (format === 'MCQ_MULTIPLE') {
    const config = (question?.answerConfig ?? {}) as MultiSelectConfig;
    return (config.correctIndexes ?? []).map(Number).includes(optionIndex);
  }
  if (format === 'MCQ_SINGLE') {
    return Number(question?.answer ?? question?.answerIndex) === optionIndex;
  }
  return false;
};

export const parseAcceptedInput = (value: string): string[] =>
  value
    .split(/\r?\n|\s*\|\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
