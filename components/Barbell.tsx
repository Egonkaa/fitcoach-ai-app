// The level, drawn as a loaded barbell. Each finished level is a plate pair;
// the next pair is an outline that fills from the bottom as points come in.

const PLATE_COLORS = [
  "var(--color-plate-red)",
  "var(--color-plate-blue)",
  "var(--color-plate-yellow)",
  "var(--color-plate-green)",
];

const MAX_LOADED = 5; // plus the filling plate makes 6, a full sleeve
const PLATE_W = 10;
const PLATE_GAP = 2;
const PLATE_H = 60;
const PLATE_Y = 6;
const LEFT_COLLAR = 84; // plates stack leftwards from here
const RIGHT_COLLAR = 196; // and rightwards from here

type Props = {
  level: number;
  /** 0–1 progress through the current level. */
  fill: number;
  /** Accessible description. Leave out when the barbell is decorative. */
  label?: string;
  /** Play the settle animation on the newest plate (just after a level-up). */
  settle?: boolean;
  className?: string;
};

export default function Barbell({ level, fill, label, settle, className }: Props) {
  const loadedTotal = Math.max(0, level - 1);
  const first = Math.max(0, loadedTotal - MAX_LOADED); // oldest plate index still shown
  const loaded = Array.from({ length: loadedTotal - first }, (_, i) => first + i);
  const nextSlot = loaded.length;
  const nextColor = PLATE_COLORS[loadedTotal % PLATE_COLORS.length];
  const progress = Math.min(1, Math.max(0, fill));

  return (
    <svg
      viewBox="0 0 280 72"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      {/* shaft, sleeves, collars */}
      <rect x="4" y="34" width="272" height="4" rx="1" fill="var(--color-steel)" />
      <rect x="4" y="32" width="84" height="8" rx="1.5" fill="var(--color-steel)" />
      <rect x="192" y="32" width="84" height="8" rx="1.5" fill="var(--color-steel)" />
      <rect x="86" y="26" width="6" height="20" rx="1" fill="var(--color-ink)" />
      <rect x="188" y="26" width="6" height="20" rx="1" fill="var(--color-ink)" />

      {loaded.map((plateIndex, slot) => {
        const color = PLATE_COLORS[plateIndex % PLATE_COLORS.length];
        const newest = settle && plateIndex === loadedTotal - 1;
        return (
          <g key={plateIndex} className={newest ? "plate-settle" : undefined}>
            <Plate x={slotX("left", slot)} color={color} />
            <Plate x={slotX("right", slot)} color={color} />
          </g>
        );
      })}

      {(["left", "right"] as const).map((side) => {
        const x = slotX(side, nextSlot);
        return (
          <g key={side}>
            <rect
              x={x}
              y={PLATE_Y}
              width={PLATE_W}
              height={PLATE_H}
              rx="2"
              className="plate-fill"
              style={{ transform: `scaleY(${progress})` }}
              fill={nextColor}
            />
            <rect
              x={x + 0.75}
              y={PLATE_Y + 0.75}
              width={PLATE_W - 1.5}
              height={PLATE_H - 1.5}
              rx="1.5"
              fill="none"
              stroke={nextColor}
              strokeWidth="1.5"
            />
          </g>
        );
      })}
    </svg>
  );
}

function slotX(side: "left" | "right", slot: number) {
  return side === "left"
    ? LEFT_COLLAR - PLATE_W - slot * (PLATE_W + PLATE_GAP)
    : RIGHT_COLLAR + slot * (PLATE_W + PLATE_GAP);
}

function Plate({ x, color }: { x: number; color: string }) {
  return <rect x={x} y={PLATE_Y} width={PLATE_W} height={PLATE_H} rx="2" fill={color} />;
}
