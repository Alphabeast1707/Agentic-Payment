export const FUJI = {
  chainId: Number(process.env.FUJI_CHAIN_ID ?? 43113),
  network: `eip155:${process.env.FUJI_CHAIN_ID ?? 43113}` as `${string}:${string}`,
  legacyNetwork: "avalanche-fuji",
  rpcUrl: process.env.FUJI_RPC_URL ?? "https://api.avax-test.network/ext/bc/C/rpc",
  usdc: (process.env.FUJI_USDC_ADDRESS ??
    "0x5425890298aed601595a70AB815c96711a31Bc65") as `0x${string}`,
  explorerTxBase: "https://testnet.snowtrace.io/tx/",
  identityRegistry: (process.env.ERC8004_IDENTITY_REGISTRY ??
    "0x8004A818BFB912233c491871b3d84c89A494BD9e") as `0x${string}`,
  reputationRegistry: (process.env.ERC8004_REPUTATION_REGISTRY ??
    "0x8004B663056A597Dffe9eCcC1965A193B7388713") as `0x${string}`,
};

export const X402_FACILITATOR_URL =
  process.env.X402_FACILITATOR_URL ?? "https://facilitator.ultravioletadao.xyz";

export function getPaymentMode(): "demo" | "live" {
  return process.env.PAYMENTS_MODE === "live" ? "live" : "demo";
}

export const DEMO_WALLETS = {
  buyer: "0x00000000000000000000000000000000bA5E0001" as `0x${string}`,
  pulse: "0x00000000000000000000000000000000bA5E1001" as `0x${string}`,
  oracle: "0x00000000000000000000000000000000bA5E1002" as `0x${string}`,
  mirage: "0x00000000000000000000000000000000bA5E1003" as `0x${string}`,
};

export function providerWallet(envName: string, fallback: `0x${string}`): `0x${string}` {
  const value = process.env[envName];
  return value && value.startsWith("0x") ? (value as `0x${string}`) : fallback;
}
