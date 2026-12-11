import { NextResponse } from "next/server";

import {
  notifyIngoudeEnquiry,
  type IngoudeEnquiryInput,
} from "@/lib/enquiry";
import type { MailFailReason } from "@/lib/mail";

type EnquiryBody = Partial<Record<keyof IngoudeEnquiryInput, unknown>>;

function asTrimmedString(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function parseBody(
  json: EnquiryBody,
):
  | { ok: true; input: IngoudeEnquiryInput }
  | { ok: false; error: string } {
  const name = asTrimmedString(json.name, 120);
  const email = asTrimmedString(json.email, 200).toLowerCase();
  const company = asTrimmedString(json.company, 160);
  const phone = asTrimmedString(json.phone, 60);
  const topic = asTrimmedString(json.topic, 120);
  const budget = asTrimmedString(json.budget, 80);
  const message = asTrimmedString(json.message, 4000);
  const createdAt = asTrimmedString(json.createdAt, 40);

  if (!name) return { ok: false, error: "Name is required." };
  if (!isValidEmail(email)) {
    return { ok: false, error: "A valid email is required." };
  }
  if (message.length < 10) {
    return {
      ok: false,
      error: "Please describe your idea in at least a sentence.",
    };
  }

  return {
    ok: true,
    input: {
      name,
      email,
      ...(company ? { company } : {}),
      ...(phone ? { phone } : {}),
      ...(topic ? { topic } : {}),
      ...(budget ? { budget } : {}),
      message,
      ...(createdAt ? { createdAt } : {}),
    },
  };
}

function mailErrorResponse(reason: MailFailReason, detail?: string) {
  switch (reason) {
    case "not_configured":
      return NextResponse.json(
        {
          ok: false,
          reason,
          error:
            "Email is not configured on the server yet. Please email info@coverb.ae directly.",
        },
        { status: 503 },
      );
    case "auth_failed":
      return NextResponse.json(
        {
          ok: false,
          reason,
          detail: detail ?? undefined,
          error:
            "Email delivery is temporarily unavailable (mail authentication). Please try again later or email info@coverb.ae.",
        },
        { status: 503 },
      );
    case "send_failed":
      return NextResponse.json(
        {
          ok: false,
          reason,
          error:
            "We could not send your enquiry just now. Please try again or email info@coverb.ae.",
        },
        { status: 502 },
      );
    default: {
      const _exhaustive: never = reason;
      void _exhaustive;
      return NextResponse.json(
        {
          ok: false,
          reason: "send_failed",
          error:
            "We could not send your enquiry just now. Please try again or email info@coverb.ae.",
        },
        { status: 502 },
      );
    }
  }
}

/**
 * Refuse cross-site state-changing requests when Sec-Fetch-Site is present
 * and not same-origin/none. Missing header is allowed (non-browser clients).
 */
function isCrossSiteWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === null) return false;
  return site !== "same-origin" && site !== "none";
}

/**
 * POST /api/ingoude-enquiry/
 * Body: { name, email, company?, phone?, topic?, budget?, message, createdAt? }
 */
export async function POST(request: Request) {
  if (isCrossSiteWrite(request)) {
    return NextResponse.json(
      { ok: false, reason: "forbidden", error: "Cross-site requests are not allowed." },
      { status: 403 },
    );
  }

  let json: EnquiryBody;
  try {
    json = (await request.json()) as EnquiryBody;
  } catch {
    return NextResponse.json(
      { ok: false, reason: "validation", error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = parseBody(json);
  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, reason: "validation", error: parsed.error },
      { status: 400 },
    );
  }

  const result = await notifyIngoudeEnquiry(parsed.input);
  if (!result.ok) {
    return mailErrorResponse(result.reason, result.detail);
  }

  return NextResponse.json({
    ok: true,
    transport: result.transport,
    ...(result.messageId ? { messageId: result.messageId } : {}),
  });
}
