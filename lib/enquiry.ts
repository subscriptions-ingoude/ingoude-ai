import {
  enquiryNotifyCcList,
  enquiryNotifyTo,
  isMailConfigured,
  sendMail,
  type MailSendResult,
} from "@/lib/mail";

export type IngoudeEnquiryInput = {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  topic?: string;
  budget?: string;
  message: string;
  createdAt?: string;
};

function cleanLine(value: string | undefined, max = 200): string {
  return (value ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

export function buildIngoudeEnquirySubject(input: IngoudeEnquiryInput): string {
  const who = cleanLine(input.company) || cleanLine(input.name) || "enquiry";
  return `[Ingoude] New AI enquiry — ${who.slice(0, 80)}`;
}

export function buildIngoudeEnquiryBody(input: IngoudeEnquiryInput): string {
  return [
    "New Ingoude AI Development landing enquiry",
    "",
    `Received at: ${input.createdAt?.trim() || new Date().toISOString()}`,
    "Source: ingoude-ai landing",
    "",
    "Contact",
    `Name: ${cleanLine(input.name)}`,
    `Email: ${cleanLine(input.email)}`,
    `Company: ${cleanLine(input.company) || "-"}`,
    `Phone: ${cleanLine(input.phone) || "-"}`,
    "",
    "Enquiry",
    `Interest: ${cleanLine(input.topic) || "-"}`,
    `Budget: ${cleanLine(input.budget) || "-"}`,
    "",
    "Message",
    cleanLine(input.message, 4000) || "(empty)",
    "",
    "— Ingoude notify",
  ].join("\n");
}

export async function notifyIngoudeEnquiry(
  input: IngoudeEnquiryInput,
): Promise<MailSendResult> {
  try {
    if (!isMailConfigured()) {
      console.info(
        "[ingoude-enquiry] email skipped — not configured (set RESEND_API_KEY)",
      );
      return { ok: false, reason: "not_configured" };
    }

    const cc = enquiryNotifyCcList();
    const result = await sendMail({
      to: enquiryNotifyTo(),
      subject: buildIngoudeEnquirySubject(input),
      text: buildIngoudeEnquiryBody(input),
      ...(cc.length ? { cc } : {}),
    });

    if (!result.ok) {
      console.info(
        `[ingoude-enquiry] email skipped — ${result.reason}${result.detail ? ` (${result.detail})` : ""}`,
      );
      return result;
    }

    console.info(
      `[ingoude-enquiry] sent via ${result.transport}` +
        (cc.length ? ` cc=${cc.length}` : "") +
        (result.messageId ? ` id=${result.messageId}` : ""),
    );
    return result;
  } catch {
    console.info("[ingoude-enquiry] email skipped — unexpected error");
    return { ok: false, reason: "send_failed", detail: "unexpected_error" };
  }
}
