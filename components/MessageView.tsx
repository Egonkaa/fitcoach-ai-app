import Markdown from "./Markdown";

export type ChatMessage = {
  id: string;
  role: "user" | "coach";
  content: string;
  error?: string;
  suggestions?: string[];
  /** The user tapped a suggested reply rather than typing. */
  suggested?: boolean;
};

type Props = {
  message: ChatMessage;
  onRetry?: () => void;
  saved?: boolean;
  onToggleSave?: () => void;
};

export default function MessageView({ message, onRetry, saved, onToggleSave }: Props) {
  if (message.role === "coach") {
    return (
      <article aria-label="Coach" className="group/reply">
        <div className="coach-prose">
          <Markdown>{message.content}</Markdown>
        </div>
        {onToggleSave && (
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 -ml-2 text-sm text-steel hover:bg-chalk-deep hover:text-ink aria-pressed:text-ink"
          >
            <BookmarkIcon filled={saved} />
            {saved ? "Saved to My plans" : "Save to My plans"}
          </button>
        )}
      </article>
    );
  }

  return (
    <div className="flex flex-col items-end">
      <p
        aria-label="You"
        className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-white sm:max-w-[75%]"
      >
        {message.content}
      </p>
      {message.error && (
        <div role="alert" className="mt-2 flex max-w-[85%] flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm sm:max-w-[75%]">
          <span className="text-plate-red">{message.error}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md border border-plate-red/40 px-2.5 py-1 font-bold text-plate-red hover:bg-plate-red hover:text-white"
            >
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function BookmarkIcon({ filled }: { filled?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4">
      <path
        d="M4 2.5h8v11l-4-2.8-4 2.8z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
