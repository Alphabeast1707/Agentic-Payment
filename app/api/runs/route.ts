import { NextRequest, NextResponse } from "next/server";
import { runProcurement } from "@/lib/engine";
import type { RunRequest } from "@/lib/domain";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as RunRequest;
  const baseUrl = new URL(request.url).origin;

  try {
    const result = await runProcurement(body, baseUrl);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown procurement error",
      },
      { status: 500 },
    );
  }
}
