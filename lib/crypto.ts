import { keccak256, stringToHex } from "viem";

export function stableHash(value: unknown): `0x${string}` {
  return keccak256(stringToHex(JSON.stringify(value)));
}

export function shortHash(hash: string) {
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}

export function formatUsd(value: number, digits = 3) {
  return `$${value.toFixed(digits)}`;
}

export function pct(value: number, digits = 1) {
  return `${(value * 100).toFixed(digits)}%`;
}
