import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminApiRequest } from "@/lib/auth/admin";
import { fetchGitHubPublicData } from "@/lib/github";
import { getPortfolioData } from "@/lib/portfolio-data";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const requestedUsername = searchParams.get("username")?.trim();
  const forceRefresh = searchParams.get("refresh") === "1";

  const portfolio = await getPortfolioData();

  if (requestedUsername && requestedUsername !== portfolio.profile.github_username) {
    // Only authenticated admins can query arbitrary usernames via the proxy
    const adminCheck = await verifyAdminApiRequest();
    if (!adminCheck.ok) {
      return NextResponse.json(
        { error: "Only administrators may inspect unconfigured GitHub profiles." },
        { status: 403 }
      );
    }
  }

  const targetUsername = requestedUsername || portfolio.profile.github_username;
  if (!targetUsername) {
    return NextResponse.json(
      { error: "No GitHub username configured." },
      { status: 400 }
    );
  }

  // Public visitors only receive live profile/repos once ownership is verified in Admin
  if (!requestedUsername && !portfolio.profile.github_verified) {
    return NextResponse.json(
      {
        verified: false,
        username: targetUsername,
        profileUrl: portfolio.profile.github_profile_url,
        message:
          "GitHub profile ownership has not been confirmed by the portfolio administrator yet.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  }

  const result = await fetchGitHubPublicData(
    targetUsername,
    portfolio.siteSettings.github_cache_ttl_minutes,
    forceRefresh
  );

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.message,
        code: result.code,
        resetAt: result.resetAt ?? null,
      },
      { status: result.status }
    );
  }

  return NextResponse.json(
    {
      verified: portfolio.profile.github_verified,
      ...result,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
      },
    }
  );
}
