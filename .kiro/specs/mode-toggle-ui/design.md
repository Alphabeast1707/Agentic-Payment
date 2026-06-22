# Mode Toggle UI Bugfix Design

## Overview

This design addresses the bug where the MARGINAL dashboard hardcodes `mode: "demo"` in the procurement API call, preventing users from executing live Fuji blockchain transactions even when `PAYMENTS_MODE=live` is configured. The fix introduces a professional glassmorphism mode toggle UI component that allows runtime mode selection, validates live mode requirements, and provides visual feedback for the selected payment mode.

**Fix Strategy**: Create a React state-driven mode selector that reads the initial mode from a new `/api/config` endpoint, allows users to toggle between demo and live modes with appropriate warnings and validation, and passes the selected mode to the procurement API. The UI will use glassmorphism design with Syne/Instrument Sans typography, geometric icons, and micro-animations.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when `PAYMENTS_MODE=live` is set in `.env.local` but the UI sends `mode: "demo"` to the API
- **Property (P)**: The desired behavior - the UI should send the user-selected mode (or environment default) to the API
- **Preservation**: Existing demo mode behavior must remain unchanged - same deterministic wallets, same simulated transactions, same event flow
- **getPaymentMode()**: The function in `lib/config.ts` that returns "live" or "demo" based on `process.env.PAYMENTS_MODE`
- **runProcurement()**: The engine function in `lib/engine.ts` that executes the procurement loop with the specified mode
- **BUYER_PRIVATE_KEY**: Environment variable containing the buyer wallet's private key, required for live mode transactions
- **Glassmorphism**: UI design pattern using backdrop blur, transparency, and subtle borders to create a frosted glass effect
- **Mode Toggle**: UI control allowing users to switch between demo (simulated) and live (real blockchain) payment modes

## Bug Details

### Bug Condition

The bug manifests when a user has `PAYMENTS_MODE=live` configured in `.env.local` but the UI ignores this setting and always sends `mode: "demo"` to the procurement API. The `runDemo()` function in `app/page.tsx` (line 103) hardcodes `mode: "demo"` in the request body, making the environment variable completely ineffective.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type { envMode: string, uiMode: string }
  OUTPUT: boolean
  
  RETURN input.envMode = "live"
         AND input.uiMode = "demo"
         AND userHasConfiguredLiveMode = true
         AND uiSendsHardcodedDemo = true
END FUNCTION
```

### Examples

- **Example 1**: User sets `PAYMENTS_MODE=live` and `BUYER_PRIVATE_KEY=0xabc...` in `.env.local`, clicks "Run autonomous demo", expects real Fuji transactions, but system uses demo wallets and generates deterministic hashes
- **Example 2**: Developer configures live mode for testing real blockchain integration, but UI always shows "Mode: demo" pill and never executes actual settlements
- **Example 3**: User with funded wallet tries to test x402 payments on Fuji testnet, but procurement loop always uses `0x00000000000000000000000000000000bA5E0001` demo wallet
- **Edge case**: User has `PAYMENTS_MODE=live` but missing `BUYER_PRIVATE_KEY` - should show warning and disable live mode button

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Demo mode procurement must continue to work exactly as before with deterministic demo wallets
- Event streaming timeline must render with identical timing and structure
- Provider discovery, quote scoring, and payment decisions must follow the same logic
- ERC-8004 utility receipt generation must calculate marginal utility identically
- All existing UI components (hero card, provider grid, event timeline, receipts) must render unchanged
- CSS styling for existing elements must remain the same

**Scope:**
All inputs where `mode = "demo"` should be completely unaffected by this fix. This includes:
- Demo mode API requests and responses
- Deterministic transaction hash generation
- Demo wallet addresses in payment receipts
- Event generation and timing
- Metric calculations (risk, utility, savings)
- Provider card rendering and status indicators

## Hypothesized Root Cause

Based on the bug description and code analysis, the root causes are:

1. **Hardcoded Mode Value**: The `runDemo()` function in `app/page.tsx` line 103 explicitly sets `mode: "demo"` in the request body, ignoring any environment configuration

2. **No UI State for Mode**: The component has no React state (`useState`) to track the currently selected payment mode, making it impossible to switch modes at runtime

3. **Missing API Endpoint**: There is no GET `/api/config` endpoint to expose the backend payment mode configuration to the frontend, preventing the UI from reading the environment default

4. **No Mode Selection UI**: The dashboard lacks any toggle, switch, or selection control allowing users to choose between demo and live modes

5. **No Validation Logic**: There is no client-side validation checking if `BUYER_PRIVATE_KEY` is configured before allowing live mode selection

6. **No User Warnings**: There is no warning dialog or confirmation when switching to live mode, which could lead to accidental real transactions

## Correctness Properties

Property 1: Bug Condition - Mode Respect

_For any_ procurement request where the user has selected a payment mode (or uses the environment default), the fixed `runDemo()` function SHALL send the selected mode value to the POST `/api/runs` endpoint in the request body, ensuring the backend executes procurement in the correct mode (live for real transactions, demo for simulated transactions).

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

Property 2: Preservation - Demo Mode Behavior

_For any_ procurement request where the mode is "demo" (whether hardcoded or selected), the fixed code SHALL produce exactly the same result as the original code, preserving all existing demo mode behavior including deterministic wallets, simulated transactions, event generation, and UI rendering.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct:

**File**: `app/api/config/route.ts` (NEW)

**Function**: `GET /api/config`

**Specific Changes**:
1. **Create Config API Endpoint**: Add new route handler at `app/api/config/route.ts`
   - Import `getPaymentMode()` from `@/lib/config`
   - Export GET handler returning `{ mode: getPaymentMode(), hasPrivateKey: !!process.env.BUYER_PRIVATE_KEY }`
   - Use `NextResponse.json()` for response
   - Check `BUYER_PRIVATE_KEY` to determine if live mode is available

**File**: `app/page.tsx`

**Function**: `HomePage` component

**Specific Changes**:
1. **Add Mode State**: Add React state for mode selection
   - `const [mode, setMode] = useState<"demo" | "live">("demo")`
   - `const [canUseLiveMode, setCanUseLiveMode] = useState(false)`
   - `const [showLiveWarning, setShowLiveWarning] = useState(false)`

2. **Fetch Initial Mode**: Add useEffect to load config on mount
   - Fetch `/api/config` on component mount
   - Set `mode` state from response
   - Set `canUseLiveMode` based on `hasPrivateKey` from response
   - Handle errors gracefully (default to demo mode)

3. **Update runDemo Function**: Replace hardcoded mode with state variable
   - Change `body: JSON.stringify({ mode: "demo", budgetUsd: 0.05 })` 
   - To `body: JSON.stringify({ mode, budgetUsd: 0.05 })`
   - Remove hardcoded "demo" string

4. **Add Mode Toggle Handler**: Create handler for mode switching
   - `function handleModeToggle(newMode: "demo" | "live")` 
   - If switching to live mode, show warning dialog first
   - After confirmation, update mode state with `setMode(newMode)`
   - Validate `canUseLiveMode` before allowing live mode switch

5. **Add Warning Dialog Component**: Create modal for live mode confirmation
   - Inline component or extract to separate component
   - Show warning text: "Live mode will execute real blockchain transactions with real funds"
   - Confirm/Cancel buttons with proper styling
   - Use `showLiveWarning` state to control visibility

**File**: `app/globals.css`

**Function**: CSS Design System

**Specific Changes**:
1. **Add Google Fonts Import**: Import Syne and Instrument Sans at top of file
   - `@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;800&family=Instrument+Sans:wght@400;500;600&display=swap');`

