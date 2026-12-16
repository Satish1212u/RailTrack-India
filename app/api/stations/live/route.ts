import { NextRequest, NextResponse } from "next/server";
import { getRailwayProvider } from "@/lib/providers";
import { stationBoardQuerySchema } from "@/lib/validations/railway";
import { jsonErrorResponse } from "@/lib/server/apiResponse";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code") || "";
    const type = (searchParams.get("type") as any) || "all";

    const validation = stationBoardQuerySchema.safeParse({ code, type });
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST",
            message:
              validation.error.errors[0]?.message ||
              "Valid station code is required",
            status: 400,
          },
        },
        { status: 400 }
      );
    }

    const provider = getRailwayProvider();
    const data = await provider.getStationBoard(validation.data.code);

    let filteredTrains = data.trains;
    if (validation.data.type === "arrivals") {
      filteredTrains = data.trains.filter((t) => t.type === "ARRIVAL");
    } else if (validation.data.type === "departures") {
      filteredTrains = data.trains.filter((t) => t.type === "DEPARTURE");
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          ...data,
          trains: filteredTrains,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  } catch (error: any) {
    return jsonErrorResponse(error, "Failed to fetch station board");
  }
}
