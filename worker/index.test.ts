import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker, { type ContactEmail, type WorkerEnv } from "./index";
import { ResendError, sendWithResend } from "./resend";

vi.mock("./resend", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./resend")>()),
  sendWithResend: vi.fn(),
}));

const origin = "https://nigelbass.example";

const validBody = {
  name: "Jane Smith",
  email: "jane@example.com",
  phone: "07700 900123",
  jobType: "Boiler or heating",
  message: "The boiler won't fire up.",
  website: "",
  turnstileToken: "token",
};

const makeEnv = (overrides: Partial<WorkerEnv> = {}): WorkerEnv => ({
  CONTACT_RATE_LIMITER: { limit: vi.fn(async () => ({ success: true })) },
  TURNSTILE_SECRET: "secret",
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "website@mail.nigelbass.example",
  EMAIL_TO: "nigel@nigelbass.example",
  ...overrides,
});

const post = (
  body: unknown,
  {
    headers = {},
    base = origin,
  }: { headers?: Record<string, string>; base?: string } = {}
) =>
  new Request(`${base}/api/contact`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: base,
      "CF-Connecting-IP": "203.0.113.7",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const turnstileAnswers = (result: Record<string, unknown>) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(result));

const passingTurnstile = () =>
  turnstileAnswers({
    success: true,
    action: "contact",
    hostname: new URL(origin).hostname,
  });

const errorOf = async (response: Response) =>
  ((await response.json()) as { error?: string }).error;

beforeEach(() => {
  vi.mocked(sendWithResend).mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/contact", () => {
  it("emails a valid message to Nigel, replying to the sender", async () => {
    passingTurnstile();
    const response = await worker.fetch(post(validBody), makeEnv());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const email = vi.mocked(sendWithResend).mock.calls[0]?.[1] as ContactEmail;
    expect(email.to).toBe("nigel@nigelbass.example");
    expect(email.replyTo).toBe("jane@example.com");
    expect(email.subject).toBe("New message from Jane Smith via the website");
    expect(email.text).toContain("Job: Boiler or heating");
    expect(email.text).toContain("Phone: 07700 900123");
    expect(email.html).toContain('href="tel:07700900123"');
  });

  it("leaves the phone out when none is given", async () => {
    passingTurnstile();
    await worker.fetch(post({ ...validBody, phone: "" }), makeEnv());
    const email = vi.mocked(sendWithResend).mock.calls[0]?.[1] as ContactEmail;
    expect(email.text).not.toContain("Phone");
  });

  it("escapes HTML in what the visitor typed", async () => {
    passingTurnstile();
    await worker.fetch(
      post({ ...validBody, message: '<script>alert("x")</script>' }),
      makeEnv()
    );
    const email = vi.mocked(sendWithResend).mock.calls[0]?.[1] as ContactEmail;
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });

  it("refuses another origin", async () => {
    const response = await worker.fetch(
      post(validBody, { headers: { origin: "https://evil.example" } }),
      makeEnv()
    );
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toBe("forbidden");
  });

  it("refuses anything but JSON", async () => {
    const response = await worker.fetch(
      post(validBody, { headers: { "content-type": "text/plain" } }),
      makeEnv()
    );
    expect(response.status).toBe(415);
  });

  it("refuses GET", async () => {
    const response = await worker.fetch(
      new Request(`${origin}/api/contact`),
      makeEnv()
    );
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });

  it("limits each visitor by address", async () => {
    const limit = vi.fn(async () => ({ success: false }));
    const response = await worker.fetch(
      post(validBody),
      makeEnv({ CONTACT_RATE_LIMITER: { limit } })
    );
    expect(response.status).toBe(429);
    expect(limit).toHaveBeenCalledWith({ key: "contact:203.0.113.7" });
  });

  it("answers 503 when the rate limiter fails", async () => {
    const limit = vi.fn(async () => {
      throw new Error("binding down");
    });
    const response = await worker.fetch(
      post(validBody),
      makeEnv({ CONTACT_RATE_LIMITER: { limit } })
    );
    expect(response.status).toBe(503);
  });

  it("drops a filled honeypot without checking Turnstile", async () => {
    const fetchSpy = passingTurnstile();
    const response = await worker.fetch(
      post({ ...validBody, website: "spam.example" }),
      makeEnv()
    );
    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(sendWithResend).not.toHaveBeenCalled();
  });

  it.each([
    ["failed", { success: false }],
    [
      "for another form",
      { success: true, action: "other", hostname: "nigelbass.example" },
    ],
    [
      "for another site",
      { success: true, action: "contact", hostname: "evil.example" },
    ],
  ])("refuses a Turnstile token that %s", async (_, result) => {
    turnstileAnswers(result);
    const response = await worker.fetch(post(validBody), makeEnv());
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toBe("challenge_failed");
    expect(sendWithResend).not.toHaveBeenCalled();
  });

  it.each([
    ["no name", { name: "" }],
    ["a bad email", { email: "not-an-email" }],
    ["an email with a line break", { email: "jane@example.com\nBcc: x@y.z" }],
    ["a job type not on the list", { jobType: "Rocket repair" }],
    ["no message", { message: "  " }],
    ["a phone with letters", { phone: "call me maybe" }],
    ["a message over 5,000 characters", { message: "x".repeat(5_001) }],
  ])("refuses %s", async (_, change) => {
    passingTurnstile();
    const response = await worker.fetch(
      post({ ...validBody, ...change }),
      makeEnv()
    );
    expect(response.status).toBe(400);
    expect(await errorOf(response)).toBe("invalid_submission");
    expect(sendWithResend).not.toHaveBeenCalled();
  });

  it("refuses a body over 16 KB even without a Content-Length", async () => {
    const response = await worker.fetch(
      post({ ...validBody, message: "x".repeat(20_000) }),
      makeEnv()
    );
    expect(response.status).toBe(400);
  });

  it("refuses malformed JSON", async () => {
    const response = await worker.fetch(post("{not json"), makeEnv());
    expect(response.status).toBe(400);
  });

  it("answers 502 when Resend rejects the email", async () => {
    passingTurnstile();
    vi.mocked(sendWithResend).mockRejectedValue(
      new ResendError(422, "validation_error")
    );
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = await worker.fetch(post(validBody), makeEnv());
    expect(response.status).toBe(502);
    expect(await errorOf(response)).toBe("delivery_failed");
  });

  it("fails, not drops, a message when the Resend key is missing", async () => {
    passingTurnstile();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = await worker.fetch(
      post(validBody),
      makeEnv({ RESEND_API_KEY: undefined })
    );
    expect(response.status).toBe(502);
  });

  it("logs instead of sending on the local server, with Turnstile test keys", async () => {
    turnstileAnswers({
      success: true,
      action: "test",
      hostname: "example.com",
    });
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const local = "http://localhost:8787";
    const response = await worker.fetch(
      post(validBody, { base: local }),
      makeEnv({ RESEND_API_KEY: undefined })
    );
    expect(response.status).toBe(200);
    expect(info).toHaveBeenCalled();
  });
});

describe("other paths", () => {
  it("answer 404", async () => {
    const response = await worker.fetch(
      new Request(`${origin}/api/other`),
      makeEnv()
    );
    expect(response.status).toBe(404);
  });
});
