// Gamification rules. Pure functions only, so they're easy to test.
// State lives in the browser (localStorage); see lib/storage.ts.

export const MIN_EARNING_LENGTH = 15;
export const DAILY_EARNING_CAP = 20;
export const POINTS_PER_MESSAGE = 10;
export const CHECK_IN_BONUS = 20;
export const STREAK_BONUS_PER_DAY = 5;
export const STREAK_BONUS_MAX_DAYS = 7;
export const LEVEL_STEP = 50;

export type Progress = {
  points: number;
  streak: number;
  /** Local day (YYYY-MM-DD) of the last earning message. */
  lastActiveDay: string | null;
  /** Earning messages on `lastActiveDay`. */
  earnedToday: number;
  /** Normalised text of the last message, to ignore repeats. */
  lastMessage: string | null;
  /** Active days, oldest first, at most 14. */
  activeDays: string[];
  /** Check-in days per week the user aims for, 1–7. */
  weeklyTarget: number;
};

export const INITIAL_PROGRESS: Progress = {
  points: 0,
  streak: 0,
  lastActiveDay: null,
  earnedToday: 0,
  lastMessage: null,
  activeDays: [],
  weeklyTarget: 3,
};

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function normalise(message: string): string {
  return message.trim().toLowerCase().replace(/\s+/g, " ");
}

export type AwardResult = {
  state: Progress;
  gained: number;
  leveledUp: boolean;
};

/**
 * Apply the points for one message that got a successful coach reply.
 * `suggested` marks a tapped follow-up chip: the app offered it, so it earns
 * points even though it is short. Repeats and the daily cap still apply.
 */
export function award(
  state: Progress,
  message: string,
  now: Date,
  { suggested = false }: { suggested?: boolean } = {},
): AwardResult {
  const text = normalise(message);
  const today = dayKey(now);
  const earnedToday = state.lastActiveDay === today ? state.earnedToday : 0;

  const tooShort = !suggested && text.length < MIN_EARNING_LENGTH;
  const repeat = text === state.lastMessage;
  const capped = earnedToday >= DAILY_EARNING_CAP;

  if (tooShort || repeat || capped) {
    return { state: { ...state, lastMessage: text }, gained: 0, leveledUp: false };
  }

  let gained = POINTS_PER_MESSAGE;
  let { streak, activeDays } = state;

  if (state.lastActiveDay !== today) {
    streak = state.lastActiveDay === dayKey(addDays(now, -1)) ? streak + 1 : 1;
    gained += CHECK_IN_BONUS + STREAK_BONUS_PER_DAY * Math.min(streak, STREAK_BONUS_MAX_DAYS);
    activeDays = [...activeDays, today].slice(-14);
  }

  const points = state.points + gained;
  return {
    state: {
      ...state,
      points,
      streak,
      lastActiveDay: today,
      earnedToday: earnedToday + 1,
      lastMessage: text,
      activeDays,
    },
    gained,
    leveledUp: levelInfo(points).level > levelInfo(state.points).level,
  };
}

export type LevelInfo = {
  level: number;
  /** Points earned inside the current level. */
  intoLevel: number;
  /** Points the current level takes to finish. */
  needed: number;
};

/** Level n → n+1 costs LEVEL_STEP × n points: 50, 100, 150, … */
export function levelInfo(points: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, Math.floor(points));
  while (remaining >= LEVEL_STEP * level) {
    remaining -= LEVEL_STEP * level;
    level += 1;
  }
  return { level, intoLevel: remaining, needed: LEVEL_STEP * level };
}

/** Streak as the user sees it: 0 once a whole day was missed. */
export function currentStreak(state: Progress, now: Date): number {
  const today = dayKey(now);
  const yesterday = dayKey(addDays(now, -1));
  return state.lastActiveDay === today || state.lastActiveDay === yesterday ? state.streak : 0;
}

export function checkedInToday(state: Progress, now: Date): boolean {
  return state.lastActiveDay === dayKey(now);
}

export function capReached(state: Progress, now: Date): boolean {
  return checkedInToday(state, now) && state.earnedToday >= DAILY_EARNING_CAP;
}

/** Active days in the current Monday-to-Sunday week. */
export function weekProgress(state: Progress, now: Date): { done: number; target: number } {
  const monday = dayKey(addDays(now, -((now.getDay() + 6) % 7)));
  const today = dayKey(now);
  const done = new Set(state.activeDays.filter((d) => d >= monday && d <= today)).size;
  return { done, target: state.weeklyTarget };
}

export function withWeeklyTarget(state: Progress, target: number): Progress {
  return { ...state, weeklyTarget: Math.min(7, Math.max(1, Math.round(target))) };
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Turn whatever was in storage into a valid Progress, or null. */
export function parseProgress(value: unknown): Progress | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const num = (x: unknown, fallback: number) =>
    typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : fallback;

  return withWeeklyTarget(
    {
      points: num(v.points, 0),
      streak: num(v.streak, 0),
      lastActiveDay:
        typeof v.lastActiveDay === "string" && DAY_PATTERN.test(v.lastActiveDay) ? v.lastActiveDay : null,
      earnedToday: num(v.earnedToday, 0),
      lastMessage: typeof v.lastMessage === "string" ? v.lastMessage : null,
      activeDays: Array.isArray(v.activeDays)
        ? v.activeDays.filter((d): d is string => typeof d === "string" && DAY_PATTERN.test(d)).slice(-14)
        : [],
      weeklyTarget: num(v.weeklyTarget, INITIAL_PROGRESS.weeklyTarget),
    },
    num(v.weeklyTarget, INITIAL_PROGRESS.weeklyTarget),
  );
}
