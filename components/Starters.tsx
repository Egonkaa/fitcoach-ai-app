// One starter per training goal. The stripe colour follows weight-plate colours,
// so each goal keeps its own colour.
const STARTERS = [
  {
    goal: "Get stronger",
    prompt: "I want to get stronger. Can you build me a beginner strength plan?",
    stripe: "bg-plate-red",
  },
  {
    goal: "Build muscle",
    prompt: "I want to build muscle. I train at home with a pair of dumbbells.",
    stripe: "bg-plate-blue",
  },
  {
    goal: "Run further",
    prompt: "Help me train for my first 5K. I can run about 10 minutes right now.",
    stripe: "bg-plate-yellow",
  },
  {
    goal: "Move better",
    prompt: "My hips and lower back feel stiff. What can I do each day to loosen up?",
    stripe: "bg-plate-green",
  },
] as const;

type Props = {
  onPick: (prompt: string) => void;
  disabled?: boolean;
};

export default function Starters({ onPick, disabled }: Props) {
  return (
    <div className="mt-10">
      <h2 className="font-display text-xl font-semibold text-steel">Or start with a goal</h2>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {STARTERS.map((s) => (
          <li key={s.goal}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(s.prompt)}
              className="group flex h-full w-full overflow-hidden rounded-lg bg-white text-left ring-1 ring-chalk-deep transition-colors hover:ring-ink disabled:opacity-60"
            >
              <span aria-hidden="true" className={`w-2.5 shrink-0 ${s.stripe}`} />
              <span className="px-4 py-3">
                <span className="block font-display text-[1.35rem] font-bold leading-tight">{s.goal}</span>
                <span className="mt-0.5 block text-sm leading-snug text-steel">{s.prompt}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
