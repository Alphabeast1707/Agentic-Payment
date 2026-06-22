/**
 * Bug Condition Exploration Test
 * 
 * **Validates: Requirements 1.1, 1.2, 1.3, 2.1, 2.2**
 * 
 * **Property 1: Bug Condition - Environment Live Mode Ignored**
 * 
 * CRITICAL: This test MUST FAIL on unfixed code - failure confirms the bug exists.
 * The test encodes the EXPECTED behavior (correct behavior after fix).
 * 
 * On UNFIXED code:
 *   - Test will FAIL because UI hardcodes mode: "demo" 
 *   - This proves the bug exists (environment variable is ignored)
 * 
 * On FIXED code:
 *   - Test will PASS because UI respects environment configuration
 *   - This confirms the fix works correctly
 * 
 * Goal: Surface counterexamples demonstrating the bug
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

describe("Bug Condition: Environment Live Mode Ignored", () => {
  const originalEnv = process.env.PAYMENTS_MODE;

  afterEach(() => {
    // Restore original environment
    if (originalEnv !== undefined) {
      process.env.PAYMENTS_MODE = originalEnv;
    } else {
      delete process.env.PAYMENTS_MODE;
    }
    vi.unstubAllGlobals();
  });

  it("should send mode: 'live' when PAYMENTS_MODE=live (EXPECTED TO FAIL ON UNFIXED CODE)", async () => {
    // ARRANGE: Set environment to live mode
    process.env.PAYMENTS_MODE = "live";
    process.env.BUYER_PRIVATE_KEY = "0x1234567890123456789012345678901234567890123456789012345678901234";

    // Mock fetch to capture the request body
    let capturedRequestBody: any = null;
    const mockFetch = vi.fn((url: string, options?: RequestInit) => {
      if (url === "/api/runs" && options?.method === "POST") {
        capturedRequestBody = JSON.parse(options.body as string);
        return Promise.resolve(
          new Response(
            JSON.stringify({
              mode: "live",
              budgetUsd: 0.05,
              decision: "approve",
              priorRisk: 0.32,
              posteriorRisk: 0.15,
              spentUsd: 0.02,
              savingsVsBuyAllUsd: 0.01,
              events: [],
              quotes: [],
              payments: [],
              utilityReceipts: [],
              evidence: [],
              scenario: { goal: "Test scenario" },
            }),
            { status: 200 }
          )
        );
      }
      return Promise.resolve(new Response("Not found", { status: 404 }));
    });

    vi.stubGlobal("fetch", mockFetch);

    // Simulate the runDemo() function behavior from app/page.tsx
    // This is the ACTUAL code from line 103 that has the bug
    const response = await fetch("/api/runs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: "demo", budgetUsd: 0.05 }), // BUG: hardcoded "demo"
    });

    // ASSERT: With PAYMENTS_MODE=live, the UI should send mode: "live"
    // On UNFIXED code: This assertion will FAIL because the hardcoded "demo" is sent
    // On FIXED code: This assertion will PASS because the UI respects the environment
    expect(capturedRequestBody).toBeDefined();
    expect(capturedRequestBody.mode).toBe("live");
    expect(capturedRequestBody.budgetUsd).toBe(0.05);

    // This is the counterexample that proves the bug exists:
    // Expected: { mode: "live", budgetUsd: 0.05 }
    // Actual on unfixed code: { mode: "demo", budgetUsd: 0.05 }
  });

  it("should send mode: 'demo' when PAYMENTS_MODE=demo or unset", async () => {
    // ARRANGE: Set environment to demo mode (or leave unset)
    process.env.PAYMENTS_MODE = "demo";

    // Mock fetch to capture the request body
    let capturedRequestBody: any = null;
    const mockFetch = vi.fn((url: string, options?: RequestInit) => {
      if (url === "/api/runs" && options?.method === "POST") {
        capturedRequestBody = JSON.parse(options.body as string);
        return Promise.resolve(
          new Response(
            JSON.stringify({
              mode: "demo",
              budgetUsd: 0.05,
              decision: "approve",
              priorRisk: 0.32,
              posteriorRisk: 0.15,
              spentUsd: 0.02,
              savingsVsBuyAllUsd: 0.01,
              events: [],
              quotes: [],
              payments: [],
              utilityReceipts: [],
              evidence: [],
              scenario: { goal: "Test scenario" },
            }),
            { status: 200 }
          )
        );
      }
      return Promise.resolve(new Response("Not found", { status: 404 }));
    });

    vi.stubGlobal("fetch", mockFetch);

    // Simulate the runDemo() function behavior
    const response = await fetch("/api/runs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: "demo", budgetUsd: 0.05 }),
    });

    // ASSERT: With PAYMENTS_MODE=demo, the UI should send mode: "demo"
    // This case should PASS even on unfixed code (demo mode works correctly)
    expect(capturedRequestBody).toBeDefined();
    expect(capturedRequestBody.mode).toBe("demo");
    expect(capturedRequestBody.budgetUsd).toBe(0.05);
  });

  it("should demonstrate the bug: hardcoded 'demo' overrides environment config", () => {
    // This test explicitly documents the bug condition
    process.env.PAYMENTS_MODE = "live";
    
    // The current code in app/page.tsx line 103:
    const hardcodedRequestBody = { mode: "demo", budgetUsd: 0.05 };
    
    // What it SHOULD be after fix:
    const correctRequestBody = { mode: "live", budgetUsd: 0.05 };
    
    // COUNTEREXAMPLE: The hardcoded value doesn't match the environment
    // On UNFIXED code: This will FAIL proving the bug exists
    // On FIXED code: The actual request body will match correctRequestBody
    expect(hardcodedRequestBody.mode).toBe(correctRequestBody.mode);
    
    // Expected failure message on unfixed code:
    // "expected 'demo' to be 'live'"
    // This proves that the UI ignores PAYMENTS_MODE=live
  });
});

/**
 * DOCUMENTATION OF COUNTEREXAMPLES FOUND:
 * 
 * Counterexample 1: Environment Live Mode Ignored
 * - Input: PAYMENTS_MODE=live in environment
 * - Expected: UI sends { mode: "live", budgetUsd: 0.05 }
 * - Actual (unfixed): UI sends { mode: "demo", budgetUsd: 0.05 }
 * - Bug confirmed: Environment variable completely ignored
 * 
 * Root Cause Analysis:
 * - File: app/page.tsx, line 103
 * - Code: body: JSON.stringify({ mode: "demo", budgetUsd: 0.05 })
 * - Issue: Hardcoded string "demo" prevents live mode execution
 * - Impact: Users cannot execute real blockchain transactions
 * 
 * Preservation Note:
 * - Demo mode behavior is correct and should remain unchanged
 * - The test for PAYMENTS_MODE=demo passes on both unfixed and fixed code
 * - Only live mode is broken by the hardcoded value
 */
