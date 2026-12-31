import { useMemo, useState } from 'react';
import { ElearnLink as Link } from '@/elearning/host';
import { ArrowRight, Flame, Info, Medal, RefreshCw, Target, Trophy } from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import { ElearnIcon, leaderboardIconKey } from '../icons';
import type { ElearnBootstrap, LeaderboardEntry } from '../types';
import { EmptyState, LeaderboardTable, PageIntro, Ring } from '../components/ElearningBits';
import { useElearning } from '../state';
import { useElearnLearner } from '../auth/ElearnAuthContext';

export const LeaderboardPage = () => {
  const { user } = useElearnLearner();
  const { results, completedLessons } = useElearning();
  const { data: entries = [], isPending, isError, refetch } = useElearnPublic<LeaderboardEntry[]>(
    elearnKeys.leaderboard,
    '/leaderboard',
  );
  const { data: bootstrap } = useElearnPublic<ElearnBootstrap>(elearnKeys.bootstrap, '/bootstrap');
  const [classFilter, setClassFilter] = useState('All');
  const classes = bootstrap?.classes ?? [];

  const filtered = useMemo(() => {
    if (classFilter === 'All') return entries;
    const label = classes.find((item) => item.slug === classFilter)?.name ?? classFilter;
    return entries.filter((entry) => entry.className.startsWith(label));
  }, [entries, classFilter, classes]);

  const podium = filtered.slice(0, 3);
  const rest = filtered.slice(3);

  const averageScore = results.length
    ? Math.round(results.reduce((sum, item) => sum + item.percent, 0) / results.length)
    : 0;
  const yourXp =
    results.reduce((sum, item) => sum + item.score * 25 + (item.percent >= 70 ? 50 : 0), 0) +
    completedLessons.length * 20;

  return (
    <div>
      <PageIntro
        eyebrow="Leaderboard"
        title="Top learners this week"
        description="Celebrate consistency! XP is awarded by the Elearn server for every correct CBT answer and completed lesson — no manual edits."
      >
        <Link to="/elearning/practice" className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700">
          Climb the board <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </PageIntro>

      <div className="mb-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter leaderboard by class">
        <button
          type="button"
          role="tab"
          aria-selected={classFilter === 'All'}
          onClick={() => setClassFilter('All')}
          className={`min-h-9 rounded px-3.5 text-xs font-extrabold transition ${classFilter === 'All' ? 'bg-brand-900 text-white' : 'border border-line bg-white text-muted hover:text-brand-800'}`}
        >
          All classes
        </button>
        {classes.map((item) => (
          <button
            key={item.slug}
            type="button"
            role="tab"
            aria-selected={classFilter === item.slug}
            onClick={() => setClassFilter(item.slug)}
            className={`min-h-9 rounded px-3.5 text-xs font-extrabold transition ${classFilter === item.slug ? 'bg-brand-900 text-white' : 'border border-line bg-white text-muted hover:text-brand-800'}`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="h-64 animate-pulse rounded border border-line bg-white" />
      ) : isError ? (
        <EmptyState icon="wifi-off" title="Could not load the leaderboard" message="Check your connection and try again.">
          <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState icon="trophy" title="No rankings for this class yet" message="Be the first to earn XP for this class by completing a CBT or lesson." />
      ) : (
        <>
          <section className="mb-5 grid gap-3 sm:grid-cols-3 sm:items-end" aria-label="Top three learners">
            {[podium[1], podium[0], podium[2]].map((entry, slotIndex) => {
              if (!entry) return <div key={slotIndex} className="hidden sm:block" />;
              const rank = filtered.indexOf(entry) + 1;
              const isFirst = rank === 1;
              return (
                <div key={entry.name} className={`relative overflow-hidden rounded border bg-white p-5 text-center ${isFirst ? 'border-amber-300 shadow-[0_18px_40px_-24px_rgba(217,119,6,.55)] sm:-mt-3' : 'border-line'}`}>
                  <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-br opacity-15 ${entry.tone}`} />
                  <div className="relative">
                    <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br text-base font-extrabold text-white ${entry.tone}`}>
                      {entry.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                    </span>
                    <span className={`mt-2 inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${isFirst ? 'bg-amber-100 text-amber-800' : 'bg-cream text-muted'}`}>
                      {isFirst ? (<><Trophy size={11} aria-hidden="true" /> 1st place</>) : rank === 2 ? (<><Medal size={11} aria-hidden="true" /> 2nd place</>) : (<><Medal size={11} aria-hidden="true" /> 3rd place</>)}
                    </span>
                    <h2 className="mt-2 flex items-center justify-center gap-1.5 truncate text-sm font-extrabold text-ink">
                      {entry.name}
                      <ElearnIcon name={leaderboardIconKey(rank - 1)} size={15} className="text-brand-600" />
                    </h2>
                    <p className="text-[11px] font-semibold text-muted">{entry.className}</p>
                    <p className="mt-2 font-display text-2xl font-extrabold text-brand-800">
                      {entry.xp.toLocaleString()} <span className="text-[10px] font-extrabold uppercase tracking-wide text-muted">XP</span>
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-muted">
                      <Flame size={11} className="text-orange-500" aria-hidden="true" /> {entry.streak} day streak · {entry.accuracy}% accuracy
                    </p>
                  </div>
                </div>
              );
            })}
          </section>
          {rest.length > 0 && <LeaderboardTable entries={rest} highlight={user?.name} rankOffset={3} />}
        </>
      )}

      <section className="mt-8 grid gap-4 rounded border border-line bg-white p-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex justify-center sm:justify-start">
          <Ring value={averageScore} size={92} stroke={8} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-700">Your progress</p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-ink">
            {user ? `Keep going, ${user.name.split(' ')[0]}!` : 'Your leaderboard spot starts with one CBT'}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'Your XP', value: yourXp.toLocaleString(), icon: Trophy },
              { label: 'CBTs taken', value: String(results.length), icon: Target },
              { label: 'Avg. score', value: `${averageScore}%`, icon: Flame },
              { label: 'Lessons done', value: String(completedLessons.length), icon: Medal },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded bg-white px-3 py-2.5">
                  <p className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wide text-muted">
                    <Icon size={11} aria-hidden="true" /> {item.label}
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-brand-900">{item.value}</p>
                </div>
              );
            })}
          </div>
          {!user && (
            <Link to="/elearning/login" className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700">
              Sign in to save your XP <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <Info size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
        Live Elearn leaderboard computed from saved CBT attempts and completed lessons. XP shown here is calculated from the progress synced to your Elearn account (or this device for guests).
      </p>
    </div>
  );
};
