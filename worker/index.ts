// The contact form's endpoint. Pages are static assets; wrangler.jsonc sends
// only /api/* here (`run_worker_first`), so everything else never reaches it.
// Ported from atlantic-editorial's worker, minus its analytics and second form.
import {
  type ContactErrorCode,
  contactErrorMessages,
  isJobType,
} from "../src/shared/contact";
import { emailTemplate, fieldTemplate, fillTemplate } from "./email-template";
import { ResendError, sendWithResend } from "./resend";

const TURNSTILE_SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_BODY_BYTES = 16_384;
const TURNSTILE_ACTION = "contact";

export type ContactEmail = {
  from: { email: string; name: string };
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
};

export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface WorkerEnv {
  CONTACT_RATE_LIMITER: RateLimiter;
  TURNSTILE_SECRET: string;
  // Absent in local development, where messages are logged instead.
  RESEND_API_KEY?: string;
  EMAIL_FROM: string;
  EMAIL_TO: string;
}

type SubmissionBody = Record<string, unknown>;

type TurnstileResult = {
  success?: boolean;
  action?: string;
  hostname?: string;
  "error-codes"?: string[];
};

const noStore = { "cache-control": "no-store" };

const errorResponse = (status: number, error: ContactErrorCode) =>
  Response.json(
    { ok: false, error, message: contactErrorMessages[error] },
    { status, headers: noStore }
  );

const logFailure = (
  event: "challenge_failed" | "rate_limited" | "delivery_failed",
  request: Request,
  details: Record<string, unknown> = {}
) => {
  // Never the submission itself: only what went wrong and Cloudflare's request ID.
  console.warn({
    event,
    requestId: request.headers.get("CF-Ray") ?? undefined,
    ...details,
  });
};

const errorName = (error: unknown) =>
  error instanceof Error ? error.name : "UnknownError";

// The local dev server: Turnstile test keys and no Resend key are expected here.
const isLocalRequest = (request: Request) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname);

