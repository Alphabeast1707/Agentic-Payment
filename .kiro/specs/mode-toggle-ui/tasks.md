# Implementation Plan

## Overview

This implementation plan addresses the bug where the MARGINAL dashboard hardcodes `mode: "demo"` in the procurement API call, preventing users from executing live Fuji blockchain transactions. The fix introduces a glassmorphism mode toggle UI that allows runtime mode selection, validates live mode requirements, and passes the selected mode to the procurement API.

The workflow follows the bug condition methodology:
1. **Explore** - Write tests BEFORE fix to understand the bug (Bug Condition)
2. **Preserve** - Write tests for non-buggy behavior (Preservation Requirements)
3. **Implement** - Apply the fix with understanding (Expected Behavior)
4. **Validate** - Verify fix works and doesn't break anything

## Tasks

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Environment Live Mode Ignored
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists (UI always sends "demo" despite `PAYMENTS_MODE=live`)
  - **Scoped PBT Approach**: Scope the property to the concrete failing case: environment configured for live mode, but UI hardcodes demo mode in request body
  - Test that when `PAYMENTS_MODE=live` is set, the UI still sends `mode: "demo"` in the API request body (from Bug Condition in design)
  - Create test file `tests/mode-toggle-bug.test.ts` that:
    - Sets `process.env.PAYMENTS_MODE = "live"`
    - Mocks the `/api/runs` endpoint to capture request body
    - Simulates button click that triggers `runDemo()`
    - Asserts that request body contains `mode: "demo"` (hardcoded value)
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS with assertion error showing `mode: "demo"` when it should be "live" (this is correct - it proves the bug exists)
  - Document counterexamples found: "With PAYMENTS_MODE=live, UI sends {mode: 'demo', budgetUsd: 0.05} instead of respecting environment config"
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2_

- [ ] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Demo Mode Behavior Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for demo mode inputs
  - Create test file `tests/mode-preservation.test.ts` that:
    - Runs procurement with `mode: "demo"` in request body
    - Captures baseline output: deterministic wallets, transaction hashes, event structure, timing
    - Writes property-based tests capturing observed behavior patterns from Preservation Requirements
  - Property-based testing generates many test cases for stronger guarantees
  - Test cases should cover:
    - Demo wallet addresses match expected constants (`0x00000000000000000000000000000000bA5E0001` for buyer)
    - Transaction hashes are deterministic (stable across runs with same inputs)
    - Event timeline structure and timing unchanged (420ms increments)
    - Provider discovery, quote scoring, payment decisions follow same logic
    - Metric calculations (risk, utility, savings) produce identical results
    - UI rendering (provider cards, timeline, receipts) structure unchanged
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [ ] 3. Create config API endpoint

  - [x] 3.1 Create GET /api/config route
    - Create new file `app/api/config/route.ts`
    - Import `getPaymentMode()` from `@/lib/config`
    - Import `NextResponse` from `next/server`
    - Export GET handler function
    - Return JSON response with:
      - `mode: getPaymentMode()` - current payment mode from environment
      - `hasPrivateKey: !!process.env.BUYER_PRIVATE_KEY` - whether live mode is available
    - Example response: `{ mode: "demo", hasPrivateKey: false }`
    - Use `NextResponse.json()` for response formatting
    - _Bug_Condition: isBugCondition(input) where envMode="live" AND uiMode="demo"_
    - _Expected_Behavior: API endpoint exposes backend payment mode configuration to frontend_
    - _Preservation: Demo mode configuration unchanged_
    - _Requirements: 2.1_

  - [ ] 3.2 Test config API endpoint
    - Create test file `tests/config-api.test.ts`
    - Test case: environment with `PAYMENTS_MODE=live` returns `{ mode: "live", hasPrivateKey: true }`
    - Test case: environment with `PAYMENTS_MODE=demo` returns `{ mode: "demo", hasPrivateKey: false }`
    - Test case: environment with `PAYMENTS_MODE=live` but missing `BUYER_PRIVATE_KEY` returns `hasPrivateKey: false`
    - Test case: default environment (no PAYMENTS_MODE set) returns `{ mode: "demo", hasPrivateKey: false }`
    - Verify response status is 200
    - Verify response content-type is application/json
    - _Requirements: 2.1_

