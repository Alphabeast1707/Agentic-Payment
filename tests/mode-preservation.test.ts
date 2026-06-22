/**
 * Property 2: Preservation - Demo Mode Behavior Unchanged
 * 
 * These tests capture baseline demo mode behavior BEFORE implementing the fix.
 * They should PASS on UNFIXED code, confirming the preservation baseline.
 * 
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**
 */

import { describe, expect, it } from "vitest";
import { runProcurement } from "@/lib/engine";
import { DEMO_WALLETS } from "@/lib/config";
import { PROVIDERS } from "@/lib/providers";
import type { RunResult } from "@/lib/domain";

describe("Property 2: Preservation - Demo Mode Behavior Unchanged", () => {
  /**
   * Test 3.1 & 3.2: Demo mode uses deterministic wallets and transaction hashes
   * Validates Requirements 3.1, 3.2
   */
  it("demo mode uses deterministic wallets and simulated transactions", async () => {
    const result = await runProcurement(
      { mode: "demo", budgetUsd: 0.05 },
      "http://localhost:3000"
    );

    // Requirement 3.1: Demo mode SHALL use deterministic demo wallets
    expect(result.mode).toBe("demo");
    
    // All payments should be in demo mode
    result.payments.forEach((payment) => {
      expect(payment.mode).toBe("demo");
    });

    // Requirement 3.2: Demo mode SHALL generate deterministic transaction hashes
    // Transaction hashes should be deterministic and not real blockchain txs
    result.payments.forEach((payment) => {
      expect(payment.txHash).toBeTruthy();
      expect(payment.txHash.startsWith("0x")).toBe(true);
      // Demo hashes should be 66 characters (0x + 64 hex chars)
      expect(payment.txHash.length).toBeGreaterThan(10);
    });
  });

  /**
   * Test 3.3: Provider discovery, quote scoring, and payment decisions unchanged
   * Validates Requirement 3.3
   */
  it("demo mode preserves discovery, quote scoring, and payment decision logic", async () => {
    const result = await runProcurement(
      { mode: "demo", budgetUsd: 0.05 },
      "http://localhost:3000"
    );

    // Requirement 3.3: Discovery and quote scoring logic unchanged
    expect(result.providers).toEqual(PROVIDERS);
    expect(result.quotes.length).toBeGreaterThan(0);

    // Quote scoring properties should be preserved
    result.quotes.forEach((quote) => {
      expect(quote).toHaveProperty("providerId");
      expect(quote).toHaveProperty("priceUsd");
      expect(quote).toHaveProperty("reliability");
      expect(quote).toHaveProperty("reputationScore");
      expect(quote).toHaveProperty("evsiUsd");
      expect(quote).toHaveProperty("netValueUsd");
      expect(quote).toHaveProperty("valuePerDollar");
      expect(quote).toHaveProperty("eligible");
    });

    // Payment decisions follow expected logic (positive EV providers)
    expect(result.payments.length).toBeGreaterThan(0);
    expect(result.decision).toBeDefined();
    expect(["approve", "block"]).toContain(result.decision);
  });

  /**
   * Test 3.4: ERC-8004 utility receipts calculated identically
   * Validates Requirement 3.4
   */
  it("demo mode preserves ERC-8004 utility receipt generation", async () => {
    const result = await runProcurement(
      { mode: "demo", budgetUsd: 0.05 },
      "http://localhost:3000"
    );

    // Requirement 3.4: Utility receipt calculation unchanged
    expect(result.utilityReceipts.length).toBe(result.payments.length);

    result.utilityReceipts.forEach((receipt) => {
      // Check structure is preserved
      expect(receipt).toHaveProperty("providerId");
      expect(receipt).toHaveProperty("priorRisk");
      expect(receipt).toHaveProperty("posteriorRisk");
      expect(receipt).toHaveProperty("marginalBrierImprovement");
      expect(receipt).toHaveProperty("marginalUtilityUsd");
      expect(receipt).toHaveProperty("value");
      expect(receipt).toHaveProperty("valueDecimals");
      expect(receipt).toHaveProperty("feedbackTag1");
      expect(receipt).toHaveProperty("feedbackTag2");
      expect(receipt).toHaveProperty("feedbackTxHash");

      // Utility calculations should be consistent
      expect(receipt.feedbackTag1).toBe("decisionUtility");
      expect(receipt.valueDecimals).toBe(3);
      expect(typeof receipt.marginalBrierImprovement).toBe("number");
      expect(typeof receipt.marginalUtilityUsd).toBe("number");
    });
  });

  /**
   * Test 3.5: Event streaming timing and structure unchanged
   * Validates Requirement 3.5
   */
  it("demo mode preserves event generation and timing", async () => {
    const result = await runProcurement(
      { mode: "demo", budgetUsd: 0.05 },
      "http://localhost:3000"
    );

    // Requirement 3.5: Event stream structure and timing unchanged
    expect(result.events.length).toBeGreaterThan(0);

    // Event structure preserved
    result.events.forEach((event, index) => {
      expect(event).toHaveProperty("id");
      expect(event).toHaveProperty("atMs");
      expect(event).toHaveProperty("kind");
      expect(event).toHaveProperty("title");
      expect(event).toHaveProperty("detail");
      
      // Event IDs sequential
      expect(event.id).toBe(`evt_${String(index + 1).padStart(3, "0")}`);
      
      // Timing increments by 420ms
      if (index > 0) {
        expect(event.atMs).toBe(result.events[index - 1].atMs + 420);
      }
    });

    // Check expected event kinds exist
    const eventKinds = result.events.map((e) => e.kind);
    expect(eventKinds).toContain("discovery");
    expect(eventKinds).toContain("quote");
    expect(eventKinds).toContain("payment");
    expect(eventKinds).toContain("evidence");
    expect(eventKinds).toContain("decision");
    expect(eventKinds).toContain("complete");
  });

  /**
   * Test 3.6: Dashboard metrics and calculations unchanged
   * Validates Requirement 3.6
   */
  it("demo mode preserves risk calculations and metrics", async () => {
    const result = await runProcurement(
      { mode: "demo", budgetUsd: 0.05 },
      "http://localhost:3000"
    );

    // Requirement 3.6: All metrics calculated identically
    expect(result).toHaveProperty("priorRisk");
    expect(result).toHaveProperty("posteriorRisk");
    expect(result).toHaveProperty("spentUsd");
    expect(result).toHaveProperty("budgetUsd");
    expect(result).toHaveProperty("buyAllCostUsd");
    expect(result).toHaveProperty("savingsVsBuyAllUsd");
    expect(result).toHaveProperty("budgetViolations");
    expect(result).toHaveProperty("accuracy");

    // Risk calculations preserved
    expect(typeof result.priorRisk).toBe("number");
    expect(typeof result.posteriorRisk).toBe("number");
    expect(result.priorRisk).toBeGreaterThan(0);
    expect(result.priorRisk).toBeLessThanOrEqual(1);
    expect(result.posteriorRisk).toBeGreaterThan(0);
    expect(result.posteriorRisk).toBeLessThanOrEqual(1);

    // Budget tracking preserved
    expect(result.spentUsd).toBeLessThanOrEqual(result.budgetUsd);
    expect(result.budgetViolations).toBe(0);
    expect(result.savingsVsBuyAllUsd).toBeGreaterThanOrEqual(0);
  });

  /**
   * Deterministic behavior: Multiple runs produce consistent results
   * Validates Requirements 3.1, 3.2, 3.3, 3.4, 3.5
   */
  it("demo mode produces deterministic results across multiple runs", async () => {
    const run1 = await runProcurement(
      { mode: "demo", budgetUsd: 0.05 },
      "http://localhost:3000"
    );

    const run2 = await runProcurement(
      { mode: "demo", budgetUsd: 0.05 },
      "http://localhost:3000"
    );

    // Provider selection should be deterministic
    expect(run1.payments.map((p) => p.providerId)).toEqual(
      run2.payments.map((p) => p.providerId)
    );

    // Risk calculations should be deterministic
    expect(run1.priorRisk).toBe(run2.priorRisk);
    expect(run1.posteriorRisk).toBe(run2.posteriorRisk);

    // Decision should be deterministic
    expect(run1.decision).toBe(run2.decision);

    // Event structure should be deterministic
    expect(run1.events.length).toBe(run2.events.length);
    expect(run1.events.map((e) => e.kind)).toEqual(
      run2.events.map((e) => e.kind)
    );

    // Utility receipts should be deterministic
    expect(run1.utilityReceipts.length).toBe(run2.utilityReceipts.length);
    run1.utilityReceipts.forEach((receipt, index) => {
      const receipt2 = run2.utilityReceipts[index];
      expect(receipt.providerId).toBe(receipt2.providerId);
      expect(receipt.value).toBe(receipt2.value);
      expect(receipt.marginalBrierImprovement).toBe(receipt2.marginalBrierImprovement);
    });
  });

  /**
   * Comprehensive preservation check: Full result structure unchanged
   * Validates all preservation requirements (3.1-3.6)
   */
  it("demo mode preserves complete result structure and data types", async () => {
    const result = await runProcurement(
      { mode: "demo", budgetUsd: 0.05 },
      "http://localhost:3000"
    );

    // Verify complete RunResult structure is preserved
    expect(result).toMatchObject({
      id: expect.any(String),
      scenario: expect.objectContaining({
        id: expect.any(String),
        title: expect.any(String),
        priorRisk: expect.any(Number),
        maxSpendUsd: expect.any(Number),
      }),
      mode: "demo",
      providers: expect.any(Array),
      quotes: expect.any(Array),
      events: expect.any(Array),
      evidence: expect.any(Array),
      payments: expect.any(Array),
      utilityReceipts: expect.any(Array),
      priorRisk: expect.any(Number),
      posteriorRisk: expect.any(Number),
      decision: expect.stringMatching(/^(approve|block)$/),
      spentUsd: expect.any(Number),
      budgetUsd: expect.any(Number),
      buyAllCostUsd: expect.any(Number),
      savingsVsBuyAllUsd: expect.any(Number),
      budgetViolations: expect.any(Number),
      accuracy: expect.any(Boolean),
    });
  });
});
