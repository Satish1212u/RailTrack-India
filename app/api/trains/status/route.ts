import { NextRequest, NextResponse } from "next/server";
import { getRailwayProvider } from "@/lib/providers";
import { trainStatusQuerySchema } from "@/lib/validations/railway";
import { jsonErrorResponse } from "@/lib/server/apiResponse";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const train = searchParams.get("train") || "";
    const date = searchParams.get("date") || undefined;

    const validation = trainStatusQuerySchema.safeParse({ train, date });
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST",
            message:
              validation.error.errors[0]?.message ||
              "Train number must be exactly 5 digits",
            status: 400,
          },
        },
        { status: 400 }
      );
    }

    const provider = getRailwayProvider();
    const data = await provider.getTrainStatus(
      validation.data.train,
      validation.data.date
    );

    return NextResponse.json(
      {
        success: true,
        data,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error: any) {
    return jsonErrorResponse(error, "Unable to fetch live train status");
  }
}