- [x] 4. Add mode state management to frontend

  - [x] 4.1 Add React state hooks
    - Open `app/page.tsx`
    - Add import: `import { useState } from "react"` (if not already present)
    - Add state declarations after existing useState calls:
      - `const [mode, setMode] = useState<"demo" | "live">("demo")`
      - `const [canUseLiveMode, setCanUseLiveMode] = useState(false)`
      - `const [showLiveWarning, setShowLiveWarning] = useState(false)`
    - _Bug_Condition: No UI state exists for tracking payment mode_
    - _Expected_Behavior: React state tracks selected mode and live mode availability_
    - _Preservation: Existing state hooks (providers, result, visibleEvents, isRunning, error) unchanged_
    - _Requirements: 2.2, 2.3_

  - [x] 4.2 Fetch initial mode from API on mount
    - Add useEffect hook to load config:
      ```typescript
      useEffect(() => {
        fetch("/api/config")
          .then((response) => response.json())
          .then((data) => {
            setMode(data.mode ?? "demo");
            setCanUseLiveMode(data.hasPrivateKey ?? false);
          })
          .catch(() => {
            setMode("demo");
            setCanUseLiveMode(false);
          });
      }, []);
      ```
    - Place after existing useEffect for providers
    - Handle errors gracefully by defaulting to demo mode
    - _Bug_Condition: UI does not read environment mode configuration_
    - _Expected_Behavior: Mode state initializes from backend config on page load_
    - _Preservation: Existing useEffect hooks unchanged_
    - _Requirements: 2.1_

  - [x] 4.3 Update runDemo function to use state variable
    - Locate the `runDemo()` function in `app/page.tsx` (around line 103)
    - Find the line: `body: JSON.stringify({ mode: "demo", budgetUsd: 0.05 })`
    - Replace with: `body: JSON.stringify({ mode, budgetUsd: 0.05 })`
    - Remove hardcoded "demo" string
    - **CRITICAL**: This is the core fix - the API call now respects the selected mode
    - _Bug_Condition: runDemo() hardcodes mode: "demo" in request body_
    - _Expected_Behavior: runDemo() sends user-selected mode (or environment default) to API_
    - _Preservation: All other runDemo logic unchanged (error handling, state updates, response processing)_
    - _Requirements: 2.2, 2.4_

  - [x] 4.4 Add mode toggle handler
    - Create handler function before the `runDemo()` function:
      ```typescript
      function handleModeToggle(newMode: "demo" | "live") {
        if (newMode === "live") {
          setShowLiveWarning(true);
        } else {
          setMode(newMode);
        }
      }
      
      function confirmLiveMode() {
        setMode("live");
        setShowLiveWarning(false);
      }
      
      function cancelLiveMode() {
        setShowLiveWarning(false);
      }
      ```
    - Handler validates live mode availability before switching
    - Shows warning dialog for live mode (real transactions risk)
    - Updates mode state after user confirmation
    - _Bug_Condition: No UI control exists for mode switching_
    - _Expected_Behavior: Users can toggle between demo and live modes with validation_
    - _Preservation: Existing handlers (runDemo) unchanged_
    - _Requirements: 2.3_

