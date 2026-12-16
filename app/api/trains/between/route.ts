import { NextRequest, NextResponse } from "next/server";
import { getRailwayProvider } from "@/lib/providers";
import { trainsBetweenQuerySchema } from "@/lib/validations/railway";
import { jsonErrorResponse } from "@/lib/server/apiResponse";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";
    const date = searchParams.get("date") || undefined;

    const validation = trainsBetweenQuerySchema.safeParse({ from, to, date });
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST",
            message:
              validation.error.errors[0]?.message ||
              "Both 'from' and 'to' station codes are required",
            status: 400,
          },
        },
        { status: 400 }
      );
    }

    if (validation.data.from === validation.data.to) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST",
            message: "Origin and destination stations cannot be the same",
            status: 400,
          },
        },
        { status: 400 }
      );
    }

    const provider = getRailwayProvider();
    if (!provider.getTrainsBetweenStations) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "PROVIDER_UNAVAILABLE",
            message: "Trains between stations is unsupported by active provider",
            status: 501,
          },
        },
        { status: 501 }
      );
    }

    const data = await provider.getTrainsBetweenStations(
      validation.data.from,
      validation.data.to,
      validation.data.date
    );

    return NextResponse.json(
      {
        success: true,
        data,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=240",
        },
      }
    );
  } catch (error: any) {
    return jsonErrorResponse(error, "Failed to search trains between stations");
  }
}
