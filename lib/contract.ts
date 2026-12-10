// Shared request/response types for the n8n ↔ app contract.
// Safe to import from both client and server code.

export const MAX_MESSAGE_LENGTH = 2000;
export const SESSION_ID_PATTERN = /^[A-Za-z0-9-]{8,100}$/;
export const MAX_SUGGESTIONS = 3;
export const MAX_SUGGESTION_LENGTH = 80;

export type ChatRequest = {
  message: string;
  sessionId: string;
};

export type CoachSuccess = {
  success: true;
  message: string;
  data?: {
    /** Follow-up messages the user might send next, phrased as the user. */
    suggestions?: string[];
  };
};

export type CoachError = {
  success: false;
  error: string;
};

export type CoachResponse = CoachSuccess | CoachError;