- [x] 5. Add glassmorphism mode toggle UI component

  - [x] 5.1 Add Google Fonts import to globals.css
    - Open `app/globals.css`
    - Add at top of file (before `:root` selector):
      ```css
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;800&family=Instrument+Sans:wght@400;500;600&display=swap');
      ```
    - _Expected_Behavior: Syne and Instrument Sans fonts available for use_
    - _Preservation: Existing font fallbacks in body selector unchanged_
    - _Requirements: Design document CSS section_

  - [x] 5.2 Update typography in globals.css
    - Locate the `body` selector in `app/globals.css`
    - Update font-family to: `font-family: 'Instrument Sans', Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;`
    - Add heading selector after body:
      ```css
      h1, h2, h3 {
        font-family: 'Syne', sans-serif;
      }
      
      button, input, select {
        font-family: 'Instrument Sans', sans-serif;
      }
      ```
    - Maintain existing font weights and sizes
    - _Expected_Behavior: Syne for headings, Instrument Sans for UI controls_
    - _Preservation: Existing typography sizing and weights unchanged_
    - _Requirements: Design document CSS section_

  - [x] 5.3 Add navbar styles to globals.css
    - Add navbar styles after the `.spin` keyframe animation (around line 340):
      ```css
      .navbar {
        position: sticky;
        top: 0;
        z-index: 100;
        backdrop-filter: blur(20px);
        background: rgba(7, 16, 13, 0.75);
        border-bottom: 1px solid var(--line);
        margin-bottom: 24px;
      }
      
      .navbar-content {
        width: min(1240px, calc(100% - 32px));
        margin: 0 auto;
        padding: 16px 0;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 24px;
      }
      
      .navbar-right {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      
      .navbar-pill {
        border: 1px solid var(--line);
        color: var(--muted);
        padding: 8px 12px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.04);
        font-size: 13px;
        white-space: nowrap;
      }
      
      .mode-indicator strong {
        color: var(--text);
        font-weight: 600;
      }
      ```
    - _Expected_Behavior: Glassmorphism navigation bar with backdrop blur_
    - _Preservation: Existing CSS classes and selectors unchanged_
    - _Requirements: Design document CSS section_

  - [x] 5.4 Add mode toggle styles to globals.css
    - Add mode toggle styles after navbar styles:
      ```css
      .mode-toggle-container {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      
      .mode-toggle {
        display: flex;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.04);
        padding: 4px;
        gap: 4px;
      }
      
      .mode-option {
        border: 0;
        cursor: pointer;
        color: var(--muted);
        background: transparent;
        padding: 8px 16px;
        border-radius: 999px;
        font-weight: 600;
        font-size: 14px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        white-space: nowrap;
      }
      
      .mode-option:hover:not(:disabled) {
        color: var(--text);
        background: rgba(255, 255, 255, 0.06);
        transform: scale(1.02);
      }
      
      .mode-option:disabled {
        cursor: not-allowed;
        opacity: 0.4;
      }
      
      .mode-option.active {
        color: #04100a;
        background: linear-gradient(135deg, var(--green), var(--cyan));
        font-weight: 700;
      }
      
      .mode-option .icon {
        font-size: 16px;
        line-height: 1;
      }
      ```
    - _Expected_Behavior: Pill-shaped toggle with active state gradient and micro-animations_
    - _Preservation: Existing button styles (.primary-button, .ghost-pill) unchanged_
    - _Requirements: Design document CSS section_

  - [x] 5.5 Add warning modal styles to globals.css
    - Add modal styles after mode toggle styles:
      ```css
      .modal-backdrop {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(8px);
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }
      
      .modal-content {
        border: 1px solid var(--line);
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.06));
        backdrop-filter: blur(20px);
        border-radius: 28px;
        padding: 32px;
        max-width: 480px;
        width: 100%;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
      }
      
      .modal-content h3 {
        margin: 0 0 16px;
        font-size: 24px;
        color: var(--amber);
        display: flex;
        align-items: center;
        gap: 10px;
      }
      
      .modal-content p {
        color: #dcebe3;
        line-height: 1.6;
        margin: 0 0 24px;
      }
      
      .modal-buttons {
        display: flex;
        gap: 12px;
        justify-content: flex-end;
      }
      
      .modal-button {
        border: 1px solid var(--line);
        cursor: pointer;
        padding: 12px 20px;
        border-radius: 999px;
        font-weight: 600;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      }
      
      .modal-button.cancel {
        background: rgba(255, 255, 255, 0.04);
        color: var(--muted);
      }
      
      .modal-button.cancel:hover {
        background: rgba(255, 255, 255, 0.08);
        color: var(--text);
      }
      
      .modal-button.confirm {
        background: linear-gradient(135deg, var(--amber), var(--red));
        color: #04100a;
        font-weight: 700;
        border-color: transparent;
      }
      
      .modal-button.confirm:hover {
        transform: scale(1.02);
        box-shadow: 0 8px 20px rgba(246, 195, 107, 0.3);
      }
      ```
    - _Expected_Behavior: Glassmorphism modal with warning styling for live mode confirmation_
    - _Preservation: Existing modal/overlay styles unchanged_
    - _Requirements: Design document CSS section_

  - [x] 5.6 Add navbar JSX to page.tsx
    - Open `app/page.tsx`
    - Add `AlertTriangle` to lucide-react imports at top
    - Locate the `<main className="shell">` element (around line 78)
    - Add navbar immediately inside `<main>` before `<section className="hero">`:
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
    - _Bug_Condition: No UI control for mode selection exists_
    - _Expected_Behavior: Glassmorphism navbar with mode toggle at top of page_
    - _Preservation: Existing hero section, provider grid, timeline unchanged_
    - _Requirements: 2.3, Design document component structure_

  - [x] 5.7 Add warning modal JSX to page.tsx
    - In `app/page.tsx`, add modal immediately after the navbar (before hero section):
      ```tsx
      {showLiveWarning && (
        <div className="modal-backdrop" onClick={cancelLiveMode}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>
              <AlertTriangle size={24} />
              Switch to Live Mode?
            </h3>
            <p>
              Live mode will execute real blockchain transactions on Avalanche Fuji testnet
              using your configured wallet and actual USDC funds. This is not a simulation.
            </p>
            <p>
              Make sure you have:
              • Funded wallet with FUJI USDC<br />
              • BUYER_PRIVATE_KEY configured in .env.local<br />
              • Understanding that transactions are irreversible
            </p>
            <div className="modal-buttons">
              <button className="modal-button cancel" onClick={cancelLiveMode}>
                Cancel
              </button>
              <button className="modal-button confirm" onClick={confirmLiveMode}>
                Confirm Live Mode
              </button>
            </div>
          </div>
        </div>
      )}
      ```
    - _Expected_Behavior: Warning modal appears when switching to live mode_
    - _Preservation: Existing page structure and hero section unchanged_
    - _Requirements: 2.3, Design document component structure_

  - [x] 5.8 Update mode pill in hero section
    - Locate the mode pill in the action-row (around line 148):
      ```tsx
      <span className="ghost-pill">Mode: {result?.mode ?? "demo"}</span>
      ```
    - Replace with:
      ```tsx
      <span className="ghost-pill">Run mode: {result?.mode ?? mode}</span>
      ```
    - This shows the mode of the last completed run (result?.mode) or current selected mode
    - _Expected_Behavior: Hero section shows current or last run mode_
    - _Preservation: Existing ghost-pill styling and budget pill unchanged_
    - _Requirements: 2.3_

