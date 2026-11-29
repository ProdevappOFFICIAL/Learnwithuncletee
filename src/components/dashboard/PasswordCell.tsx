import { useState } from 'react';
import { Copy, Eye, EyeOff } from 'lucide-react';

/**
 * Admin-only password reveal/copy control. Defaults to visible because these
 * tables are only reachable by school administrators.
 */
export const PasswordCell = ({ value }: { value?: string | null }) => {
  const [visible, setVisible] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!value) return <span className="text-xs text-muted">Not set</span>;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable — the value is still visible */
    }
  };

  return (
    <span className="flex items-center gap-1.5">
      <span className="font-mono text-xs">{visible ? value : '••••••••'}</span>
      <button
        type="button"
        onClick={() => setVisible((next) => !next)}
        title={visible ? 'Hide password' : 'Show password'}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="rounded border border-line p-1 hover:border-brand-500 hover:text-brand-700"
      >
        {visible ? <EyeOff size={12} aria-hidden="true" /> : <Eye size={12} aria-hidden="true" />}
      </button>
      <button
        type="button"
        onClick={copy}
        title="Copy password"
        aria-label="Copy password"
        className="rounded border border-line p-1 hover:border-brand-500 hover:text-brand-700"
      >
        <Copy size={12} aria-hidden="true" />
      </button>
      {copied && <span className="text-[10px] font-bold text-emerald-700">Copied</span>}
    </span>
  );
};
