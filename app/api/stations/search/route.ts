import { NextRequest, NextResponse } from "next/server";
import { getRailwayProvider } from "@/lib/providers";
import { z } from "zod";
import { jsonErrorResponse } from "@/lib/server/apiResponse";

const stationSearchSchema = z.object({
  q: z.string().trim().min(1, "Query is required").max(80),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";

    const validation = stationSearchSchema.safeParse({ q });
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST",
            message: "Station query is required",
            status: 400,
          },
        },
        { status: 400 }
      );
    }

    const provider = getRailwayProvider();
    const data = await provider.searchStation(validation.data.q);

    return NextResponse.json(
      {
        success: true,
        data,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error: any) {
    return jsonErrorResponse(error, "Failed to search stations");
  }
}
