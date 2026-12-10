import type { SavedPlan } from "@/lib/plans";
import {
  CHECK_IN_BONUS,
  DAILY_EARNING_CAP,
  MIN_EARNING_LENGTH,
  POINTS_PER_MESSAGE,
  STREAK_BONUS_MAX_DAYS,
  STREAK_BONUS_PER_DAY,
  capReached,
  checkedInToday,
  currentStreak,
  levelInfo,
  weekProgress,
  type Progress,
} from "@/lib/progress";
import Barbell from "./Barbell";
import SavedPlans from "./SavedPlans";
import WeeklyRing from "./WeeklyRing";

export type Gain = { id: number; amount: number; leveledUp: boolean };

type Props = {
  progress: Progress;
  now: Date;
  gain: Gain | null;
  onTargetChange: (target: number) => void;
  plans: SavedPlan[];
  onRemovePlan: (id: string) => void;
};

const numberFormat = new Intl.NumberFormat();

export default function ProgressPanel({ progress, now, gain, onTargetChange, plans, onRemovePlan }: Props) {
  const { level, intoLevel, needed } = levelInfo(progress.points);
  const toNext = needed - intoLevel;
  const streak = currentStreak(progress, now);
  const today = checkedInToday(progress, now);
  const week = weekProgress(progress, now);

  let streakText: string;
  if (streak === 0) streakText = "Message your coach today to start a streak.";
  else if (today) streakText = `${streak}-day streak`;
  else streakText = `${streak}-day streak. Message your coach today to keep it.`;

  return (
    <div className="flex flex-col gap-7 px-6 py-6">
      <section aria-labelledby="level-heading">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="level-heading" className="font-display text-[2.6rem] font-bold leading-none">
            Level {level}
          </h2>
          <span className="relative text-sm text-steel tabular-nums">
            {gain && (
              <span
                key={gain.id}
                aria-hidden="true"
                className="gain-pop absolute right-0 -top-5 font-bold text-ink"
              >
                +{gain.amount}
              </span>
            )}
            {numberFormat.format(progress.points)} points
          </span>
        </div>

        <Barbell
          level={level}
          fill={intoLevel / needed}
          settle={gain?.leveledUp}
          label={`Level ${level}: ${intoLevel} of ${needed} points toward level ${level + 1}.`}
          className="mt-4 w-full"
        />

        <p className="mt-3 text-sm leading-snug text-steel">
          {capReached(progress, now) ? (
            <>You&apos;ve earned today&apos;s maximum. Points start again tomorrow.</>
          ) : (
            <>
              <span className="font-bold text-ink tabular-nums">{toNext}</span> points to level {level + 1}
            </>
          )}
        </p>

        <p className="sr-only" aria-live="polite">
          {gain
            ? `${gain.amount} points earned.${gain.leveledUp ? ` Level ${level} reached.` : ""}`
            : ""}
        </p>
      </section>

      <section aria-labelledby="week-heading" className="border-t border-chalk-deep pt-6">
        <h2 id="week-heading" className="sr-only">
          This week
        </h2>
        <div className="flex items-center gap-4">
          <WeeklyRing done={Math.min(week.done, week.target)} target={week.target} />
          <div className="min-w-0">
            <p className="font-bold leading-snug">
              {week.done >= week.target
                ? "Weekly goal met"
                : `${week.done} of ${week.target} days this week`}
            </p>
            <p className="mt-0.5 text-sm leading-snug text-steel">{streakText}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span id="target-label" className="text-sm text-steel">
            Weekly goal
          </span>
          <div role="group" aria-labelledby="target-label" className="flex items-center rounded-full ring-1 ring-chalk-deep">
            <StepButton
              label="Fewer days"
              disabled={progress.weeklyTarget <= 1}
              onClick={() => onTargetChange(progress.weeklyTarget - 1)}
            >
              −
            </StepButton>
            <span className="min-w-[4.5rem] text-center text-sm font-bold tabular-nums" aria-live="polite">
              {progress.weeklyTarget} {progress.weeklyTarget === 1 ? "day" : "days"}
            </span>
            <StepButton
              label="More days"
              disabled={progress.weeklyTarget >= 7}
              onClick={() => onTargetChange(progress.weeklyTarget + 1)}
            >
              +
            </StepButton>
          </div>
        </div>
      </section>

      <div className="border-t border-chalk-deep pt-6">
        <SavedPlans plans={plans} onRemove={onRemovePlan} />
      </div>

      <details className="group border-t border-chalk-deep pt-5 text-sm text-steel">
        <summary className="cursor-pointer list-none font-bold text-ink [&::-webkit-details-marker]:hidden">
          <span className="inline-block w-4 transition-transform group-open:rotate-90" aria-hidden="true">
            ›
          </span>
          How points work
        </summary>
        <ul className="mt-2 space-y-1.5 pl-4 leading-snug">
          <li>
            {POINTS_PER_MESSAGE} points for each message of {MIN_EARNING_LENGTH}+ characters, or each tapped
            suggestion, that gets a reply.
          </li>
          <li>
            {CHECK_IN_BONUS} extra for your first message of the day, plus {STREAK_BONUS_PER_DAY} per streak day
            (up to {STREAK_BONUS_MAX_DAYS}).
          </li>
          <li>Up to {DAILY_EARNING_CAP} messages earn points each day.</li>
          <li>Each level takes 50 more points than the last.</li>
          <li>Progress is saved in this browser only.</li>
        </ul>
      </details>
    </div>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="h-8 w-8 rounded-full text-lg leading-none text-ink hover:bg-chalk disabled:text-steel/40 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}
