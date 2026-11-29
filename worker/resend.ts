// Sends an email through Resend's HTTP API.
import type { ContactEmail } from "./index";

const RESEND_EMAILS_URL = "https://api.resend.com/emails";

export class ResendError extends Error {
  override name = "ResendError";
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(`Resend answered ${status} (${code})`);
  }
}

export const sendWithResend = async (
  apiKey: string,
  email: ContactEmail
): Promise<void> => {
  const response = await fetch(RESEND_EMAILS_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
      "user-agent": "nigelbass-worker",
    },
    body: JSON.stringify({
      from: `${email.from.name} <${email.from.email}>`,
      to: [email.to],
      reply_to: email.replyTo,
      subject: email.subject,
      text: email.text,
      html: email.html,
    }),
  });
  if (response.ok) return;

  // Resend's error body names the problem (e.g. `validation_error`) without
  // echoing the message, so it is safe to log.
  const body = (await response.json().catch(() => ({}))) as { name?: unknown };
  throw new ResendError(
    response.status,
    typeof body.name === "string" ? body.name : "unknown_error"
  );
};
