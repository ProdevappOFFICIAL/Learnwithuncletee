export interface CbtDraftSubject {
  subjectSlug: string;
  subjectName: string;
  subjectIcon?: string | null;
  count: number;
}

export interface CbtDraft {
  mode: 'CUSTOM' | 'PRESET';
  examTypeSlug: string;
  subjects: CbtDraftSubject[];
  durationMins: number;
  examSchoolId?: string;
  years: string[];
  yearStrategy: 'RANDOM' | 'BALANCED' | 'LATEST';
  maxPerYear: string;
  difficulty: string;
  topic: string;
}

const keyFor = (scope: string) => `lwu_elearn_cbt_draft_v2_${scope}`;

export const draftScope = (mode: 'CUSTOM' | 'PRESET', examTypeSlug = '') =>
  mode === 'CUSTOM' ? 'custom' : `preset_${examTypeSlug}`;

export const readCbtDraft = (scope: string): CbtDraft | null => {
  try {
    const raw = sessionStorage.getItem(keyFor(scope));
    return raw ? (JSON.parse(raw) as CbtDraft) : null;
  } catch {
    return null;
  }
};

export const writeCbtDraft = (scope: string, draft: CbtDraft) => {
  try {
    sessionStorage.setItem(keyFor(scope), JSON.stringify(draft));
  } catch {
    /* ignore */
  }
};

export const clearCbtDraft = (scope: string) => {
  try {
    sessionStorage.removeItem(keyFor(scope));
  } catch {
    /* ignore */
  }
};