- [ ] 6. Verify bug condition exploration test now passes

  - [ ] 6.1 Re-run bug condition exploration test
    - **Property 1: Expected Behavior** - Environment Live Mode Respected
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior (UI sends correct mode to API)
    - Run the test file `tests/mode-toggle-bug.test.ts`
    - Update test expectations to verify CORRECT behavior:
      - With `PAYMENTS_MODE=live`, verify UI sends `mode: "live"` in request body
      - With `PAYMENTS_MODE=demo`, verify UI sends `mode: "demo"` in request body
      - With user toggle to live mode, verify UI sends `mode: "live"` in request body
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - When this test passes, it confirms the expected behavior is satisfied
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ] 6.2 Test mode state initialization
    - Create test case that verifies mode state is set from `/api/config` response
    - Mock `/api/config` to return `{ mode: "live", hasPrivateKey: true }`
    - Render page component
    - Assert mode state is "live"
    - Assert canUseLiveMode state is true
    - Assert mode toggle shows "live" as active
    - _Requirements: 2.1_

  - [ ] 6.3 Test mode toggle handler
    - Create test case that simulates clicking demo → live → demo
    - Assert mode state updates correctly
    - Assert warning modal appears when switching to live
    - Assert mode changes after confirming warning
    - Assert mode changes immediately when switching to demo (no warning)
    - _Requirements: 2.3_

  - [ ] 6.4 Test live mode validation
    - Create test case with `hasPrivateKey: false` in config response
    - Render page component
    - Assert live mode button is disabled
    - Assert clicking disabled button does not trigger warning modal
    - Assert mode stays on "demo"
    - _Requirements: 2.3_

  - [ ] 6.5 Test runDemo sends selected mode
    - Create test case that sets mode state to "live"
    - Mock `/api/runs` endpoint to capture request body
    - Trigger runDemo() function
    - Assert request body contains `{ mode: "live", budgetUsd: 0.05 }`
    - Create test case with mode state "demo"
    - Assert request body contains `{ mode: "demo", budgetUsd: 0.05 }`
    - _Requirements: 2.2, 2.4_

