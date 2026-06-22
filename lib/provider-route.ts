import { NextRequest, NextResponse } from "next/server";
import { withX402 } from "@x402/next";
import { buildEvidence } from "@/lib/evidence";
import { findProvider } from "@/lib/providers";
import { getPaymentMode } from "@/lib/config";
import { providerRouteConfig, x402Server } from "@/lib/x402-server";
import type { ProviderId } from "@/lib/domain";

export function createProviderEvidenceRoute(providerId: ProviderId) {
  const provider = findProvider(providerId);
  if (!provider) throw new Error(`Unknown provider ${providerId}`);

  const handler = async (request: NextRequest) => {
    const body = (await request.json().catch(() => ({}))) as { runId?: string };
    const runId = body.runId ?? crypto.randomUUID();
    return NextResponse.json(buildEvidence(provider, runId));
  };

  if (getPaymentMode() !== "live") return handler;

  return withX402(
    handler,
    providerRouteConfig(provider.priceUsd, provider.wallet, `${provider.name} paid evidence endpoint`),
    x402Server,
  );
}