2. **Add Navbar Styles**: Create glassmorphism navigation bar
   - `.navbar` - fixed/sticky positioning, backdrop-filter: blur(20px), rgba background
   - `.navbar-content` - flexbox layout, max-width constraint
   - `.mode-toggle-container` - flexbox for toggle and labels

3. **Add Mode Toggle Styles**: Define toggle switch component
   - `.mode-toggle` - pill-shaped container with border and glass background
   - `.mode-option` - individual mode button styles (demo/live)
   - `.mode-option.active` - active state with gradient background
   - Hover states with `transform: scale(1.02)` micro-animation
   - Focus rings using `outline` or `box-shadow`

4. **Add Animation Keyframes**: Define smooth transitions
   - `transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1)` for hover effects
   - Scale transforms on hover: `transform: scale(1.02)`
   - Focus ring animations with box-shadow transitions

5. **Add Warning Modal Styles**: Style confirmation dialog
   - `.modal-backdrop` - full-screen overlay with backdrop blur
   - `.modal-content` - centered card with glassmorphism
   - `.modal-buttons` - button container with spacing
   - Danger styling for live mode warning (red accent color)

6. **Update Typography**: Set Syne for headings, Instrument Sans for body
   - `h1, h2, h3 { font-family: 'Syne', sans-serif; }`
   - `body, button, input { font-family: 'Instrument Sans', sans-serif; }`
   - Maintain existing font weights and sizes

**File**: `app/layout.tsx` (OPTIONAL)

**Function**: Root layout

**Specific Changes** (if needed):
1. **Add Font Preconnect**: Improve Google Fonts loading performance
   - Add `<link rel="preconnect" href="https://fonts.googleapis.com" />`
   - Add `<link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin />`

### Component Structure

The navigation bar will be added at the top of the page with this structure:

```tsx
<nav className="navbar">
  <div className="navbar-content">
    <div className="mode-toggle-container">
      <div className="mode-toggle">
        <button 
          className={`mode-option ${mode === 'demo' ? 'active' : ''}`}
          onClick={() => handleModeToggle('demo')}
        >
          <span className="icon">◆</span> Demo
        </button>
        <button 
          className={`mode-option ${mode === 'live' ? 'active' : ''}`}
          onClick={() => handleModeToggle('live')}
          disabled={!canUseLiveMode}
        >
          <span className="icon">▲</span> Live
        </button>
      </div>
    </div>
    
    <div className="navbar-right">
      <span className="navbar-pill">Budget: {usd(result?.budgetUsd ?? 0.05)}</span>
      <span className="navbar-pill mode-indicator">
        Mode: <strong>{mode}</strong>
      </span>
    </div>
  </div>
</nav>
```

