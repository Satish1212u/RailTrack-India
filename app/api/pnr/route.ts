import { NextRequest, NextResponse } from "next/server";
import { getRailwayProvider } from "@/lib/providers";
import { pnrSchema } from "@/lib/validations/railway";
import { jsonErrorResponse } from "@/lib/server/apiResponse";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pnr = searchParams.get("pnr") || "";

    const validation = pnrSchema.safeParse(pnr);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST",
            message: validation.error.errors[0]?.message || "PNR must be exactly 10 digits",
            status: 400,
          },
        },
        { status: 400 }
      );
    }

    const provider = getRailwayProvider();
    if (!provider.getPnrStatus) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CREDENTIALS_REQUIRED",
            message:
              "Live PNR enquiry requires an authorized provider key (RAILRADAR_API_KEY or RAILWAY_API_KEY). You can verify directly on Indian Railways official PNR portal.",
            status: 503,
          },
        },
        { status: 503 }
      );
    }

    const data = await provider.getPnrStatus(validation.data);
    return NextResponse.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    return jsonErrorResponse(error, "Unable to fetch PNR status");
  }
}
