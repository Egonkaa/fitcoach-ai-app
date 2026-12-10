import { describe, expect, it } from "vitest";
import { looksLikePlan, parsePlans, planTitle } from "./plans";

describe("planTitle", () => {
  it("uses the first heading", () => {
    expect(planTitle("Great, here it is.\n\n## Week 1: **Full body**\n\n| Day | Workout |")).toBe("Week 1: Full body");
  });

  it("falls back to the first line of text, skipping tables", () => {
    expect(planTitle("| Day | Workout |\n|---|---|\nHere is your plan")).toBe("Here is your plan");
  });

  it("shortens long titles", () => {
    const title = planTitle("a".repeat(100));
    expect(title.length).toBeLessThanOrEqual(58);
    expect(title.endsWith("…")).toBe(true);
  });

  it("has a default for empty replies", () => {
    expect(planTitle("   ")).toBe("Saved reply");
  });
});

describe("looksLikePlan", () => {
  it("accepts replies with a table or a heading", () => {
    expect(looksLikePlan("Here you go\n\n| Day | Workout |\n|---|---|\n| Mon | Squats |")).toBe(true);
    expect(looksLikePlan("## Warm-up\n- Arm circles")).toBe(true);
  });

  it("rejects plain conversational replies", () => {
    expect(looksLikePlan("Great! What's your main goal?\n\n1. Strength\n2. Endurance")).toBe(false);
    expect(looksLikePlan("Use #hashtags | not tables")).toBe(false);
  });
});

describe("parsePlans", () => {
  it("keeps only valid entries", () => {
    const good = { id: "1", title: "t", content: "c", savedAt: "2026-12-09T10:00:00.000Z" };
    expect(parsePlans([good, { id: 2 }, null])).toEqual([good]);
    expect(parsePlans({})).toBeNull();
  });
});