### Icon Selection

Using clean Unicode geometric symbols (no emojis):
- **Demo mode**: `◆` (diamond) - represents testing/simulation
- **Live mode**: `▲` (triangle) - represents active/real transactions
- Alternative: Import Lucide icons (TestTube2 for demo, Zap for live)

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code (UI always sends "demo" despite environment config), then verify the fix works correctly (UI respects mode selection) and preserves existing behavior (demo mode unchanged).

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm that the UI ignores `PAYMENTS_MODE=live` and always sends "demo" to the API.

**Test Plan**: Set `PAYMENTS_MODE=live` in `.env.local`, start the application, click "Run autonomous demo", and observe the network request payload. Run these tests on the UNFIXED code to confirm the hardcoded "demo" value is sent.

**Test Cases**:
1. **Environment Live Mode Ignored Test**: Set `PAYMENTS_MODE=live`, observe UI sends `mode: "demo"` (will fail on unfixed code)
2. **No Toggle UI Test**: Verify no mode selection control exists in the UI (will confirm bug exists on unfixed code)
3. **Result Mode Discrepancy Test**: After run completion, verify `result.mode` is "demo" despite environment being "live" (will fail on unfixed code)
4. **Demo Wallet Used in Live Config Test**: With `PAYMENTS_MODE=live`, verify demo wallet `0x00000000000000000000000000000000bA5E0001` is used instead of actual buyer wallet (will fail on unfixed code)

**Expected Counterexamples**:
- Network request shows `{"mode":"demo","budgetUsd":0.05}` even when `PAYMENTS_MODE=live`
- No UI control exists for mode selection
- Mode pill always displays "Mode: demo"
- Transaction hashes are deterministic demo hashes, not real Fuji transaction IDs

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds (environment configured for live mode), the fixed function produces the expected behavior (UI sends correct mode to API).

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := runDemo_fixed(input)
  ASSERT input.selectedMode = getPaymentMode() OR input.selectedMode = userChoice
  ASSERT apiRequest.body.mode = input.selectedMode
  ASSERT IF input.selectedMode = "live" THEN result.payments[0].mode = "live"
END FOR
```

**Test Cases**:
1. **Mode State Initialization Test**: Verify mode state is set from `/api/config` on mount
2. **Demo Mode Selection Test**: Select demo mode, click run, verify request body contains `mode: "demo"`
3. **Live Mode Selection Test**: Select live mode (with valid config), click run, verify request body contains `mode: "live"`
4. **Environment Default Test**: With `PAYMENTS_MODE=live` and no user toggle, verify mode initializes to "live"
5. **Live Mode Validation Test**: With missing `BUYER_PRIVATE_KEY`, verify live mode button is disabled
6. **Warning Dialog Test**: Switch to live mode, verify warning dialog appears before mode changes

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold (demo mode requests), the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE input.mode = "demo" DO
  ASSERT runDemo_original(input) = runDemo_fixed(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all demo mode inputs

**Test Plan**: Run procurement in demo mode with FIXED code, compare against baseline output captured from UNFIXED code. Verify deterministic wallets, transaction hashes, event structure, and timing are identical.

**Test Cases**:
1. **Demo Mode Request Body Preservation**: Observe that demo mode still sends `mode: "demo"` after fix
2. **Demo Wallet Preservation**: Verify `0x00000000000000000000000000000000bA5E0001` is still used in demo mode
3. **Deterministic Hash Preservation**: Verify transaction hashes match expected demo hashes (stable across runs)
4. **Event Timeline Preservation**: Verify event structure, timing (420ms increments), and content unchanged
5. **Metric Calculation Preservation**: Verify risk updates, utility scores, and savings calculations identical
6. **UI Rendering Preservation**: Verify provider cards, timeline, receipts render with same structure/styles

### Unit Tests

- Test `/api/config` endpoint returns correct mode from `getPaymentMode()`
- Test `/api/config` endpoint returns `hasPrivateKey: false` when `BUYER_PRIVATE_KEY` is unset
- Test mode state initialization from API response
- Test mode toggle handler updates state correctly
- Test live mode validation disables button when `canUseLiveMode` is false
- Test warning dialog opens when switching to live mode
- Test request body includes correct mode value after toggle

### Property-Based Tests

- Generate random mode selections (demo/live) and verify request body always matches selected mode
- Generate random environment configurations (with/without private key) and verify live mode availability
- Generate random button click sequences and verify mode state updates correctly
- Test that all demo mode properties (wallets, hashes, events) remain deterministic across many runs

### Integration Tests

- Test full flow: load page → mode initializes from API → toggle to live → warning appears → confirm → run procurement → verify live transactions
- Test full flow: load page with `PAYMENTS_MODE=live` → mode initializes to live → run procurement → verify real Fuji transactions
- Test full flow: toggle between demo and live multiple times → verify each run uses correct mode
- Test visual feedback: mode toggle active state, disabled state, hover animations work correctly
- Test glassmorphism navbar renders correctly with backdrop blur and transparency
