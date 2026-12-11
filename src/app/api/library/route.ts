import { connection, NextResponse } from "next/server";
import { getPublicDigitalLibraryCatalog } from "@/lib/mega";
import { getPortfolioData } from "@/lib/portfolio-data";

export async function GET() {
  await connection();
  try {
    const portfolio = await getPortfolioData();
    if (portfolio.siteSettings.show_digital_library === false) {
      return NextResponse.json(
        {
          configured: false,
          hidden: true,
          items: [],
          folders: [],
          sourceMode: "unconfigured",
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
          },
        }
      );
    }

    const catalog = await getPublicDigitalLibraryCatalog();
    return NextResponse.json(
      {
        hidden: false,
        ...catalog,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        error: "Unable to connect to the Digital Library right now. Please try again shortly.",
      },
      { status: 502 }
    );
  }
}
