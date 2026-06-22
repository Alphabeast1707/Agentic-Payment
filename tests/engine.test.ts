import { describe, expect, it } from "vitest";
import { runProcurement } from "@/lib/engine";

describe("MARGINAL procurement engine", () => {
  it("buys only positive-EV, reputable evidence and blocks the unsafe merchant", async () => {
    const result = await runProcurement({ mode: "demo", budgetUsd: 0.05 }, "http://localhost:3000");

    expect(result.decision).toBe("block");
    expect(result.accuracy).toBe(true);
    expect(result.spentUsd).toBeLessThanOrEqual(result.budgetUsd);
    expect(result.budgetViolations).toBe(0);
    expect(result.payments.map((payment) => payment.providerId)).toEqual(["pulse", "oracle"]);
    expect(result.payments.some((payment) => payment.providerId === "mirage")).toBe(false);
    expect(result.posteriorRisk).toBeGreaterThan(0.7);
    expect(result.utilityReceipts).toHaveLength(2);
    expect(result.utilityReceipts.find((receipt) => receipt.providerId === "oracle")?.value).toBeGreaterThan(0);
  });
});
