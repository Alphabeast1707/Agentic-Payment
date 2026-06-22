# Bugfix Requirements Document

## Introduction

The MARGINAL agentic payments dashboard currently hardcodes `mode: "demo"` in the API call (`app/page.tsx` line 103), preventing the system from running in live mode even when `PAYMENTS_MODE=live` is configured in `.env.local`. This bug makes the environment variable completely ineffective, as the UI ignores it and always sends "demo" mode to the procurement API. Users cannot switch to live mode for real Fuji blockchain transactions, despite having the infrastructure configured.

**Impact**: Users with funded wallets and proper environment configuration cannot execute real blockchain transactions because the UI forces demo mode regardless of their settings.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the user clicks "Run autonomous demo" with `PAYMENTS_MODE=live` set in `.env.local` THEN the system sends `mode: "demo"` to the API instead of "live"

1.2 WHEN the API receives the procurement request THEN the system always runs in demo mode with simulated transactions, ignoring the environment variable

1.3 WHEN the user has a funded wallet configured for live transactions THEN the system still uses demo wallets and does not execute real Fuji blockchain transactions

### Expected Behavior (Correct)

2.1 WHEN the application loads THEN the system SHALL read the payment mode from `getPaymentMode()` as the initial default mode

2.2 WHEN the user clicks the run button THEN the system SHALL send the currently selected mode to the API (respecting user's runtime selection or environment default)

2.3 WHEN the user switches mode via the UI toggle THEN the system SHALL update the mode state and use the new mode for subsequent API calls

2.4 WHEN the API receives a `mode: "live"` request with proper environment configuration THEN the system SHALL execute real Fuji blockchain transactions using configured wallets

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the user runs the procurement demo in demo mode THEN the system SHALL CONTINUE TO use deterministic demo wallets and simulated transactions

3.2 WHEN the API processes demo mode requests THEN the system SHALL CONTINUE TO generate deterministic transaction hashes without blockchain interaction

3.3 WHEN providers are discovered and quoted THEN the system SHALL CONTINUE TO follow the same discovery, quote scoring, and payment decision logic regardless of mode

3.4 WHEN ERC-8004 utility receipts are generated THEN the system SHALL CONTINUE TO calculate marginal utility and Brier scores identically in both modes

3.5 WHEN the procurement loop emits events THEN the system SHALL CONTINUE TO stream events to the UI with the same timing and structure

3.6 WHEN the dashboard displays metrics and provider cards THEN the system SHALL CONTINUE TO render all UI components with existing styles and layouts

---

## Bug Condition Analysis

### Bug Condition Function

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type ProcurementRequest
  OUTPUT: boolean
  
  // Returns true when the environment is configured for live mode
  // but the UI sends demo mode
  RETURN (process.env.PAYMENTS_MODE = "live") AND (X.mode = "demo")
END FUNCTION
```

### Property Specification

```pascal
// Property: Fix Checking - Mode Respect
FOR ALL X WHERE isBugCondition(X) DO
  result ← runProcurement'(X)
  ASSERT X.mode = getPaymentMode() OR X.mode = userSelectedMode
  ASSERT IF X.mode = "live" THEN result.usesRealTransactions = true
END FOR
```

### Preservation Goal

```pascal
// Property: Preservation Checking - Demo Mode Unchanged
FOR ALL X WHERE X.mode = "demo" DO
  ASSERT runProcurement(X) = runProcurement'(X)
END FOR
```

**Key Definitions:**
- **F**: `runDemo()` in current `app/page.tsx` - always sends `mode: "demo"`
- **F'**: Fixed `runDemo()` - sends user-selected mode or environment default
- **C(X)**: Requests where `PAYMENTS_MODE=live` but UI sends `mode: "demo"`
- **¬C(X)**: Requests with `mode: "demo"` (should preserve existing behavior exactly)
