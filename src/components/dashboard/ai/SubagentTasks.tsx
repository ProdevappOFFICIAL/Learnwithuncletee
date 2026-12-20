import { CheckCircle2, Loader2, Sparkles, XCircle } from 'lucide-react';
import type { AiTask } from '@/lib/aiChat';
import { formatDuration } from './toolMeta';

const kindLabel: Record<string, string> = {
  outline: 'Planner',
  section: 'Writer',
  verification: 'Reviewer',
  repair: 'Editor',
  assembly: 'Designer',
};

export const SubagentTasks = ({ tasks, notices }: { tasks: AiTask[]; notices?: string[] }) => {
  const list = tasks ?? [];
  const notes = notices ?? [];
  if (!list.length && !notes.length) return null;
  const done = list.filter((task) => task.status === 'done').length;
  const failed = list.filter((task) => task.status === 'error').length;

  return (
    <div className="space-y-2">
      {notes.length > 0 && (
        <div className="space-y-1">
          {notes.map((note) => (
            <p
              key={note}
              className="rounded border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] font-semibold leading-relaxed text-amber-900"
            >
              {note}
            </p>
          ))}
        </div>
      )}
      {list.length > 0 && (
        <div className="rounded border border-line bg-white p-3">
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            <Sparkles size={12} aria-hidden="true" className="text-brand-600" />
            Specialist team
            <span className="ml-auto font-semibold normal-case tracking-normal text-muted/80">
              {done}/{list.length} done{failed ? ` · ${failed} failed` : ''}
            </span>
          </p>
          <ul className="mt-2.5 space-y-1.5">
            {list.map((task) => (
              <li key={task.id} className="flex items-start gap-2.5 text-xs">
                <span className="mt-0.5 shrink-0">
                  {task.status === 'running' ? (
                    <Loader2 size={14} aria-hidden="true" className="animate-spin text-brand-600" />
                  ) : task.status === 'error' ? (
                    <XCircle size={14} aria-hidden="true" className="text-rose-600" />
                  ) : (
                    <CheckCircle2 size={14} aria-hidden="true" className="text-emerald-600" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-brand-700">
                      {kindLabel[task.kind] ?? task.kind}
                    </span>
                    <span className={`font-semibold ${task.status === 'error' ? 'text-rose-800' : 'text-ink'}`}>
                      {task.label}
                    </span>
                    {typeof task.index === 'number' && task.total ? (
                      <span className="text-[10px] font-semibold text-muted/70">
                        {task.index}/{task.total}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-muted">
                    {task.status === 'running' && <span>Working…</span>}
                    {task.detail && <span className="break-words">{task.detail}</span>}
                    {task.durationMs !== undefined && task.status !== 'running' && (
                      <span className="text-muted/70">{formatDuration(task.durationMs)}</span>
                    )}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
