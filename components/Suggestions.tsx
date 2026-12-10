type Props = {
  items: string[];
  onPick: (text: string) => void;
  disabled?: boolean;
};

// Tappable follow-ups under the latest coach reply.
export default function Suggestions({ items, onPick, disabled }: Props) {
  if (items.length === 0) return null;
  return (
    <ul aria-label="Suggested replies" className="-mt-3 flex flex-wrap gap-2">
      {items.map((text) => (
        <li key={text}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(text)}
            className="rounded-full bg-white px-3.5 py-1.5 text-left text-sm leading-snug text-ink ring-1 ring-chalk-deep hover:ring-ink disabled:opacity-60"
          >
            {text}
          </button>
        </li>
      ))}
    </ul>
  );
}