- [ ] 7. Verify preservation tests still pass

  - [ ] 7.1 Re-run preservation property tests
    - **Property 2: Preservation** - Demo Mode Behavior Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run the test file `tests/mode-preservation.test.ts`
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all preservation checks pass:
      - Demo mode request body unchanged: `{ mode: "demo", budgetUsd: 0.05 }`
      - Demo wallet addresses match constants
      - Transaction hashes are deterministic (stable across runs)
      - Event timeline structure and timing unchanged
      - Metric calculations produce identical results
      - UI rendering structure unchanged
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [ ] 7.2 Visual regression testing
    - Manually test demo mode procurement flow
    - Verify provider cards render with same layout and styles
    - Verify event timeline renders with same structure
    - Verify receipts section renders with same cards
    - Verify hero card layout unchanged
    - Verify metric cards display correctly
    - Compare screenshots with baseline (before fix) if available
    - _Requirements: 3.6_

  - [ ] 7.3 Integration testing - demo mode
    - Run full procurement demo in demo mode (click "Run autonomous demo")
    - Verify deterministic demo wallets used: `0x00000000000000000000000000000000bA5E0001`
    - Verify deterministic transaction hashes generated
    - Verify event timeline shows same events with 420ms increments
    - Verify provider discovery, quote scoring unchanged
    - Verify payment decisions follow same logic
    - Verify ERC-8004 receipts calculate marginal utility correctly
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] 8. Integration testing - live mode

  - [ ] 8.1 Test live mode flow (with proper configuration)
    - Set `PAYMENTS_MODE=live` in `.env.local`
    - Set `BUYER_PRIVATE_KEY=<valid_key>` in `.env.local`
    - Restart development server
    - Open application in browser
    - Verify mode toggle initializes to "live"
    - Click "Run autonomous demo"
    - Verify request body contains `mode: "live"`
    - Verify real Fuji transactions are executed (check Snowtrace links)
    - Verify transaction hashes are NOT deterministic demo hashes
    - Verify actual buyer wallet address used (not demo wallet)
    - _Requirements: 2.4_

  - [ ] 8.2 Test live mode toggle from demo
    - Start with `PAYMENTS_MODE=demo` (or no config)
    - Application initializes to demo mode
    - Click live mode toggle button
    - Verify warning modal appears
    - Click "Confirm Live Mode"
    - Verify mode state changes to "live"
    - Verify mode indicator shows "Mode: live"
    - Click "Run autonomous demo"
    - Verify API request contains `mode: "live"`
    - _Requirements: 2.3_

  - [ ] 8.3 Test warning modal cancellation
    - Click live mode toggle button
    - Verify warning modal appears
    - Click "Cancel" button
    - Verify modal closes
    - Verify mode remains on "demo"
    - Verify mode indicator still shows "Mode: demo"
    - _Requirements: 2.3_

  - [ ] 8.4 Test live mode disabled state
    - Ensure `BUYER_PRIVATE_KEY` is NOT set in `.env.local`
    - Restart development server
    - Open application in browser
    - Verify live mode button is disabled (greyed out)
    - Attempt to click disabled button
    - Verify warning modal does NOT appear
    - Verify mode remains on "demo"
    - _Requirements: 2.3_

