"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_SAVED_PLANS, parsePlans, planTitle, type SavedPlan } from "@/lib/plans";
import { INITIAL_PROGRESS, award, levelInfo, parseProgress, withWeeklyTarget } from "@/lib/progress";
import { STORAGE_KEYS, load, save } from "@/lib/storage";
import { useMediaQuery } from "@/lib/useMediaQuery";
import Barbell from "./Barbell";
import Chat from "./Chat";
import ProgressPanel, { type Gain } from "./ProgressPanel";

const GAIN_VISIBLE_MS = 2500;

export default function AppShell() {
  const [progress, setProgress] = useState(() =>
    load(STORAGE_KEYS.progress, parseProgress, () => INITIAL_PROGRESS),
  );
  const [plans, setPlans] = useState<SavedPlan[]>(() => load(STORAGE_KEYS.plans, parsePlans, () => []));
  const [now, setNow] = useState(() => new Date());
  const [gain, setGain] = useState<Gain | null>(null);
  const progressRef = useRef(progress);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  useEffect(() => {
    progressRef.current = progress;
    save(STORAGE_KEYS.progress, progress);
  }, [progress]);

  useEffect(() => {
    save(STORAGE_KEYS.plans, plans);
  }, [plans]);

  // The panel is mounted once: in the sidebar on wide screens, in the sheet otherwise.
  useEffect(() => {
    if (isDesktop) sheetRef.current?.close();
  }, [isDesktop]);

  // Keep "today" current so streaks and the week roll over without a reload.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!gain) return;
    const id = setTimeout(() => setGain(null), GAIN_VISIBLE_MS);
    return () => clearTimeout(id);
  }, [gain]);

  function handleReply(message: string, opts: { suggested: boolean }) {
    const at = new Date();
    const result = award(progressRef.current, message, at, opts);
    progressRef.current = result.state;
    setProgress(result.state);
    setNow(at);
    if (result.gained > 0) {
      setGain({ id: at.getTime(), amount: result.gained, leveledUp: result.leveledUp });
    }
  }

  const savedContents = useMemo(() => new Set(plans.map((p) => p.content)), [plans]);

  function toggleSave(content: string) {
    setPlans((current) =>
      current.some((p) => p.content === content)
        ? current.filter((p) => p.content !== content)
        : [
            { id: crypto.randomUUID(), title: planTitle(content), content, savedAt: new Date().toISOString() },
            ...current,
          ].slice(0, MAX_SAVED_PLANS),
    );
  }

  const panel = (
    <ProgressPanel
      progress={progress}
      now={now}
      gain={gain}
      onTargetChange={(t) => setProgress((p) => withWeeklyTarget(p, t))}
      plans={plans}
      onRemovePlan={(id) => setPlans((current) => current.filter((p) => p.id !== id))}
    />
  );

  const { level, intoLevel, needed } = levelInfo(progress.points);

  const strip = (
    <button
      type="button"
      onClick={() => sheetRef.current?.showModal()}
      aria-label={`Your progress: level ${level}`}
      aria-haspopup="dialog"
      className="flex items-center gap-2 rounded-md py-1 pl-1.5 pr-2.5 hover:bg-chalk-deep"
    >
      <Barbell level={level} fill={intoLevel / needed} className="hidden h-6 w-auto min-[400px]:block" />
      <span className="whitespace-nowrap font-display text-lg font-bold leading-none">Level {level}</span>
    </button>
  );

  return (
    <div className="flex min-h-dvh flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <Chat
          onReply={handleReply}
          isSaved={(content) => savedContents.has(content)}
          onToggleSave={toggleSave}
          headerExtra={isDesktop ? undefined : strip}
        />
      </div>

      {isDesktop && (
        <aside
          aria-label="Your progress"
          className="sticky top-0 h-dvh w-[300px] shrink-0 self-start overflow-y-auto border-l border-chalk-deep bg-white"
        >
          {panel}
        </aside>
      )}

      <dialog
        ref={sheetRef}
        aria-label="Your progress"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="sheet mx-0 mb-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-white p-0 text-ink backdrop:bg-ink/50"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-chalk-deep bg-white px-6 py-3">
          <span className="font-display text-xl font-bold leading-none">Your progress</span>
          <button
            type="button"
            onClick={() => sheetRef.current?.close()}
            className="rounded-md px-3 py-1.5 text-sm font-bold hover:bg-chalk"
          >
            Close
          </button>
        </div>
        {!isDesktop && panel}
      </dialog>
    </div>
  );
}
