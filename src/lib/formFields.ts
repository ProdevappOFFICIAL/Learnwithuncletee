export const ACCEPT_OPTIONS = [
  { value: 'pdf', label: 'PDF', accept: '.pdf' },
  { value: 'docx', label: 'DOCX', accept: '.docx' },
  { value: 'png', label: 'PNG', accept: 'image/png' },
  { value: 'jpeg', label: 'JPEG', accept: 'image/jpeg' },
] as const;

export const acceptAttr = (accept: string[]) =>
  accept.length === 0
    ? undefined
    : accept.map((a) => ACCEPT_OPTIONS.find((o) => o.value === a)?.accept ?? a).join(',');
