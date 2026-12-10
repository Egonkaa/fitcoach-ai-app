// A ring split into one segment per target day; done days are filled.

const SIZE = 56;
const STROKE = 6;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;
const GAP = 4; // px between segments

type Props = {
  done: number;
  target: number;
};

export default function WeeklyRing({ done, target }: Props) {
  const met = done >= target;
  const seg = target === 1 ? C : C / target - GAP;

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" className="h-14 w-14 shrink-0 -rotate-90">
      {Array.from({ length: target }, (_, i) => (
        <circle
          key={i}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="butt"
          strokeDasharray={`${seg} ${C - seg}`}
          strokeDashoffset={-(i * (C / target)) - (target === 1 ? 0 : GAP / 2)}
          stroke={
            i < done ? (met ? "var(--color-plate-green)" : "var(--color-ink)") : "var(--color-chalk-deep)"
          }
        />
      ))}
    </svg>
  );
}
