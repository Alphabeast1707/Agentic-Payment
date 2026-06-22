import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { avalancheFuji } from "viem/chains";
import { FUJI } from "@/lib/config";
import { stableHash } from "@/lib/crypto";
import type { Provider, UtilityReceipt } from "@/lib/domain";

export const reputationAbi = [
  {
    type: "function",
    name: "giveFeedback",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agentId", type: "uint256" },
      { name: "value", type: "int128" },
      { name: "valueDecimals", type: "uint8" },
      { name: "tag1", type: "string" },
      { name: "tag2", type: "string" },
      { name: "endpoint", type: "string" },
      { name: "feedbackURI", type: "string" },
      { name: "feedbackHash", type: "bytes32" },
    ],
    outputs: [],
  },
] as const;

export const identityAbi = [
  {
    type: "function",
    name: "register",
    stateMutability: "nonpayable",
    inputs: [{ name: "agentURI", type: "string" }],
    outputs: [{ name: "agentId", type: "uint256" }],
  },
  {
    type: "function",
    name: "getAgentWallet",
    stateMutability: "view",
    inputs: [{ name: "agentId", type: "uint256" }],
    outputs: [{ name: "wallet", type: "address" }],
  },
] as const;

export function publicClient() {
  return createPublicClient({
    chain: avalancheFuji,
    transport: http(FUJI.rpcUrl),
  });
}

export function walletClient() {
  const privateKey = process.env.BUYER_PRIVATE_KEY;
  if (!privateKey?.startsWith("0x")) {
    throw new Error("BUYER_PRIVATE_KEY is required for live ERC-8004 writes");
  }
  const account = privateKeyToAccount(privateKey as `0x${string}`);
  return createWalletClient({
    account,
    chain: avalancheFuji,
    transport: http(FUJI.rpcUrl),
  });
}

export async function publishUtilityFeedback(args: {
  mode: "demo" | "live";
  provider: Provider;
  receipt: UtilityReceipt;
  endpoint: string;
}) {
  const { mode, provider, receipt, endpoint } = args;
  const feedbackHash = stableHash({ providerId: provider.id, receipt, endpoint });

  if (mode === "demo") {
    return stableHash({ type: "demo-erc8004-feedback", providerId: provider.id, feedbackHash });
  }

  const wallet = walletClient();
  return wallet.writeContract({
    address: FUJI.reputationRegistry,
    abi: reputationAbi,
    functionName: "giveFeedback",
    args: [
      BigInt(provider.agentId),
      BigInt(receipt.value),
      receipt.valueDecimals,
      receipt.feedbackTag1,
      receipt.feedbackTag2,
      endpoint,
      "",
      feedbackHash,
    ],
  });
}

export async function registerAgent(agentURI: string) {
  const wallet = walletClient();
  return wallet.writeContract({
    address: FUJI.identityRegistry,
    abi: identityAbi,
    functionName: "register",
    args: [agentURI],
  });
}