- [ ] 9. Visual polish and accessibility

  - [ ] 9.1 Test navbar responsiveness
    - Open application in browser
    - Resize viewport to mobile width (< 980px)
    - Verify navbar layout adapts (stacks or shrinks appropriately)
    - Verify mode toggle remains functional
    - Verify mode indicator pills wrap correctly
    - Test on actual mobile device if available
    - _Requirements: Design document CSS section_

  - [ ] 9.2 Test micro-animations
    - Hover over mode toggle buttons (demo/live)
    - Verify smooth scale transform (1.02) on hover
    - Verify transition timing (0.2s cubic-bezier)
    - Verify active state gradient appears smoothly
    - Hover over modal confirm button
    - Verify box-shadow animation appears
    - Verify all transitions feel smooth and responsive
    - _Requirements: Design document CSS section_

  - [ ] 9.3 Test keyboard accessibility
    - Use Tab key to navigate through mode toggle buttons
    - Verify focus ring appears on focused button
    - Verify Enter/Space key triggers button click
    - Tab through modal buttons (Cancel, Confirm)
    - Verify focus trap keeps focus within modal when open
    - Verify Escape key closes modal (if implemented)
    - Test with screen reader if available
    - _Requirements: Accessibility compliance_

  - [ ] 9.4 Test glassmorphism backdrop blur
    - Open application with mode toggle navbar
    - Scroll page content behind navbar
    - Verify backdrop-filter blur effect works correctly
    - Verify background colors show through with transparency
    - Test in multiple browsers (Chrome, Firefox, Safari)
    - Verify fallback for browsers without backdrop-filter support
    - _Requirements: Design document CSS section_

  - [ ] 9.5 Test color contrast and readability
    - Verify mode toggle buttons meet WCAG AA contrast ratio (4.5:1 for text)
    - Verify active state gradient text is readable
    - Verify navbar pill text is readable against background
    - Verify warning modal text is readable
    - Use browser DevTools color picker to check contrast ratios
    - Test with browser zoom at 200% (verify no layout breaks)
    - _Requirements: Accessibility compliance_

  - [ ] 9.6 Cross-browser testing
    - Test navbar and mode toggle in Chrome
    - Test navbar and mode toggle in Firefox
    - Test navbar and mode toggle in Safari
    - Test navbar and mode toggle in Edge
    - Verify glassmorphism backdrop blur works (or graceful degradation)
    - Verify custom fonts (Syne, Instrument Sans) load correctly
    - Verify modal animations work consistently
    - Document any browser-specific issues or workarounds needed
    - _Requirements: Browser compatibility_

- [ ] 10. Checkpoint - Ensure all tests pass
  - Run full test suite: `npm test` or `vitest --run`
  - Verify bug condition exploration test (task 1) now PASSES (bug is fixed)
  - Verify preservation property tests (task 2) still PASS (no regressions)
  - Verify config API tests (task 3.2) PASS
  - Verify mode state tests (task 6.2-6.5) PASS
  - Fix any test failures before proceeding
  - Run TypeScript type checking: `npm run type-check` or `tsc --noEmit`
  - Fix any type errors
  - Run linter: `npm run lint` or `eslint .`
  - Fix any linting issues
  - Run production build: `npm run build`
  - Verify build completes without errors
  - Manually test full procurement flow in both demo and live modes
  - Ensure all requirements from bugfix.md are satisfied
  - Ask the user if any questions or issues arise

## Task Dependency Graph

