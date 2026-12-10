// Coach replies the user saved to "My plans".

export const MAX_SAVED_PLANS = 20;

export type SavedPlan = {
  id: string;
  title: string;
  content: string;
  savedAt: string; // ISO date
};

/** First markdown heading, or else the first line of text, cleaned up and shortened. */
export function planTitle(markdown: string): string {
  const lines = markdown.split("\n").map((l) => l.trim()).filter(Boolean);
  const heading = lines.find((l) => /^#{1,6}\s/.test(l));
  const firstText = lines.find((l) => !/^(\||-{3,}|```)/.test(l));
  const raw = (heading ?? firstText ?? "Saved reply")
    .replace(/^#{1,6}\s+/, "")
    .replace(/^[-*+]\s+/, "")
    .replace(/[*_`~]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim();
  const text = raw || "Saved reply";
  return text.length > 60 ? `${text.slice(0, 57).trimEnd()}…` : text;
}

/** Replies worth saving: ones with a table (weekly plans) or a heading (routines, guides). */
export function looksLikePlan(markdown: string): boolean {
  return /^\s*\|.+\|\s*$/m.test(markdown) || /^#{1,6}\s+\S/m.test(markdown);
}

export function parsePlans(value: unknown): SavedPlan[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .filter(
      (p): p is SavedPlan =>
        typeof p === "object" &&
        p !== null &&
        typeof p.id === "string" &&
        typeof p.title === "string" &&
        typeof p.content === "string" &&
        typeof p.savedAt === "string",
    )
    .slice(0, MAX_SAVED_PLANS);
}
