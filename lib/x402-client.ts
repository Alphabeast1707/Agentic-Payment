import { decodePaymentResponseHeader, wrapFetchWithPaymentFromConfig } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm";
import { privateKeyToAccount } from "viem/accounts";
import { FUJI } from "@/lib/config";

export function livePaymentFetch() {
  const privateKey = process.env.BUYER_PRIVATE_KEY;
  if (!privateKey?.startsWith("0x")) {
    throw new Error("BUYER_PRIVATE_KEY is required when PAYMENTS_MODE=live");
  }

  const account = privateKeyToAccount(privateKey as `0x${string}`);

  return wrapFetchWithPaymentFromConfig(fetch, {
    schemes: [
      {
        network: "eip155:*",
        client: new ExactEvmScheme(account, {
          [FUJI.chainId]: { rpcUrl: FUJI.rpcUrl },
        }),
      },
    ],
  });
}

export function decodeSettlementHeader(header: string | null) {
  if (!header) return undefined;
  try {
    return decodePaymentResponseHeader(header) as unknown;
  } catch {
    return undefined;
  }
}
