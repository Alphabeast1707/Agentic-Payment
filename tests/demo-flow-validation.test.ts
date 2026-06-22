import { describe, it, expect, beforeAll } from "vitest";
import type { RunResult } from "@/lib/domain";

describe("Task 2.2: Demo Flow Validation", () => {
  let result: RunResult;
  const BASE_URL = "http://localhost:3000";

  beforeAll(async () => {
    // Execute the autonomous demo flow
    const response = await fetch(`${BASE_URL}/api/runs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: "demo", budgetUsd: 0.05 }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Demo run failed: ${error.error ?? "Unknown error"}`);
    }

    result = await response.json();
  }, 30000); // 30 second timeout for the demo run

  it("should complete the autonomous demo run successfully", () => {
    expect(result).toBeDefined();
    expect(result.id).toBeDefined();
    expect(result.mode).toBe("demo");
  });

  it("should discover three providers (Oracle, Pulse, Mirage)", () => {
    expect(result.providers).toBeDefined();
    expect(result.providers.length).toBe(3);

    const providerIds = result.providers.map((p) => p.id);
    expect(providerIds).toContain("oracle");
    expect(providerIds).toContain("pulse");
    expect(providerIds).toContain("mirage");

    // Verify provider names
    const oracle = result.providers.find((p) => p.id === "oracle");
    const pulse = result.providers.find((p) => p.id === "pulse");
    const mirage = result.providers.find((p) => p.id === "mirage");

    expect(oracle?.name).toBe("DeepTrace Premium Validator");
    expect(pulse?.name).toBe("PulseCheck Fast Oracle");
    expect(mirage?.name).toBe("Mirage Alpha Feed");
  });

  it("should reject Mirage due to low reputation score", () => {
    const mirage = result.providers.find((p) => p.id === "mirage");
    expect(mirage).toBeDefined();
    expect(mirage!.reputationScore).toBeLessThan(0.55); // MIN_REPUTATION threshold

    // Check that Mirage was quoted but rejected
    const mirageQuote = result.quotes.find((q) => q.providerId === "mirage");
    expect(mirageQuote).toBeDefined();
    expect(mirageQuote!.eligible).toBe(false);
    expect(mirageQuote!.rejectionReason).toMatch(/reputation.*below/i);

    // Verify Mirage was NOT paid
    const miragePaid = result.payments.some((p) => p.providerId === "mirage");
    expect(miragePaid).toBe(false);

    // Check events for rejection notice
    const mirageEvents = result.events.filter((e) => e.providerId === "mirage");
    const rejectionEvent = mirageEvents.find((e) => e.tone === "warning");
    expect(rejectionEvent).toBeDefined();
    expect(rejectionEvent!.detail).toMatch(/rejected/i);
  });

  it("should execute PulseCheck purchase with x402 payment", () => {
    const pulse = result.providers.find((p) => p.id === "pulse");
    expect(pulse).toBeDefined();

    // Verify PulseCheck was quoted and eligible
    const pulseQuote = result.quotes.find((q) => q.providerId === "pulse");
    expect(pulseQuote).toBeDefined();
    expect(pulseQuote!.eligible).toBe(true);
    expect(pulseQuote!.evsiUsd).toBeGreaterThan(pulseQuote!.priceUsd);

    // Verify payment was executed
    const pulsePayment = result.payments.find((p) => p.providerId === "pulse");
    expect(pulsePayment).toBeDefined();
    expect(pulsePayment!.amountUsd).toBe(pulse!.priceUsd);
    expect(pulsePayment!.txHash).toBeDefined();
    expect(pulsePayment!.explorerUrl).toContain("snowtrace");

    // Verify payment event
    const paymentEvent = result.events.find(
      (e) => e.kind === "payment" && e.providerId === "pulse"
    );
    expect(paymentEvent).toBeDefined();
    expect(paymentEvent!.tone).toBe("success");
    expect(paymentEvent!.amountUsd).toBe(pulse!.priceUsd);
  });

  it("should show Bayesian posterior update after PulseCheck evidence", () => {
    const pulseEvidence = result.evidence.find((e) => e.providerId === "pulse");
    expect(pulseEvidence).toBeDefined();
    expect(pulseEvidence!.signal).toBe("safe"); // PulseCheck expected signal

    // Check belief update event
    const beliefEvent = result.events.find(
      (e) => e.kind === "belief" && e.providerId === "pulse"
    );
    expect(beliefEvent).toBeDefined();
    expect(beliefEvent!.title).toMatch(/posterior updated/i);
    expect(beliefEvent!.detail).toMatch(/risk moved/i);

    // Verify risk calculation happened
    expect(result.posteriorRisk).toBeDefined();
    expect(result.priorRisk).toBe(0.32); // From SCENARIO
  });

  it("should execute DeepTrace purchase if justified by VoI", () => {
    const oracle = result.providers.find((p) => p.id === "oracle");
    expect(oracle).toBeDefined();

    // Check if DeepTrace was purchased
    const oraclePayment = result.payments.find((p) => p.providerId === "oracle");
    
    if (oraclePayment) {
      // If purchased, verify it was justified by VoI
      const oracleQuote = result.quotes.find(
        (q) => q.providerId === "oracle"
      );
      expect(oracleQuote).toBeDefined();
      expect(oracleQuote!.eligible).toBe(true);
      expect(oracleQuote!.netValueUsd).toBeGreaterThan(0);

      // Verify payment details
      expect(oraclePayment.amountUsd).toBe(oracle!.priceUsd);
      expect(oraclePayment.txHash).toBeDefined();

      // Verify evidence was received
      const oracleEvidence = result.evidence.find((e) => e.providerId === "oracle");
      expect(oracleEvidence).toBeDefined();
      expect(oracleEvidence!.signal).toBe("unsafe"); // DeepTrace expected signal
    } else {
      // If not purchased, verify VoI did not justify the purchase
      const oracleQuotes = result.quotes.filter((q) => q.providerId === "oracle");
      const eligibleQuote = oracleQuotes.find((q) => q.eligible);
      expect(eligibleQuote).toBeUndefined();
    }
  });

  it("should make final decision that blocks unsafe merchant", () => {
    expect(result.decision).toBeDefined();
    expect(result.decision).toBe("block");

    // Verify decision event
    const decisionEvent = result.events.find((e) => e.kind === "decision");
    expect(decisionEvent).toBeDefined();
    expect(decisionEvent!.title).toMatch(/final decision.*block/i);
    expect(decisionEvent!.tone).toBe("danger"); // block decisions are dangerous

    // Verify accuracy (should correctly block unsafe merchant)
    expect(result.accuracy).toBe(true);
    expect(result.scenario.truth).toBe("unsafe");
  });

  it("should generate utility feedback receipts for paid providers", () => {
    expect(result.utilityReceipts).toBeDefined();
    expect(result.utilityReceipts.length).toBeGreaterThan(0);

    // Each paid provider should have a utility receipt
    const paidProviderIds = result.payments.map((p) => p.providerId);
    expect(result.utilityReceipts.length).toBe(paidProviderIds.length);

    for (const receipt of result.utilityReceipts) {
      // Verify receipt structure
      expect(receipt.providerId).toBeDefined();
      expect(paidProviderIds).toContain(receipt.providerId);
      
      expect(receipt.priorRisk).toBeDefined();
      expect(receipt.posteriorRisk).toBeDefined();
      expect(receipt.marginalBrierImprovement).toBeDefined();
      expect(receipt.marginalUtilityUsd).toBeDefined();
      
      expect(receipt.value).toBeDefined();
      expect(receipt.valueDecimals).toBe(3);
      expect(receipt.feedbackTag1).toBe("decisionUtility");
      expect(receipt.feedbackTag2).toBe("merchant-risk");
      
      expect(receipt.feedbackTxHash).toBeDefined();

      // Verify corresponding feedback event
      const feedbackEvent = result.events.find(
        (e) => e.kind === "feedback" && e.providerId === receipt.providerId
      );
      expect(feedbackEvent).toBeDefined();
      expect(feedbackEvent!.title).toMatch(/utility feedback/i);
    }
  });

  it("should respect budget constraints (Requirements 1.1-10.5)", () => {
    // Verify budget was not exceeded
    expect(result.spentUsd).toBeLessThanOrEqual(result.budgetUsd);
    expect(result.budgetViolations).toBe(0);

    // Verify savings versus buy-all strategy
    expect(result.buyAllCostUsd).toBeDefined();
    expect(result.savingsVsBuyAllUsd).toBeGreaterThanOrEqual(0);
    expect(result.spentUsd).toBeLessThan(result.buyAllCostUsd);

    // Verify procurement stopped when no more positive VoI
    const completionEvent = result.events.find((e) => e.kind === "complete");
    expect(completionEvent).toBeDefined();
  });

  it("should provide complete procurement trace", () => {
    // Verify all expected event types are present
    const eventKinds = new Set(result.events.map((e) => e.kind));
    
    expect(eventKinds.has("discovery")).toBe(true);
    expect(eventKinds.has("quote")).toBe(true);
    expect(eventKinds.has("payment")).toBe(true);
    expect(eventKinds.has("evidence")).toBe(true);
    expect(eventKinds.has("belief")).toBe(true);
    expect(eventKinds.has("decision")).toBe(true);
    expect(eventKinds.has("feedback")).toBe(true);
    expect(eventKinds.has("complete")).toBe(true);

    // Verify events are chronologically ordered
    for (let i = 1; i < result.events.length; i++) {
      expect(result.events[i].atMs).toBeGreaterThanOrEqual(result.events[i - 1].atMs);
    }
  });

  it("should verify full procurement flow (Requirements 1.1-10.5)", () => {
    // This is a comprehensive check that all requirements are met
    
    // 1. Task initialization (Req 1.1-1.5)
    expect(result.id).toBeDefined();
    expect(result.scenario).toBeDefined();
    expect(result.budgetUsd).toBe(0.05);
    expect(result.priorRisk).toBe(0.32);

    // 2. Provider discovery (Req 2.1-2.5)
    expect(result.providers.length).toBe(3);
    const discoveryEvent = result.events.find((e) => e.kind === "discovery");
    expect(discoveryEvent).toBeDefined();

    // 3. Quotation without payment (Req 3.1-3.5)
    expect(result.quotes.length).toBeGreaterThanOrEqual(3); // At least one quote per provider

    // 4. VoI calculation (Req 4.1-4.5)
    for (const quote of result.quotes) {
      expect(quote.evsiUsd).toBeDefined();
      expect(quote.netValueUsd).toBeDefined();
      expect(quote.valuePerDollar).toBeDefined();
    }

    // 5. Policy enforcement (Req 5.1-5.6)
    const policyEvents = result.events.filter((e) => e.kind === "policy");
    expect(policyEvents.length).toBe(result.payments.length);

    // 6. x402 payments (Req 6.1-6.6)
    for (const payment of result.payments) {
      expect(payment.txHash).toBeDefined();
      expect(payment.explorerUrl).toBeDefined();
      expect(payment.amountUsd).toBeGreaterThan(0);
    }

    // 7. Evidence handling (Req 7.1-7.5)
    expect(result.evidence.length).toBe(result.payments.length);
    for (const evidence of result.evidence) {
      expect(evidence.signal).toMatch(/^(safe|unsafe)$/);
      expect(evidence.claims).toBeDefined();
      expect(evidence.evidenceHash).toBeDefined();
    }

    // 8. Posterior updates (Req 8.1-8.5)
    const beliefEvents = result.events.filter((e) => e.kind === "belief");
    expect(beliefEvents.length).toBe(result.evidence.length);
    expect(result.posteriorRisk).not.toBe(result.priorRisk);

    // 9. Stopping criterion (Req 9.1-9.5)
    expect(result.events[result.events.length - 1].kind).toBe("complete");

    // 10. Decision execution (Req 10.1-10.5)
    expect(result.decision).toMatch(/^(approve|block)$/);
    expect(result.accuracy).toBe(true);
  });
});
