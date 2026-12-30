import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Info, Medal, Target, Trophy } from 'lucide-react';
import { CLASSES, LEADERBOARD } from '../data/mock';
import { EmptyState, LeaderboardTable, PageIntro, Ring } from '../components/ElearningBits';
import { useElearning } from '../state';
import { useAuth } from '@/context/AuthContext';

export const LeaderboardPage = () => {
  const { user } = useAuth();
  const { results, completedLessons } = useElearning();
  const [classFilter, setClassFilter] = useState('All');

  const entries = useMemo(
    () =>
      LEADERBOARD.filter((entry) => {
        if (classFilter === 'All') return true;
        const classItem = CLASSES.find((item) => item.slug === classFilter);
        const label = classItem?.name ?? classFilter;
        return entry.className.startsWith(label);
      }),
    [classFilter],
  );

  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);

  const averageScore = results.length
    ? Math.round(results.reduce((sum, item) => sum + item.percent, 0) / results.length)
    : 0;
  const yourXp = results.reduce(
    (sum, item) => sum + item.score * 25 + (item.percent >= 70 ? 50 : 0),
    0,
  ) + completedLessons.length * 20;

  return (
    <div>
      <PageIntro
        eyebrow="Leaderboard"
        title="Top learners this week"
        description="Celebrate consistency! Earn XP for every correct CBT answer (25 XP), a 50 XP bonus for scoring 70% or more, and 20 XP for each lesson completed."
      >
        <Link
          to="/elearning/practice"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700"
        >
          Climb the board <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </PageIntro>

      <div className="mb-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter leaderboard by class">
        <button
          type="button"
          role="tab"
          aria-selected={classFilter === 'All'}
          onClick={() => setClassFilter('All')}
          className={`min-h-9 rounded-full px-3.5 text-xs font-extrabold transition ${
            classFilter === 'All'
              ? 'bg-emerald-900 text-white'
              : 'border border-line bg-white text-muted hover:text-emerald-800'
          }`}
        >
          All classes
        </button>
        {CLASSES.map((item) => (
          <button
            key={item.slug}
            type="button"
            role="tab"
            aria-selected={classFilter === item.slug}
            onClick={() => setClassFilter(item.slug)}
            className={`min-h-9 rounded-full px-3.5 text-xs font-extrabold transition ${
              classFilter === item.slug
                ? 'bg-emerald-900 text-white'
                : 'border border-line bg-white text-muted hover:text-emerald-800'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <EmptyState
          emoji="🏆"
          title="No rankings for this class yet"
          message="Be the first to earn XP for this class by completing a CBT or lesson."
        />
      ) : (
        <>
          {/* Podium */}
          <section className="mb-5 grid gap-3 sm:grid-cols-3 sm:items-end" aria-label="Top three learners">
            {[podium[1], podium[0], podium[2]].map((entry, slotIndex) => {
              if (!entry) return <div key={slotIndex} className="hidden sm:block" />;
              const rank = entries.indexOf(entry) + 1;
              const isFirst = rank === 1;
              return (
                <div
                  key={entry.name}
                  className={`relative overflow-hidden rounded-3xl border bg-white p-5 text-center ${
                    isFirst
                      ? 'border-amber-300 shadow-[0_18px_40px_-24px_rgba(217,119,6,.55)] sm:-mt-3'
                      : 'border-line'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-br opacity-15 ${entry.tone}`}
                  />
                  <div className="relative">
                    <span
                      className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br text-base font-extrabold text-white ${entry.tone}`}
                    >
                      {entry.name
                        .split(' ')
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join('')}
                    </span>
                    <span
                      className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                        isFirst
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-cream text-muted'
                      }`}
                    >
                      {isFirst ? (
                        <>
                          <Trophy size={11} aria-hidden="true" /> 1st place
                        </>
                      ) : rank === 2 ? (
                        <>
                          <Medal size={11} aria-hidden="true" /> 2nd place
                        </>
                      ) : (
                        <>
                          <Medal size={11} aria-hidden="true" /> 3rd place
                        </>
                      )}
                    </span>
                    <h2 className="mt-2 truncate text-sm font-extrabold text-ink">
                      {entry.name} {entry.badge}
                    </h2>
                    <p className="text-[11px] font-semibold text-muted">{entry.className}</p>
                    <p className="mt-2 font-display text-2xl font-extrabold text-emerald-800">
                      {entry.xp.toLocaleString()}{' '}
                      <span className="text-[10px] font-extrabold uppercase tracking-wide text-muted">
                        XP
                      </span>
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-muted">
                      <Flame size={11} className="text-orange-500" aria-hidden="true" />
                      {entry.streak} day streak · {entry.accuracy}% accuracy
                    </p>
                  </div>
                </div>
              );
            })}
          </section>

          {rest.length > 0 && <LeaderboardTable entries={rest} highlight={user?.user_name} />}
        </>
      )}

      {/* Your progress */}
      <section className="mt-8 grid gap-4 rounded-3xl border border-line bg-white p-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex justify-center sm:justify-start">
          <Ring value={averageScore} size={92} stroke={8} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-700">
            Your progress
          </p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-ink">
            {user ? `Keep going, ${user.user_name.split(' ')[0]}!` : 'Your leaderboard spot starts with one CBT'}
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
                <div key={item.label} className="rounded-2xl bg-[#f7faf8] px-3 py-2.5">
                  <p className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wide text-muted">
                    <Icon size={11} aria-hidden="true" /> {item.label}
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-emerald-950">{item.value}</p>
                </div>
              );
            })}
          </div>
          {results.length === 0 && (
            <Link
              to="/elearning/practice"
              className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700"
            >
              Take your first CBT <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <Info size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
        Preview leaderboard with sample pupils. Your XP is calculated from the lessons and CBTs saved
        on this device; live class rankings arrive when Elearning accounts go live.
      </p>
    </div>
  );
};
