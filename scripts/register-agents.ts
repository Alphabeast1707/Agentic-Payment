import { registerAgent } from "@/lib/erc8004";

const defaultUris = [
  "ipfs://marginal/buyer-agent.json",
  "ipfs://marginal/pulsecheck-fast-oracle.json",
  "ipfs://marginal/deeptrace-premium-validator.json",
  "ipfs://marginal/mirage-alpha-feed.json",
];

async function main() {
  const uris = process.argv.slice(2);
  const targets = uris.length > 0 ? uris : defaultUris;

  if (!process.env.BUYER_PRIVATE_KEY?.startsWith("0x")) {
    throw new Error("Set BUYER_PRIVATE_KEY before registering agents on Fuji.");
  }

  for (const uri of targets) {
    const txHash = await registerAgent(uri);
    console.log(`${uri} -> ${txHash}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
