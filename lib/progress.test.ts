import { describe, expect, it } from "vitest";
import {
  DAILY_EARNING_CAP,
  INITIAL_PROGRESS,
  award,
  capReached,
  currentStreak,
  levelInfo,
  parseProgress,
  weekProgress,
  withWeeklyTarget,
  type Progress,
} from "./progress";

// Wednesday 9 December 2026, local time.
const WED = new Date(2026, 11, 9, 10, 0);
const day = (offset: number, hour = 10) => new Date(2026, 11, 9 + offset, hour, 0);

const msg = (n: number) => `Message number ${n} about my training plan`;

function sendMany(state: Progress, count: number, now: Date, start = 0) {
  let s = state;
  for (let i = 0; i < count; i++) s = award(s, msg(start + i), now).state;
  return s;
}

describe("award", () => {
  it("gives a check-in bonus and a streak bonus for the first message of the day", () => {
    const r = award(INITIAL_PROGRESS, msg(1), WED);
    expect(r.gained).toBe(10 + 20 + 5);
    expect(r.state.streak).toBe(1);
    expect(r.state.activeDays).toEqual(["2026-12-09"]);
  });

  it("gives plain message points after the first message of the day", () => {
    const first = award(INITIAL_PROGRESS, msg(1), WED).state;
    const r = award(first, msg(2), WED);
    expect(r.gained).toBe(10);
    expect(r.state.earnedToday).toBe(2);
  });

  it("ignores short messages", () => {
    const r = award(INITIAL_PROGRESS, "ok thanks", WED);
    expect(r.gained).toBe(0);
    expect(r.state.points).toBe(0);
  });

  it("lets a tapped suggestion earn points even when short", () => {
    const r = award(INITIAL_PROGRESS, "Lose fat", WED, { suggested: true });
    expect(r.gained).toBe(35);
    expect(award(r.state, "Lose fat", WED, { suggested: true }).gained).toBe(0);
  });

  it("ignores a repeat of the previous message, even with different spacing or case", () => {
    const first = award(INITIAL_PROGRESS, msg(1), WED).state;
    const r = award(first, `  ${msg(1).toUpperCase()}  `, WED);
    expect(r.gained).toBe(0);
  });

  it("stops earning after the daily cap and starts again the next day", () => {
    const capped = sendMany(INITIAL_PROGRESS, DAILY_EARNING_CAP, WED);
    expect(capReached(capped, WED)).toBe(true);
    expect(award(capped, msg(999), WED).gained).toBe(0);

    const tomorrow = award(capped, msg(1000), day(1));
    expect(tomorrow.gained).toBeGreaterThan(0);
    expect(tomorrow.state.earnedToday).toBe(1);
  });

  it("continues a streak on consecutive days and caps the streak bonus at 7 days", () => {
    let s = INITIAL_PROGRESS;
    let last = 0;
    for (let i = 0; i < 9; i++) {
      const r = award(s, msg(i), day(i));
      s = r.state;
      last = r.gained;
    }
    expect(s.streak).toBe(9);
    expect(last).toBe(10 + 20 + 5 * 7);
  });

  it("resets the streak after a missed day", () => {
    const s1 = award(INITIAL_PROGRESS, msg(1), day(0)).state;
    const s2 = award(s1, msg(2), day(1)).state;
    expect(s2.streak).toBe(2);
    const s3 = award(s2, msg(3), day(3)).state;
    expect(s3.streak).toBe(1);
  });

  it("reports a level-up when crossing a threshold", () => {
    const s = award(INITIAL_PROGRESS, msg(1), WED).state; // 35
    expect(award(s, msg(2), WED).leveledUp).toBe(false); // 45
    const s2 = award(s, msg(2), WED).state;
    expect(award(s2, msg(3), WED).leveledUp).toBe(true); // 55
  });
});

describe("levelInfo", () => {
  it("costs 50 × level to finish each level", () => {
    expect(levelInfo(0)).toEqual({ level: 1, intoLevel: 0, needed: 50 });
    expect(levelInfo(49)).toEqual({ level: 1, intoLevel: 49, needed: 50 });
    expect(levelInfo(50)).toEqual({ level: 2, intoLevel: 0, needed: 100 });
    expect(levelInfo(150)).toEqual({ level: 3, intoLevel: 0, needed: 150 });
    expect(levelInfo(299)).toEqual({ level: 3, intoLevel: 149, needed: 150 });
  });
});

describe("currentStreak", () => {
  it("shows the streak until a whole day has been missed", () => {
    const s = award(INITIAL_PROGRESS, msg(1), WED).state;
    expect(currentStreak(s, WED)).toBe(1);
    expect(currentStreak(s, day(1))).toBe(1);
    expect(currentStreak(s, day(2))).toBe(0);
  });
});

describe("weekProgress", () => {
  it("counts active days from Monday to today", () => {
    const s = { ...INITIAL_PROGRESS, activeDays: ["2026-12-06", "2026-12-07", "2026-12-09"] }; // Sun, Mon, Wed
    expect(weekProgress(s, WED)).toEqual({ done: 2, target: 3 });
    // Next Monday a new week starts.
    expect(weekProgress(s, day(5)).done).toBe(0);
  });

  it("treats Sunday as the end of the week", () => {
    const s = { ...INITIAL_PROGRESS, activeDays: ["2026-12-07", "2026-12-13"] };
    expect(weekProgress(s, new Date(2026, 11, 13, 22)).done).toBe(2);
  });
});

describe("withWeeklyTarget", () => {
  it("keeps the target between 1 and 7", () => {
    expect(withWeeklyTarget(INITIAL_PROGRESS, 0).weeklyTarget).toBe(1);
    expect(withWeeklyTarget(INITIAL_PROGRESS, 9).weeklyTarget).toBe(7);
  });
});

describe("parseProgress", () => {
  it("rejects non-objects and repairs bad fields", () => {
    expect(parseProgress(null)).toBeNull();
    expect(parseProgress("x")).toBeNull();
    const p = parseProgress({ points: -5, streak: "3", activeDays: ["2026-12-09", 4, "bad"], weeklyTarget: 12 });
    expect(p).toEqual({ ...INITIAL_PROGRESS, activeDays: ["2026-12-09"], weeklyTarget: 7 });
  });
});
