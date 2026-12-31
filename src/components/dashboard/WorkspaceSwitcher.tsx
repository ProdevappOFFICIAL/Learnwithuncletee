import { Link } from 'react-router-dom';
import { GraduationCap, School } from 'lucide-react';
import { ROUTES } from '@/routes/paths';

/**
 * School ⇄ Elearn workspace toggle. Rendered in the school admin sidebar and
 * in the Elearn console sidebar. Compact mode renders a single icon button for
 * the collapsed desktop sidebar.
 */
export const WorkspaceSwitcher = ({
  current,
  compact = false,
  showSchool = true,
  className = '',
}: {
  current: 'school' | 'elearn';
  compact?: boolean;
  /** Native Elearn staff have no school workspace — hide the School option. */
  showSchool?: boolean;
  className?: string;
}) => {
  if (compact) {
    const target = current === 'school' ? ROUTES.elearnConsole : ROUTES.adminDashboard;
    const label = current === 'school' ? 'Switch to Elearn console' : 'Switch to School admin';
    return (
      <Link
        to={showSchool || current === 'school' ? target : ROUTES.elearnConsole}
        title={label}
        aria-label={label}
        className={`mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-lime-300 transition hover:bg-white/[0.12] ${className}`}
      >
        {current === 'school' ? (
          <GraduationCap size={17} aria-hidden="true" />
        ) : (
          <School size={17} aria-hidden="true" />
        )}
      </Link>
    );
  }

  const base =
    'inline-flex min-h-8 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-extrabold transition';
  return (
    <div
      className={`flex items-center gap-1 rounded-xl border border-white/10 bg-black/20 p-1 ${className}`}
      role="tablist"
      aria-label="Workspace"
    >
      {showSchool && (
        <Link
          to={ROUTES.adminDashboard}
          role="tab"
          aria-selected={current === 'school'}
          className={`${base} ${
            current === 'school'
              ? 'bg-lime-accent text-brand-900 shadow-sm'
              : 'text-white/65 hover:bg-white/10 hover:text-white'
          }`}
        >
          <School size={13} aria-hidden="true" /> School
        </Link>
      )}
      {current === 'school' ? (
        <Link
          to={ROUTES.elearnConsole}
          role="tab"
          aria-selected={false}
          className={`${base} text-white/65 hover:bg-white/10 hover:text-white`}
        >
          <GraduationCap size={13} aria-hidden="true" /> Elearn
        </Link>
      ) : (
        <span
          role="tab"
          aria-selected="true"
          className={`${base} bg-lime-accent text-brand-900 shadow-sm`}
        >
          <GraduationCap size={13} aria-hidden="true" /> Elearn
        </span>
      )}
    </div>
  );
};
