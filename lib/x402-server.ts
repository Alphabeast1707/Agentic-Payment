import { HTTPFacilitatorClient, x402ResourceServer } from "@x402/core/server";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import { FUJI, X402_FACILITATOR_URL } from "@/lib/config";

function usdToAtomic(amount: number) {
  return Math.round(amount * 1_000_000).toString();
}

const facilitatorClient = new HTTPFacilitatorClient({ url: X402_FACILITATOR_URL });

const fujiExactScheme = new ExactEvmScheme().registerMoneyParser(async (amount, network) => {
  if (network !== FUJI.network) return null;
  return {
    amount: usdToAtomic(amount),
    asset: FUJI.usdc,
    extra: {
      name: "USD Coin",
      version: "2",
      token: "usdc",
      decimals: 6,
    },
  };
});

export const x402Server = new x402ResourceServer(facilitatorClient).register(FUJI.network, fujiExactScheme);

export function providerRouteConfig(priceUsd: number, payTo: `0x${string}`, description: string) {
  return {
    accepts: {
      scheme: "exact" as const,
      price: `$${priceUsd.toFixed(3)}`,
      network: FUJI.network,
      payTo,
      maxTimeoutSeconds: 120,
    },
    description,
    mimeType: "application/json",
  };
}
