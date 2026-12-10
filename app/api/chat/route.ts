import type { NextRequest } from "next/server";
import { MAX_MESSAGE_LENGTH, SESSION_ID_PATTERN, type CoachError } from "@/lib/contract";
import { callCoach } from "@/lib/n8n";
import { rateLimit } from "@/lib/rateLimit";

export const maxDuration = 60;

const MAX_BODY_BYTES = 16_000;

function error(status: number, message: string, headers?: HeadersInit) {
  const body: CoachError = { success: false, error: message };
  return Response.json(body, { status, headers });
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const limit = rateLimit(ip);
  if (!limit.ok) {
    return error(429, "You're sending messages too quickly. Wait a moment and try again.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return error(415, "Requests must be JSON.");
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return error(413, "That message is too long.");
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return error(400, "Requests must be valid JSON.");
  }

  const { message, sessionId } = (body ?? {}) as Record<string, unknown>;

  if (typeof message !== "string" || message.trim().length === 0) {
    return error(400, "Write a message before sending.");
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return error(400, `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.`);
  }
  if (typeof sessionId !== "string" || !SESSION_ID_PATTERN.test(sessionId)) {
    return error(400, "Your chat session is invalid. Start a new chat and try again.");
  }

  const { status, data } = await callCoach({ message: message.trim(), sessionId });
  return Response.json(data, { status });
}
