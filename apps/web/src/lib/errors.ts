export type ApiErrorBody = {
  error?: string;
  message?: string;
  hint?: string;
  detail?: string | ApiErrorBody | { msg: string }[];
};

export class ApiError extends Error {
  status: number;
  code: string;
  hint?: string;

  constructor(message: string, status: number, code: string, hint?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.hint = hint;
  }
}

function messageFromBody(body: ApiErrorBody, fallback: string): string {
  if (typeof body.message === "string" && body.message.trim()) {
    return body.message;
  }
  if (typeof body.detail === "string" && body.detail.trim()) {
    return body.detail;
  }
  if (body.detail && typeof body.detail === "object" && !Array.isArray(body.detail)) {
    if (typeof body.detail.message === "string") {
      return body.detail.message;
    }
  }
  return fallback;
}

function hintFromBody(body: ApiErrorBody): string | undefined {
  if (typeof body.hint === "string" && body.hint.trim()) {
    return body.hint;
  }
  if (body.detail && typeof body.detail === "object" && !Array.isArray(body.detail)) {
    if (typeof body.detail.hint === "string") {
      return body.detail.hint;
    }
  }
  return undefined;
}

export async function apiErrorFromResponse(res: Response, path: string): Promise<ApiError> {
  let body: ApiErrorBody = {};
  try {
    body = (await res.json()) as ApiErrorBody;
  } catch {
    body = {};
  }

  const code = body.error ?? "http_error";
  const message = messageFromBody(body, `Request failed (${res.status}) for ${path}`);
  const hint = hintFromBody(body) ?? defaultHintForStatus(res.status);

  return new ApiError(message, res.status, code, hint);
}

function defaultHintForStatus(status: number): string | undefined {
  switch (status) {
    case 0:
      return "Make sure the API is running: cd apps/api && uvicorn main:app --reload --port 8000";
    case 401:
      return "Sign in to continue.";
    case 404:
      return "This item may not exist yet, or the link could be wrong.";
    case 422:
      return "Check the values you entered and try again.";
    case 429:
      return "Wait a minute, then try again.";
    case 503:
      return "The database or data feed may be temporarily unavailable.";
    case 500:
      return "If this keeps happening, check the API terminal for error details.";
    default:
      return undefined;
  }
}

export function getErrorDisplay(error: unknown): {
  title: string;
  message: string;
  hint?: string;
} {
  if (error instanceof ApiError) {
    return {
      title: titleForError(error),
      message: error.message,
      hint: error.hint,
    };
  }

  if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
    return {
      title: "Connection problem",
      message: "Could not reach SkyVault.",
      hint: defaultHintForStatus(0),
    };
  }

  if (error instanceof Error) {
    return {
      title: "Something went wrong",
      message: error.message,
    };
  }

  return {
    title: "Something went wrong",
    message: "An unexpected error occurred.",
  };
}

function titleForError(error: ApiError): string {
  switch (error.code) {
    case "network_error":
      return "Connection problem";
    case "not_found":
      return "Not found";
    case "validation_error":
      return "Invalid input";
    case "database_error":
      return "Database problem";
    case "opensky_error":
      return "Flight data feed problem";
    case "auth_required":
      return "Sign in required";
    case "auth_expired":
      return "Session expired";
    case "auth_invalid":
      return "Sign-in problem";
    case "mfa_required":
      return "Authenticator code required";
    default:
      break;
  }

  switch (error.status) {
    case 404:
      return "Not found";
    case 422:
      return "Invalid input";
    case 429:
      return "Too many requests";
    case 503:
      return "Service unavailable";
    default:
      return "Something went wrong";
  }
}

export function isRetryableError(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return true;
  }
  return error.status === 0 || error.status >= 500 || error.status === 429;
}
