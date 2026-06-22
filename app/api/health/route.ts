import { NextResponse } from "next/server";
import { FUJI, getPaymentMode, X402_FACILITATOR_URL } from "@/lib/config";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    ok: true,
    mode: getPaymentMode(),
    network: FUJI.network,
    usdc: FUJI.usdc,
    facilitator: X402_FACILITATOR_URL,
  });
}
