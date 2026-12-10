"use client";

import { useEffect, useRef, useState } from "react";
import type { SavedPlan } from "@/lib/plans";
import Markdown from "./Markdown";

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

type Props = {
  plans: SavedPlan[];
  onRemove: (id: string) => void;
};

export default function SavedPlans({ plans, onRemove }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = plans.find((p) => p.id === openId) ?? null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  function remove(id: string) {
    dialogRef.current?.close();
    onRemove(id);
  }

  return (
    <section aria-labelledby="plans-heading">
      <h2 id="plans-heading" className="font-display text-2xl font-bold leading-none">
        My plans
      </h2>

      {plans.length === 0 ? (
        <p className="mt-2 text-sm leading-snug text-steel">
          Use “Save to My plans” under any coach reply to keep a plan here.
        </p>
      ) : (
        <ul className="mt-3 -mx-2">
          {plans.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                className="flex w-full items-baseline justify-between gap-3 rounded-md px-2 py-2 text-left hover:bg-chalk"
              >
                <span className="min-w-0 truncate text-[0.95rem] font-bold">{p.title}</span>
                <span className="shrink-0 text-xs text-steel tabular-nums">
                  {dateFormat.format(new Date(p.savedAt))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setOpenId(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        aria-labelledby="plan-title"
        className="m-auto max-h-[88dvh] w-[min(46rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-lg bg-chalk p-0 text-ink backdrop:bg-ink/50"
      >
        {open && (
          <div className="flex max-h-[88dvh] flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-chalk-deep bg-white px-5 py-3">
              <h2 id="plan-title" className="min-w-0 truncate font-display text-2xl font-bold leading-tight">
                {open.title}
              </h2>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => remove(open.id)}
                  className="rounded-md px-3 py-1.5 text-sm font-bold text-steel hover:bg-chalk hover:text-plate-red"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className="rounded-md px-3 py-1.5 text-sm font-bold text-ink hover:bg-chalk"
                  autoFocus
                >
                  Close
                </button>
              </div>
            </div>
            <div className="coach-prose max-w-none overflow-y-auto px-5 py-5">
              <Markdown>{open.content}</Markdown>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
