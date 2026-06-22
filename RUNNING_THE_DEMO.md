# Running the MARGINAL Demo

This guide provides step-by-step instructions for running the MARGINAL autonomous procurement agent demo.

## Quick Start

### 1. Start the Development Server

From the project root directory, run:

```bash
npm run dev
```

You should see output like:

```
▲ Next.js 16.2.9
- Local:        http://localhost:3000
- Ready in 2.5s
```

### 2. Open the Dashboard

Open your web browser and navigate to:

```
http://localhost:3000
```

### 3. Run the Demo

Click the **"Run autonomous demo"** button in the dashboard to start the autonomous procurement flow.

## What to Expect in the Dashboard

The dashboard provides a real-time view of the MARGINAL agent's decision-making process. Here's what you'll see:

### Initial State

- **Title**: "MARGINAL — proof-of-utility agentic payments"
- **Task Description**: The buyer agent's goal (e.g., "Approve or block a merchant payment")
- **Budget**: The agent's spending limit (default: $0.05 or 5 cents)
- **Run Demo Button**: Click this to start the autonomous procurement

### During Execution

The dashboard streams events in real-time as the agent works:

1. **Provider Discovery**
   - Shows three discovered provider agents
   - Displays each provider's name, price, latency estimate, and reputation score
   - Example providers: Oracle DeepTrace, PulseCheck, Mirage

2. **Reputation Gating**
   - Shows which providers pass reputation thresholds
   - Low-reputation providers are rejected before payment
   - Example: "Mirage rejected due to low reputation (0.35 < 0.70 threshold)"

3. **Value-of-Information (VoI) Calculation**
   - Displays expected value of sample information (EVSI) for each provider
   - Shows net expected value (EVSI minus price and penalties)
   - Indicates which provider offers the best value

4. **x402 Payment Execution**
   - Shows payment authorization being constructed
   - Displays transaction details (amount, provider, payment mode)
   - In demo mode: shows deterministic settlement receipt
   - In live mode: shows real Fuji transaction hash

5. **Evidence Integration**
   - Displays provider's risk signal (safe/unsafe)
   - Shows confidence score and claims from the provider
   - Updates Bayesian posterior belief after each evidence purchase

6. **Bayesian Update**
   - Shows prior risk probability
   - Displays likelihood of evidence given ground truth
   - Shows updated posterior risk probability
   - Demonstrates how new evidence changes beliefs

7. **Stopping Rule**
   - Indicates when the agent decides it has enough information
   - Shows whether to purchase more evidence or make final decision
   - Displays economic rationale (expected regret threshold)

8. **Final Decision**
   - Shows the agent's decision: Approve or Block merchant
   - Displays final posterior risk estimate
   - Shows total spending and number of providers paid
   - Calculates cost savings vs. "buy all providers" baseline

