// Shared by the contact page and the Worker that receives the form.

export const jobTypes = [
  "Leak or burst pipe",
  "Boiler or heating",
  "Bathroom or kitchen",
  "Renovation",
  "Office or commercial",
  "Something else",
] as const;

export type JobType = (typeof jobTypes)[number];

export const isJobType = (value: string): value is JobType =>
  (jobTypes as readonly string[]).includes(value);

// shortcut: no email or phone fallback in these yet; add Nigel's once confirmed.
export const contactErrorMessages = {
  challenge_failed: "Please complete the security check and try again.",
  delivery_failed:
    "Sorry, your message couldn’t be sent. Please try again in a few minutes.",
  forbidden: "Please reload this page and try again.",
  invalid_submission: "Please check the form and try again.",
  method_not_allowed: "This request method is not supported.",
  rate_limited:
    "Too many messages were sent. Please wait a minute and try again.",
  temporarily_unavailable:
    "The form is temporarily unavailable. Please try again in a moment.",
  unsupported_media_type: "Please reload this page and try again.",
} as const;

export type ContactErrorCode = keyof typeof contactErrorMessages;

export const isContactErrorCode = (value: unknown): value is ContactErrorCode =>
  typeof value === "string" && Object.hasOwn(contactErrorMessages, value);
