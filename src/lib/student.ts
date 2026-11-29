/**
 * Admission/staff code formatting.
 *
 * Older accounts stored `admission number | password` in `studentCode` (and
 * `staffCode`), which leaked onto report cards, ID cards and the student
 * directory. Display helpers strip the legacy suffix before rendering.
 */
export const admissionNumberOnly = (value: unknown): string => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  return raw.split('|')[0].trim();
};

export const staffCodeOnly = admissionNumberOnly;
