"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { MAX_MESSAGE_LENGTH } from "@/lib/contract";

type Props = {
  onSend: (text: string) => void;
  disabled?: boolean;
};

const COUNTER_THRESHOLD = MAX_MESSAGE_LENGTH - 200;

export default function Composer({ onSend, disabled }: Props) {
  const [text, setText] = useState("");
  const tooLong = text.length > MAX_MESSAGE_LENGTH;
  const canSend = text.trim().length > 0 && !tooLong && !disabled;

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (!canSend) return;
    onSend(text);
    setText("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <form onSubmit={submit} className="flex items-end gap-2">
      <div className="relative flex-1">
        <label htmlFor="message" className="sr-only">
          Message your coach
        </label>
        <textarea
          id="message"
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Message your coach"
          aria-invalid={tooLong}
          aria-describedby={text.length > COUNTER_THRESHOLD ? "message-count" : undefined}
          className="block max-h-48 min-h-12 w-full resize-none rounded-xl bg-white px-4 py-3 text-ink ring-1 ring-chalk-deep [field-sizing:content] placeholder:text-steel/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-plate-blue aria-[invalid=true]:ring-plate-red"
        />
        {text.length > COUNTER_THRESHOLD && (
          <span
            id="message-count"
            className={`absolute -top-6 right-1 text-xs ${tooLong ? "font-bold text-plate-red" : "text-steel"}`}
          >
            {text.length} / {MAX_MESSAGE_LENGTH}
          </span>
        )}
      </div>
      <button
        type="submit"
        disabled={!canSend}
        className="h-12 shrink-0 rounded-xl bg-plate-blue px-5 font-bold text-white hover:bg-plate-blue-dark disabled:cursor-not-allowed disabled:bg-steel/40"
      >
        Send
      </button>
    </form>
  );
}
