import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MARGINAL — Proof-of-Utility Agent Payments",
  description: "x402 + ERC-8004 autonomous evidence procurement demo on Avalanche Fuji.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
