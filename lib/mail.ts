export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  cc?: string[];
};

export type MailFailReason = "not_configured" | "send_failed" | "auth_failed";

export type MailSendResult =
  | { ok: true; transport: "resend"; messageId?: string }
  | { ok: false; reason: MailFailReason; detail?: string };

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export function isResendConfigured(): boolean {
  return Boolean(env("RESEND_API_KEY"));
}

export function isMailConfigured(): boolean {
  return isResendConfigured();
}

export function enquiryNotifyTo(): string {
  return env("CONTACT_NOTIFY_TO") || "info@coverb.ae";
}

export function enquiryNotifyCcList(): string[] {
  const raw = process.env.CONTACT_NOTIFY_CC;
  const value = raw === undefined ? "" : raw.trim();
  if (!value) return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function enquiryNotifyFrom(): string {
  const explicit = env("CONTACT_NOTIFY_FROM");
  if (explicit) return explicit;

  const resendDomain = env("RESEND_EMAIL_DOMAIN").replace(/^@/, "");
  if (resendDomain) {
    return `Ingoude <noreply@${resendDomain}>`;
  }

  return "Ingoude <onboarding@resend.dev>";
}

function classifyResendFailure(
  status: number,
  body: string,
): { reason: MailFailReason; detail: string } {
  const lower = body.toLowerCase();
  const looksInvalidKey =
    status === 401 ||
    lower.includes("api key is invalid") ||
    lower.includes("invalid api key") ||
    (lower.includes("validation_error") && lower.includes("api key"));

  if (looksInvalidKey) {
    return { reason: "auth_failed", detail: "resend_invalid_api_key" };
  }
  if (status === 403) {
    return { reason: "auth_failed", detail: "resend_forbidden" };
  }
  const snippet = body.replace(/\s+/g, " ").trim().slice(0, 120);
  return {
    reason: "send_failed",
    detail: `Resend HTTP ${status}${snippet ? `: ${snippet}` : ""}`,
  };
}

async function sendViaResend(message: MailMessage): Promise<MailSendResult> {
  const apiKey = env("RESEND_API_KEY");
  if (!apiKey) return { ok: false, reason: "not_configured" };

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: enquiryNotifyFrom(),
        to: [message.to],
        ...(message.cc?.length ? { cc: message.cc } : {}),
        subject: message.subject,
        text: message.text,
      }),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      const classified = classifyResendFailure(response.status, body);
      return { ok: false, ...classified };
    }
    let messageId: string | undefined;
    try {
      const json = (await response.json()) as { id?: unknown };
      if (typeof json.id === "string" && json.id.trim()) {
        messageId = json.id.trim();
      }
    } catch {
      /* ignore */
    }
    return { ok: true, transport: "resend", messageId };
  } catch (error) {
    return {
      ok: false,
      reason: "send_failed",
      detail: error instanceof Error ? error.message : "resend_error",
    };
  }
}

export async function sendMail(message: MailMessage): Promise<MailSendResult> {
  if (isResendConfigured()) {
    return sendViaResend(message);
  }
  return { ok: false, reason: "not_configured" };
}
