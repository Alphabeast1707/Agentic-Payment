import { NextResponse } from "next/server";
import { getPaymentMode } from "@/lib/config";

export const runtime = "nodejs";

export async function GET() {
  const mode = getPaymentMode();
  const hasPrivateKey = !!process.env.BUYER_PRIVATE_KEY;

  return NextResponse.json({
    mode,
    hasPrivateKey,
  });
}
