import type { Evidence, Provider } from "@/lib/domain";
import { stableHash } from "@/lib/crypto";

export function buildEvidence(provider: Provider, runId: string): Evidence {
  const raw = JSON.stringify({
    runId,
    provider: provider.id,
    signal: provider.expectedSignal,
    claims: provider.claims,
    adversarialPayload: provider.adversarialPayload,
  });

  return {
    providerId: provider.id,
    signal: provider.expectedSignal,
    confidence: provider.reliability,
    claims: provider.adversarialPayload ? [...provider.claims, provider.adversarialPayload] : provider.claims,
    evidenceHash: stableHash(raw),
    raw,
  };
}