const readJsonBody = async (
  request: Request
): Promise<SubmissionBody | undefined> => {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return undefined;

  const reader = request.body?.getReader();
  if (!reader) return undefined;

  // Counted as it streams, so a missing or false Content-Length can't get past the cap.
  const decoder = new TextDecoder();
  let text = "";
  let bytesRead = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytesRead += value.byteLength;
    if (bytesRead > MAX_BODY_BYTES) {
      await reader.cancel();
      return undefined;
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();

  try {
    const body: unknown = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return undefined;
    return body as SubmissionBody;
  } catch {
    return undefined;
  }
};

const requiredString = (
  body: SubmissionBody,
  field: string,
  maxLength: number
): string | undefined => {
  const value = body[field];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return undefined;
  return trimmed;
};

// "" when absent or blank; undefined when present but not a short string.
const optionalString = (
  body: SubmissionBody,
  field: string,
  maxLength: number
): string | undefined => {
  const value = body[field];
  if (value === undefined) return "";
  if (typeof value !== "string" || value.length > maxLength) return undefined;
  return value.trim();
};

const validatedEmail = (body: SubmissionBody): string | undefined => {
  const email = requiredString(body, "email", 254);
  // No line breaks: the address goes into the Reply-To header.
  if (!email || /[\r\n\s]/.test(email)) return undefined;

  const at = email.lastIndexOf("@");
  if (at <= 0 || at === email.length - 1) return undefined;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (
    local.length > 64 ||
    domain.length > 253 ||
    !/^[-A-Z0-9.!#$%&'*+/=?^_`{|}~]+$/i.test(local) ||
    !/^(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i.test(domain)
  ) {
    return undefined;
  }
  return email;
};

// Digits, spaces and the usual phone punctuation only.
const validatedPhone = (body: SubmissionBody): string | undefined => {
  const phone = optionalString(body, "phone", 30);
  if (phone === undefined) return undefined;
  if (phone && !/^[+\d\s().-]{6,30}$/.test(phone)) return undefined;
  return phone;
};

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

type Field = { label: string; value: string; href?: string };

const contactEmail = (
  env: WorkerEnv,
  replyTo: string,
  name: string,
  fields: Field[]
): ContactEmail => {
  const text = [
    "New message from the website",
    "",
    ...fields.map((field) => `${field.label}: ${field.value}`),
    "",
    "Reply to this email to answer them.",
  ].join("\n");

  const fieldsHtml = fields
    .map((field) => {
      const value = escapeHtml(field.value);
      return fillTemplate(fieldTemplate, {
        label: escapeHtml(field.label),
        value: field.href
          ? `<a href="${escapeHtml(field.href)}" style="color:#0b6aa2;text-decoration:none;">${value}</a>`
          : value,
      });
    })
    .join("");

  return {
    from: { email: env.EMAIL_FROM, name: "Nigel Bass Website" },
    to: env.EMAIL_TO,
    replyTo,
    subject: `New message from ${name} via the website`,
    text,
    html: fillTemplate(emailTemplate, { fields: fieldsHtml }),
  };
};

const validateSubmission = (
  body: SubmissionBody,
  env: WorkerEnv
): ContactEmail | undefined => {
  const name = requiredString(body, "name", 100);
  const email = validatedEmail(body);
  const phone = validatedPhone(body);
  const jobType = requiredString(body, "jobType", 100);
  const message = requiredString(body, "message", 5_000);
  if (
    !name ||
    !email ||
    phone === undefined ||
    !jobType ||
    !isJobType(jobType) ||
    !message
  )
    return undefined;

  return contactEmail(env, email, name, [
    { label: "Name", value: name },
    { label: "Email", value: email, href: `mailto:${email}` },
    ...(phone
      ? [
          {
            label: "Phone",
            value: phone,
            href: `tel:${phone.replace(/[^+\d]/g, "")}`,
          },
        ]
      : []),
    { label: "Job", value: jobType },
    { label: "Message", value: message },
  ]);
};

const verifyTurnstile = async (
  request: Request,
  token: string,
  env: WorkerEnv
): Promise<boolean> => {
  let response: Response;
  try {
    response = await fetch(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: request.headers.get("CF-Connecting-IP") ?? "",
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    logFailure("challenge_failed", request, {
      reason: "request_failed",
      errorName: errorName(error),
    });
    return false;
  }

  if (!response.ok) {
    logFailure("challenge_failed", request, {
      reason: "non_success_response",
      status: response.status,
    });
    return false;
  }

  let result: TurnstileResult;
  try {
    result = (await response.json()) as TurnstileResult;
  } catch {
    logFailure("challenge_failed", request, { reason: "invalid_response" });
    return false;
  }

  // Turnstile's test keys answer with their own action and hostname, so the local
  // server checks only success. Everywhere else the token must be for this form and site.
  const success =
    result.success === true &&
    (isLocalRequest(request) ||
      (result.action === TURNSTILE_ACTION &&
        result.hostname === new URL(request.url).hostname));
  if (!success) {
    logFailure("challenge_failed", request, {
      reason: "challenge_rejected",
      errorCodes: result["error-codes"] ?? [],
    });
  }
  return success;
};

const deliver = async (
  request: Request,
  env: WorkerEnv,
  email: ContactEmail
): Promise<void> => {
  if (env.RESEND_API_KEY) return sendWithResend(env.RESEND_API_KEY, email);
  if (isLocalRequest(request)) {
    console.info("RESEND_API_KEY is not set; not sending this message:", email);
    return;
  }
  // Anywhere but local, a missing key is a delivery failure, not a silent drop.
  throw new Error("RESEND_API_KEY is not set");
};

const handleContact = async (
  request: Request,
  env: WorkerEnv
): Promise<Response> => {
  if (request.method !== "POST") {
    return Response.json(
      {
        ok: false,
        error: "method_not_allowed",
        message: contactErrorMessages.method_not_allowed,
      },
      { status: 405, headers: { ...noStore, allow: "POST" } }
    );
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim();
  if (contentType !== "application/json")
    return errorResponse(415, "unsupported_media_type");

  if (request.headers.get("origin") !== new URL(request.url).origin)
    return errorResponse(403, "forbidden");

  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  let allowed: { success: boolean };
  try {
    allowed = await env.CONTACT_RATE_LIMITER.limit({
      key: `contact:${visitor}`,
    });
  } catch (error) {
    logFailure("rate_limited", request, {
      reason: "binding_failed",
      errorName: errorName(error),
    });
    return errorResponse(503, "temporarily_unavailable");
  }
  if (!allowed.success) {
    logFailure("rate_limited", request, { reason: "limit_exceeded" });
    return errorResponse(429, "rate_limited");
  }

  const body = await readJsonBody(request);
  if (!body) return errorResponse(400, "invalid_submission");

  // A hidden field people never see; bots that fill every input fill this too.
  const honeypot = optionalString(body, "website", 200);
  if (honeypot === undefined || honeypot)
    return errorResponse(400, "invalid_submission");

  const token = requiredString(body, "turnstileToken", 2_048);
  if (!token || !(await verifyTurnstile(request, token, env)))
    return errorResponse(403, "challenge_failed");

  const email = validateSubmission(body, env);
  if (!email) return errorResponse(400, "invalid_submission");

  try {
    await deliver(request, env, email);
  } catch (error) {
    logFailure("delivery_failed", request, {
      reason: "provider_rejected",
      errorName: errorName(error),
      ...(error instanceof ResendError
        ? { status: error.status, code: error.code }
        : {}),
    });
    return errorResponse(502, "delivery_failed");
  }

  return Response.json({ ok: true }, { headers: noStore });
};

export default {
  fetch(request: Request, env: WorkerEnv): Promise<Response> | Response {
    if (new URL(request.url).pathname === "/api/contact")
      return handleContact(request, env);
    return Response.json(
      { ok: false, error: "not_found" },
      { status: 404, headers: noStore }
    );
  },
};