```json
{
  "waves": [
    {
      "name": "Wave 1: Pre-Implementation Testing",
      "tasks": ["1", "2"],
      "description": "Write tests on UNFIXED code to surface counterexamples and capture baseline behavior"
    },
    {
      "name": "Wave 2: Config API",
      "tasks": ["3"],
      "description": "Create config endpoint to expose backend payment mode"
    },
    {
      "name": "Wave 3: Frontend State",
      "tasks": ["4"],
      "description": "Add React state management for mode selection"
    },
    {
      "name": "Wave 4: UI Component",
      "tasks": ["5"],
      "description": "Build glassmorphism mode toggle UI"
    },
    {
      "name": "Wave 5: Fix Verification",
      "tasks": ["6"],
      "description": "Re-run exploration test to verify bug is fixed"
    },
    {
      "name": "Wave 6: Preservation Verification",
      "tasks": ["7"],
      "description": "Re-run preservation tests to verify no regressions"
    },
    {
      "name": "Wave 7: Integration Testing",
      "tasks": ["8"],
      "description": "Test full procurement flow in both modes"
    },
    {
      "name": "Wave 8: Polish & Accessibility",
      "tasks": ["9"],
      "description": "Visual polish, animations, and accessibility testing"
    },
    {
      "name": "Wave 9: Final Checkpoint",
      "tasks": ["10"],
      "description": "Run full test suite and verify all requirements"
    }
  ]
}
```

**Critical Path:**
1. Tasks 1 and 2 are independent and can run in parallel (both run on UNFIXED code)
2. Task 3 (Config API) must complete before task 4 (Mode State)
3. Task 4 (Mode State) must complete before task 5 (UI Component)
4. Tasks 3, 4, and 5 must all complete before task 6 (Verify Fix)
5. Task 6 must complete before task 7 (Verify Preservation)
6. Tasks 6 and 7 must complete before task 8 (Integration Testing)
7. Task 8 must complete before task 9 (Visual Polish)
8. All tasks must complete before task 10 (Final Checkpoint)

**Key Dependencies:**
- Task 1 (exploration test) runs BEFORE implementation - validates bug exists
- Task 2 (preservation tests) runs BEFORE implementation - captures baseline behavior
- Task 6.1 re-runs the SAME test from task 1 to verify fix
- Task 7.1 re-runs the SAME tests from task 2 to verify no regressions

## Notes

### Testing Methodology

This implementation follows the **bug condition methodology** for systematic validation:

**Exploration Phase (Tasks 1-2):**
- Write tests BEFORE implementing the fix
- Task 1: Bug condition exploration test MUST FAIL on unfixed code (proves bug exists)
- Task 2: Preservation tests MUST PASS on unfixed code (captures baseline behavior)

**Implementation Phase (Tasks 3-5):**
- Create config API endpoint to expose backend mode configuration
- Add React state management for mode selection
- Build glassmorphism UI component with mode toggle

**Validation Phase (Tasks 6-7):**
- Task 6: Re-run exploration test - now it MUST PASS (proves bug is fixed)
- Task 7: Re-run preservation tests - must STILL PASS (proves no regressions)

### Property-Based Testing

Tasks 1 and 2 use the `**Property N: Type**` format to enable hover status indicators:

- **Property 1: Bug Condition** - Exploration test that fails on unfixed code
- **Property 2: Preservation** - Tests that pass on unfixed code and must continue passing

This format is CRITICAL for the PBT task tracking system to work correctly.

### Live Mode Safety

When implementing task 5 (UI component), ensure:
- Warning modal appears when switching to live mode
- Live mode button is disabled when `BUYER_PRIVATE_KEY` is not configured
- Clear messaging about real transaction risks
- User must explicitly confirm before executing live transactions

### Glassmorphism Design

The UI follows a professional design system:
- **Fonts**: Syne (headings), Instrument Sans (UI controls)
- **Effects**: backdrop-filter blur(20px), rgba transparency
- **Icons**: Unicode geometric symbols (◆ for demo, ▲ for live)
- **Animations**: 0.2s cubic-bezier transitions, scale(1.02) on hover

### Browser Compatibility

Test backdrop-filter support in task 9.4:
- Chrome/Edge: Full support
- Firefox: Full support (requires layout.css.backdrop-filter.enabled in older versions)
- Safari: Full support
- Provide graceful degradation for unsupported browsers (solid background fallback)