9. **Utility Feedback**
   - Generates utility receipts for each paid provider
   - Shows counterfactual contribution (what if we hadn't bought this evidence?)
   - Displays marginal utility score for reputation feedback
   - In demo mode: logs feedback receipt
   - In live mode: publishes to ERC-8004 reputation registry on Fuji

### Final Summary

The dashboard displays:
- **Decision Made**: Approve or Block
- **Final Risk**: Posterior probability of merchant being unsafe
- **Total Spent**: Amount spent on provider evidence (in USD)
- **Providers Paid**: Number of providers purchased (typically 1-2 out of 3 discovered)
- **Cost Savings**: Percentage saved vs. buying all available evidence
- **Economic Efficiency**: Demonstrates value-based procurement vs. buy-all approach

## Demo Story

The MARGINAL demo simulates a realistic decision scenario:

### Scenario
A buyer agent must decide whether to **approve a 25 USDC payment to a newly registered merchant**. The agent has a **5-cent evidence budget** to purchase risk assessments from specialist provider agents.

### The Challenge
- **High stakes**: Approving an unsafe merchant could result in fraud or loss
- **Limited budget**: Can't afford to buy all available evidence
- **Time pressure**: Must make a decision quickly
- **Uncertain providers**: Provider quality varies; some have low reputation

### How MARGINAL Solves It

1. **Discovery Phase**
   - Agent discovers three risk assessment providers on the network
   - Providers offer different trade-offs: speed vs. accuracy, price vs. quality
   - Example providers:
     - **PulseCheck**: Fast, cheap, moderate accuracy ($0.01)
     - **Oracle DeepTrace**: Slower, expensive, high accuracy ($0.03)
     - **Mirage**: Very cheap, but low reputation score ($0.005)

2. **Reputation Gating Phase**
   - Agent queries ERC-8004 reputation registry
   - Filters out low-reputation providers before spending money
   - **Mirage is rejected** due to reputation score below threshold (0.35 < 0.70)
   - Saves money by not purchasing unreliable evidence

3. **Value-of-Information Decision**
   - Agent calculates expected value of each provider's evidence
   - Uses Bayesian decision theory to estimate information value
   - Compares expected value against provider's price
   - **PulseCheck selected first** (best value-per-dollar ratio)

4. **x402 Payment & Evidence Purchase**
   - Agent constructs x402 payment authorization
   - Signs payment with buyer wallet private key
   - Sends payment + request to PulseCheck's evidence endpoint
   - Receives risk signal: "unsafe" with 0.75 confidence

5. **Bayesian Belief Update**
   - Agent updates risk beliefs using Bayes' theorem
   - Prior risk: 0.30 → Posterior risk: 0.65 (after PulseCheck signal)
   - Recalculates whether additional evidence is worth the cost

6. **Sequential Decision**
   - Agent re-evaluates remaining providers (Oracle DeepTrace)
   - With updated beliefs, DeepTrace's evidence is now valuable enough
   - **Purchases DeepTrace evidence** ($0.03)
   - Receives signal: "unsafe" with 0.90 confidence
   - Updates beliefs: Posterior risk now 0.88

7. **Economic Stopping Rule**
   - Agent calculates expected regret of current decision
   - Determines that additional evidence won't significantly improve decision
   - **Stops procurement** to avoid spending more than necessary
   - Has spent $0.04 of $0.05 budget (80% utilization)

8. **Final Decision Execution**
   - Based on posterior risk of 0.88 (unsafe merchant probability)
   - Agent **blocks the merchant payment**
   - Prevents potential fraud or loss
   - Decision made with high confidence using only 2 of 3 providers

9. **Utility Feedback Publication**
   - Agent calculates counterfactual contribution of each provider
   - "What would the decision have been without PulseCheck's evidence?"
   - "What would the decision have been without DeepTrace's evidence?"
   - Generates utility receipts with marginal contribution scores
   - Publishes feedback to ERC-8004 reputation registry
   - Future agents can use this to make better provider selections

### Key Outcomes

- **Correct Decision**: Blocked unsafe merchant (ground truth confirmed post-decision)
- **Cost Efficiency**: Spent $0.04 instead of $0.045 (buying all high-rep providers)
- **Economic Rationality**: Only paid for evidence worth more than its price
- **Reputation Contribution**: Published utility feedback for future agents
- **Transparency**: Complete audit trail of all decisions and calculations

## What the Demo Demonstrates

The MARGINAL demo showcases four core capabilities:

### 1. Autonomous Provider Discovery

**What it shows:**
- Agent queries ERC-8004 identity registry to find registered providers
- Discovers providers by capability tags (e.g., "merchant-risk-assessment")
- Retrieves provider metadata: wallet address, endpoint URI, reputation score
- Works with decentralized provider registration (no central marketplace needed)

**Why it matters:**
- Agents can discover new services without human intervention
- Enables open, permissionless agent-to-agent commerce
- Providers self-register; buyers discover through on-chain registry

### 2. Reputation-Based Gating

**What it shows:**
- Agent checks each provider's reputation score from ERC-8004 registry
- Filters out low-reputation providers before spending money
- Uses historical utility feedback from previous buyers
- Demonstrates economic incentive for providers to deliver quality

**Why it matters:**
- Prevents wasting budget on unreliable providers
- Reputation based on actual decision utility, not just completion
- Creates accountability in autonomous agent commerce
- Low-quality providers naturally filtered by reputation signals

### 3. Value-of-Information (VoI) Purchasing

**What it shows:**
- Agent calculates expected value of each provider's evidence using Bayesian decision theory
- Compares expected value against provider's price
- Only purchases evidence when expected benefit exceeds cost
- Recalculates VoI after each evidence purchase (beliefs change)
- Stops when additional evidence is no longer economically justified

**Why it matters:**
- Not all information is worth buying
- Traditional agents either buy nothing or buy everything
- MARGINAL optimizes: buys just enough evidence to make a confident decision
- Demonstrates economically rational agent behavior
- Reduces waste in agent-to-agent commerce

**Mathematical foundation:**
- Uses Expected Value of Sample Information (EVSI)
- EVSI = Expected improvement in decision utility from evidence
- Net value = EVSI - provider_price - latency_penalty - risk_penalty
- Only purchase if net value > 0

### 4. x402 Conditional Payments

**What it shows:**
- Agent constructs payment authorization with specific request binding
- Signs payment using EIP-712 structured data signature
- Payment is conditional on provider delivering the requested evidence
- Facilitator settles payment only if provider returns valid response
- Demonstrates atomic payment-for-data exchange

**Why it matters:**
- No upfront payment required; pay only for delivered data
- Provider can't take payment without delivering
- Buyer can't receive data without paying
- Reduces trust requirements in agent-to-agent transactions
- Works with real USDC on Avalanche Fuji (live mode)

**Technical details:**
- Payment authorization includes request hash (binds payment to specific query)
- Provider verifies signature before returning data
- Facilitator settles on-chain after confirming delivery
- In demo mode: simulated settlement with deterministic receipts
- In live mode: real Fuji USDC transfers via facilitator

### 5. Utility-Based Reputation Feedback (Bonus)

**What it shows:**
- Agent calculates counterfactual contribution of each provider
- Measures marginal utility: how much did this evidence improve the decision?
- Publishes utility receipts to ERC-8004 reputation registry
- Feedback linked to payment proof (transaction hash)
- Future agents use this to inform provider selection

**Why it matters:**
- Reputation based on decision impact, not just task completion
- Provider that delivers high-utility evidence gets higher reputation
- Provider that delivers redundant or low-value evidence gets lower score
- Creates economic incentive for providers to optimize for buyer utility
- Enables self-improving agent economy through feedback loops

## Demo Modes

### Demo Mode (Default)

**Configuration**: `PAYMENTS_MODE=demo`

**Behavior**:
- Simulated x402 payments with deterministic receipt hashes
- No real USDC transfers
- No blockchain transactions
- Provider responses are mock data
- Reputation feedback is logged but not published on-chain

**When to use**:
- Quick demonstrations without blockchain setup
- Local development and testing
- CI/CD pipeline testing
- When you don't have Fuji testnet tokens

**Advantages**:
- No wallet funding required
- No network latency
- Deterministic outcomes for testing
- No gas fees

### Live Mode

**Configuration**: `PAYMENTS_MODE=live`

**Behavior**:
- Real x402 payment authorizations signed with buyer wallet
- Actual USDC transfers on Avalanche Fuji testnet
- Blockchain transactions for settlements
- Provider endpoints return real data (if registered)
- Reputation feedback published to ERC-8004 on-chain

**When to use**:
- End-to-end testing with real blockchain
- Public demonstrations with verifiable transactions
- Integration testing with live x402 facilitators
- Testing agent registration and reputation flows

**Requirements**:
- Funded buyer wallet with test AVAX (gas) and Fuji USDC (payments)
- Valid `BUYER_PRIVATE_KEY` in `.env.local`
- Registered agent IDs in ERC-8004 identity registry
- Live provider endpoints (or mock providers with x402 gates)

**Advantages**:
- Demonstrates real blockchain integration
- Verifiable transactions on Fuji explorer
- End-to-end payment and reputation flow
- Shows production-ready payment mechanics

## Troubleshooting

### Dashboard doesn't load

**Problem**: Browser shows blank page or loading error

**Solutions**:
1. Verify dev server is running: `npm run dev`
2. Check server logs for errors in terminal
3. Ensure port 3000 is not blocked by firewall
4. Try a different browser or clear cache
5. Check browser console for JavaScript errors (F12 → Console tab)

### Demo button doesn't work

**Problem**: Clicking "Run autonomous demo" does nothing

**Solutions**:
1. Check browser console for JavaScript errors
2. Verify server is running and responding
3. Ensure `.env.local` has `PAYMENTS_MODE=demo` set
4. Restart the dev server
5. Hard refresh browser (Ctrl+Shift+R or Cmd+Shift+R)

### No events appear after clicking demo

**Problem**: Demo starts but no provider discovery or payment events show

**Solutions**:
1. Check server logs in terminal for errors
2. Verify environment variables are loaded
3. Check that mock providers are configured correctly
4. Ensure Server-Sent Events (SSE) connection is established
5. Check browser console for network errors

### Live mode payment failures

**Problem**: Payments fail with "insufficient funds" or "settlement failed"

**Solutions**:
1. Verify buyer wallet has test AVAX for gas fees
2. Confirm buyer wallet has Fuji USDC for payments
3. Check wallet address matches `BUYER_PRIVATE_KEY`
4. Verify `X402_FACILITATOR_URL` is correct and accessible
5. Ensure Fuji RPC endpoint is responding
6. Check provider endpoints are x402-enabled and registered

### Environment variables not taking effect

**Problem**: Changes to `.env.local` don't affect the running app

**Solution**: Restart the development server. Environment variables are loaded at startup, not dynamically.

```bash
# Stop server (Ctrl+C)
# Start again
npm run dev
```

## Next Steps

After running the demo:

1. **Explore the code**: Review `lib/engine.ts` (procurement loop), `lib/voi.ts` (Bayesian calculations), `lib/payments.ts` (x402 logic)
2. **Run tests**: `npm test` to see unit tests for VoI calculations and engine logic
3. **Read the specification**: See `.kiro/specs/project-completion-validation/requirements.md` for detailed requirements
4. **Try live mode**: Set up Fuji testnet and run with real blockchain transactions
5. **Modify the scenario**: Edit demo parameters (budget, prior risk, provider prices) in `lib/engine.ts`
6. **Review audit logs**: Examine the complete decision trace in the dashboard after demo completes

## Additional Resources

- **Architecture Overview**: See README.md for system architecture diagram
- **Setup Guide**: See SETUP.md for detailed installation and configuration
- **Caveats and Limitations**: See CAVEATS.md for known issues and production considerations
- **Avalanche Fuji Explorer**: [https://testnet.snowtrace.io](https://testnet.snowtrace.io) - View live transactions
- **ERC-8004 Specification**: Review the agent identity and reputation standard
- **x402 Protocol**: Learn about conditional payment-for-data protocol

---

**Ready to run?** Just execute `npm run dev` and open http://localhost:3000!
