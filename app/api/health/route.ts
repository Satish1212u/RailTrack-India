import { NextResponse } from "next/server";
import { getPublicProviderCapabilities } from "@/lib/server/env";
import { getProviderHealthSnapshot } from "@/lib/server/health";
import { getISTNowParts } from "@/lib/time/ist";

export async function GET() {
  const capabilities = getPublicProviderCapabilities();
  const providers = getProviderHealthSnapshot();
  const istNow = getISTNowParts();

  return NextResponse.json(
    {
      success: true,
      data: {
        status: "OK",
        istTime: `${istNow.isoDate} ${istNow.timeHHmm} IST`,
        capabilities,
        providers,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
