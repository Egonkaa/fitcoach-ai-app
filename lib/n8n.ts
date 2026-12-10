// Server-side client for the n8n webhook. Reads secrets from env vars.
import "server-only";
import {
  MAX_SUGGESTION_LENGTH,
  MAX_SUGGESTIONS,
  type ChatRequest,
  type CoachError,
  type CoachResponse,
  type CoachSuccess,
} from "./contract";

const N8N_TIMEOUT_MS = 55_000;

export async function callCoach(
  body: ChatRequest,
): Promise<{ status: number; data: CoachResponse }> {
  const url = process.env.N8N_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;

  if (!url || !secret) {
    console.error("Missing N8N_WEBHOOK_URL or N8N_WEBHOOK_SECRET");
    return {
      status: 500,
      data: { success: false, error: "The coach isn't set up yet. Please try again later." },
    };
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-webhook-secret": secret,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(N8N_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    console.error("n8n request failed:", err);
    return timedOut
      ? {
          status: 504,
          data: { success: false, error: "The coach took too long to answer. Please try again." },
        }
      : {
          status: 502,
          data: { success: false, error: "Couldn't reach the coach. Please try again." },
        };
  }

  const data = await res.json().catch(() => null);

  if (isCoachSuccess(data) && res.ok) {
    const suggestions = cleanSuggestions(data.data?.suggestions);
    const reply: CoachSuccess = { success: true, message: data.message };
    if (suggestions.length > 0) reply.data = { suggestions };
    return { status: 200, data: reply };
  }

  if (isCoachError(data)) {
    return { status: res.ok ? 502 : res.status, data };
  }

  console.error("Unexpected n8n response", res.status, data);
  return {
    status: 502,
    data: { success: false, error: "The coach sent an unexpected reply. Please try again." },
  };
}

// Only forward what the UI can safely show: short, non-empty, unique strings.
function cleanSuggestions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const text = item.replace(/\s+/g, " ").trim();
    const key = text.toLowerCase();
    if (!text || text.length > MAX_SUGGESTION_LENGTH || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length === MAX_SUGGESTIONS) break;
  }
  return out;
}

function isCoachSuccess(value: unknown): value is CoachSuccess {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as CoachSuccess).success === true &&
    typeof (value as CoachSuccess).message === "string"
  );
}

function isCoachError(value: unknown): value is CoachError {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as CoachError).success === false &&
    typeof (value as CoachError).error === "string"
  );
}
