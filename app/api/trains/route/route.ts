import { NextRequest, NextResponse } from "next/server";
import { getRailwayProvider } from "@/lib/providers";
import { trainNumberSchema } from "@/lib/validations/railway";
import { jsonErrorResponse } from "@/lib/server/apiResponse";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const train = searchParams.get("train") || "";

    const validation = trainNumberSchema.safeParse(train);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST",
            message: "Valid 5-digit train number is required",
            status: 400,
          },
        },
        { status: 400 }
      );
    }

    const provider = getRailwayProvider();
    const data = await provider.getTrainRoute(validation.data);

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
    return jsonErrorResponse(error, "Failed to fetch train route");
  }
}
