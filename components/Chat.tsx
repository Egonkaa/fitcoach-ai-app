"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CoachResponse } from "@/lib/contract";
import { looksLikePlan } from "@/lib/plans";
import { STORAGE_KEYS, load, save } from "@/lib/storage";
import Composer from "./Composer";
import MessageView, { type ChatMessage } from "./MessageView";
import Starters from "./Starters";
import Suggestions from "./Suggestions";
import TypingIndicator from "./TypingIndicator";

const CLIENT_TIMEOUT_MS = 65_000;

type StoredChat = {
  sessionId: string;
  messages: ChatMessage[];
};

function newChat(): StoredChat {
  return { sessionId: crypto.randomUUID(), messages: [] };
}

function parseChat(value: unknown): StoredChat | null {
  const v = value as StoredChat | null;
  return v && typeof v.sessionId === "string" && Array.isArray(v.messages) ? v : null;
}

type Props = {
  /** Called once per message that got a successful coach reply. */
  onReply: (userMessage: string, opts: { suggested: boolean }) => void;
  isSaved: (content: string) => boolean;
  onToggleSave: (content: string) => void;
  /** Shown in the header on small screens (the progress strip). */
  headerExtra?: ReactNode;
};

export default function Chat({ onReply, isSaved, onToggleSave, headerExtra }: Props) {
  const [chat, setChat] = useState<StoredChat>(() => load(STORAGE_KEYS.chat, parseChat, newChat));
  const [pending, setPending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    save(STORAGE_KEYS.chat, chat);
  }, [chat]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [chat.messages.length, pending]);

  async function send(text: string, { retryId, suggested = false }: { retryId?: string; suggested?: boolean } = {}) {
    const message = text.trim();
    if (!message || pending) return;

    const userId = retryId ?? crypto.randomUUID();
    const { sessionId } = chat;

    setChat((c) => ({
      ...c,
      messages: retryId
        ? c.messages.map((m) => (m.id === retryId ? { ...m, error: undefined } : m))
        : [...c.messages, { id: userId, role: "user", content: message, suggested: suggested || undefined }],
    }));
    setPending(true);

    let errorText: string | null = null;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, sessionId }),
        signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
      });
      const data = (await res.json().catch(() => null)) as CoachResponse | null;

      if (data?.success) {
        const reply: ChatMessage = {
          id: crypto.randomUUID(),
          role: "coach",
          content: data.message,
          suggestions: data.data?.suggestions,
        };
        setChat((c) => (c.sessionId === sessionId ? { ...c, messages: [...c.messages, reply] } : c));
        onReply(message, { suggested });
      } else {
        errorText = data?.error ?? "Something went wrong. Please try again.";
      }
    } catch (err) {
      errorText =
        err instanceof Error && err.name === "TimeoutError"
          ? "The coach took too long to answer. Please try again."
          : "Couldn't connect. Check your internet connection and try again.";
    } finally {
      setPending(false);
    }

    if (errorText) {
      const text = errorText;
      setChat((c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === userId ? { ...m, error: text } : m)),
      }));
    }
  }

  function startNewChat() {
    if (pending) return;
    setChat(newChat());
  }

  const empty = chat.messages.length === 0;
  const last = chat.messages.at(-1);
  const suggestions = !pending && last?.role === "coach" ? (last.suggestions ?? []) : [];

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-chalk-deep bg-chalk/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <p className="whitespace-nowrap font-display text-[1.75rem] font-bold leading-none tracking-wide">
            Coach
            <span aria-hidden="true" className="ml-1 inline-block h-2 w-2 rounded-full bg-plate-yellow" />
          </p>
          <div className="flex items-center gap-1">
            {!empty && (
              <button
                type="button"
                onClick={startNewChat}
                disabled={pending}
                className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-bold text-steel hover:bg-chalk-deep hover:text-ink disabled:opacity-50"
              >
                New chat
              </button>
            )}
            {headerExtra}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 sm:px-6">
        {empty ? (
          <section className="flex flex-1 flex-col justify-center py-10 sm:py-16">
            <h1 className="font-display text-[clamp(2.75rem,9vw,4.75rem)] font-bold leading-[0.95] tracking-tight">
              What are we
              <br />
              training for?
            </h1>
            <p className="mt-5 max-w-[46ch] text-steel">
              Tell your coach your goal, how often you can train and what equipment you have.
              You&apos;ll get a plan you can start this week.
            </p>
            <Starters onPick={(prompt) => send(prompt)} disabled={pending} />
          </section>
        ) : (
          <div
            className="flex flex-col gap-7 py-8"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-label="Conversation with your coach"
          >
            {chat.messages.map((m) => {
              const saved = m.role === "coach" && isSaved(m.content);
              const canSave = m.role === "coach" && (saved || looksLikePlan(m.content));
              return (
                <MessageView
                  key={m.id}
                  message={m}
                  onRetry={pending ? undefined : () => send(m.content, { retryId: m.id, suggested: m.suggested })}
                  saved={saved}
                  onToggleSave={canSave ? () => onToggleSave(m.content) : undefined}
                />
              );
            })}
            {pending && <TypingIndicator />}
            <Suggestions items={suggestions} onPick={(t) => send(t, { suggested: true })} disabled={pending} />
          </div>
        )}
        {/* scroll margin keeps the end of the conversation clear of the sticky composer */}
        <div ref={bottomRef} className="scroll-mb-32" />
      </main>

      <div className="sticky bottom-0 border-t border-chalk-deep bg-chalk/95 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
          <Composer onSend={(text) => send(text)} disabled={pending} />
          <p className="mt-2 text-xs text-steel">
            Coach gives general fitness guidance, not medical advice.
          </p>
        </div>
      </div>
    </div>
  );
}
