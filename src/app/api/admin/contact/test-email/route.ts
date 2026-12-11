import { NextResponse } from "next/server";
import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import { verifyAdminApiRequest } from "@/lib/auth/admin";
import {
  getContactMailConfigurationStatus,
  sendContactNotificationEmail,
} from "@/lib/contact-mailer";
import { readLocalStore } from "@/lib/local-portfolio-store";

async function resolveOwnerEmail(
  supabase: ReturnType<typeof Object> | null
): Promise<string> {
  if (supabase && "from" in supabase && typeof supabase.from === "function") {
    const client = supabase as {
      from: (table: string) => {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            maybeSingle: () => Promise<{ data: { email?: string } | null }>;
          };
        };
      };
    };
    const res = await client
      .from("profiles")
      .select("email")
      .eq("slug", "primary")
      .maybeSingle();
    if (res.data?.email) return res.data.email;
  }

  const localState = await readLocalStore().catch(() => null);
  return localState?.profile.email ?? SEED_PORTFOLIO_DATA.profile.email;
}

export async function GET() {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const ownerEmail = await resolveOwnerEmail(auth.supabase);
  return NextResponse.json(getContactMailConfigurationStatus(ownerEmail));
}

export async function POST() {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const ownerEmail = await resolveOwnerEmail(auth.supabase);
  const config = getContactMailConfigurationStatus(ownerEmail);
  if (!config.configured) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Email delivery is not configured yet. Configure mail delivery credentials in your server environment.",
      },
      { status: 400 }
    );
  }

  const result = await sendContactNotificationEmail(
    {
      sender_name: "Portfolio Admin Test",
      sender_email: ownerEmail,
      subject: "Contact Notification Test",
      message: `This is a live test notification verifying email delivery to ${config.recipientEmail}.`,
    },
    ownerEmail
  );

  if (!result.delivered) {
    return NextResponse.json(
      {
        ok: false,
        error: result.errorMessage || "Failed to send test notification.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    provider: result.provider,
    recipientEmail: config.recipientEmail,
    message: `Test notification sent directly to ${config.recipientEmail}.`,
  });
}
