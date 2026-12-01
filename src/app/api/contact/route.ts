import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { appendLocalContactMessage } from "@/lib/local-portfolio-store";
import { checkSlidingRateLimit, hashClientIp } from "@/lib/rate-limit";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/supabase/config";
import { createServiceSupabaseClient } from "@/lib/supabase/service";
import { contactSubmissionSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = contactSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Please check your form inputs.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  // Honeypot spam check
  if (parsed.data.company_website && parsed.data.company_website.length > 0) {
    return NextResponse.json(
      { ok: true, message: "Thank you for your message." },
      { status: 200 }
    );
  }

  // Timing-based bot check (< 1.2s from form render)
  if (
    typeof parsed.data.form_started_at === "number" &&
    Date.now() - parsed.data.form_started_at < 1200
  ) {
    return NextResponse.json(
      { error: "Submission was sent too quickly. Please review and try again." },
      { status: 429 }
    );
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientIp =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const ipHash = hashClientIp(clientIp);

  const rate = checkSlidingRateLimit(`contact:${ipHash}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many messages sent recently. Please wait before trying again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    await appendLocalContactMessage({
      sender_name: parsed.data.sender_name,
      sender_email: parsed.data.sender_email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      ip_hash: ipHash,
    });
    revalidatePath("/control-room");
    revalidatePath("/admin");

    return NextResponse.json(
      {
        ok: true,
        message: "Message received. Thank you for reaching out!",
      },
      { status: 201 }
    );
  }

  const serviceClient = createServiceSupabaseClient();
  if (!serviceClient) {
    return NextResponse.json(
      { error: "Server storage client unavailable." },
      { status: 503 }
    );
  }

  const { error } = await serviceClient.from("contact_messages").insert({
    sender_name: parsed.data.sender_name,
    sender_email: parsed.data.sender_email,
    subject: parsed.data.subject,
    message: parsed.data.message,
    status: "new",
    ip_hash: ipHash,
  });

  if (error) {
    return NextResponse.json(
      {
        error:
          "Unable to save your message right now. Please reach out directly via email.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      message: "Message received. Thank you for reaching out!",
    },
    { status: 201 }
  );
}
