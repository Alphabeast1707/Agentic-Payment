import type { Evidence, PaymentReceipt, Provider } from "@/lib/domain";
import { FUJI } from "@/lib/config";
import { stableHash } from "@/lib/crypto";
import { buildEvidence } from "@/lib/evidence";
import { decodeSettlementHeader, livePaymentFetch } from "@/lib/x402-client";

export type PurchaseResult = {
  evidence: Evidence;
  payment: PaymentReceipt;
};

export async function purchaseEvidence(args: {
  mode: "demo" | "live";
  baseUrl: string;
  provider: Provider;
  runId: string;
}): Promise<PurchaseResult> {
  const { mode, baseUrl, provider, runId } = args;

  if (mode === "demo") {
    const txHash = stableHash({ type: "demo-x402-settlement", runId, providerId: provider.id, amount: provider.priceUsd });
    return {
      evidence: buildEvidence(provider, runId),
      payment: {
        mode,
        providerId: provider.id,
        amountUsd: provider.priceUsd,
        network: FUJI.network,
        asset: FUJI.usdc,
        txHash,
        explorerUrl: `${FUJI.explorerTxBase}${txHash}`,
      },
    };
  }

  const payFetch = livePaymentFetch();
  const url = new URL(provider.endpointPath, baseUrl);
  const response = await payFetch(url.toString(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ runId }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`x402 provider purchase failed for ${provider.id}: ${response.status} ${body}`);
  }

  const evidence = (await response.json()) as Evidence;
  const settlementHeader = response.headers.get("PAYMENT-RESPONSE");
  const decoded = decodeSettlementHeader(settlementHeader) as { transaction?: string; txHash?: string } | undefined;
  const txHash = ((decoded?.transaction ?? decoded?.txHash) || stableHash({ runId, provider: provider.id, settlementHeader })) as `0x${string}`;

  return {
    evidence,
    payment: {
      mode,
      providerId: provider.id,
      amountUsd: provider.priceUsd,
      network: FUJI.network,
      asset: FUJI.usdc,
      txHash,
      settlementHeader,
      explorerUrl: `${FUJI.explorerTxBase}${txHash}`,
    },
  };
}
