# MARGINAL — proof-of-utility agentic payments

MARGINAL is a hackathon-sized prototype for autonomous agent commerce on Avalanche Fuji. It demonstrates a buyer agent that discovers specialist provider agents, estimates the expected value of their evidence, pays with x402 only when the evidence is worth more than its price, and prepares ERC-8004 utility feedback after seeing whether the evidence improved the final decision.

The important differentiator: the agent is not just “allowed to spend.” It has a marginal utility policy, so reputation and information value decide who gets paid.

## Demo story

The buyer agent must decide whether to approve a 25 USDC payment to a newly registered merchant. It has a 5-cent evidence budget.

1. It discovers three provider agents.
2. It rejects the low-reputation Mirage feed before payment.
3. It buys a cheap PulseCheck signal through x402.
4. It buys a more expensive DeepTrace signal only after the posterior risk makes stronger evidence worth the price.
5. It blocks the unsafe merchant.
6. It emits utility-weighted feedback receipts for the paid providers.

In `PAYMENTS_MODE=demo`, settlement and feedback hashes are deterministic demo receipts. In `PAYMENTS_MODE=live`, provider endpoints are x402-gated on Fuji-compatible USDC, and feedback writes are routed through the configured ERC-8004 reputation registry.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), then click “Run autonomous demo.”

**For detailed demo instructions**, including what to expect in the dashboard, the complete demo story, and troubleshooting, see **[RUNNING_THE_DEMO.md](RUNNING_THE_DEMO.md)**.

## Development Commands

### Running Tests

Execute the test suite to verify functionality:

```bash
npm test
```

Runs all tests in the `tests/` directory using Vitest. Includes unit tests for value-of-information calculations and integration tests for the procurement engine.

### Linting

Check code quality and style compliance:

```bash
npm run lint
```

Runs ESLint to check TypeScript files for style violations, potential bugs, and code quality issues.

### Building for Production

Create an optimized production build:

```bash
npm run build
```

Compiles TypeScript, optimizes React components, bundles and minifies code, and creates production artifacts in the `.next` directory.

### Running Production Build

Start the production server:

```bash
npm start
```

Serves the optimized production build. Must run `npm run build` first to create the artifacts.

**For detailed developer workflow documentation**, including watch mode, lint auto-fixing, and troubleshooting, see **[SETUP.md](SETUP.md)**.

## Documentation

### Getting Started
- **[SETUP.md](SETUP.md)** — Installation, prerequisites, and environment configuration
- **[RUNNING_THE_DEMO.md](RUNNING_THE_DEMO.md)** — Complete guide to running and understanding the demo
- **[CAVEATS.md](CAVEATS.md)** — Implementation limitations, missing features, production considerations, and future work

### Technical Specification
- **[Requirements Document](.kiro/specs/project-completion-validation/requirements.md)** — Detailed functional requirements covering 20 requirement categories:
  - Task initialization, provider discovery, VoI calculations
  - Deterministic payment authorization, x402 payment execution
  - Evidence normalization, Bayesian posterior updates
  - Economic stopping criteria, decision execution
  - Ground truth collection, counterfactual attribution
  - ERC-8004 reputation feedback, real-time dashboards
- **[Design Document](.kiro/specs/project-completion-validation/design.md)** — Architecture overview, component specifications, data models, interfaces, and correctness properties

## Environment Configuration

Copy `.env.example` to `.env.local` before running the application.

```bash
cp .env.example .env.local
```

### Environment Variables

#### Core Configuration

**`PAYMENTS_MODE`** (required)
- **Purpose:** Controls whether the system uses simulated settlements or real on-chain transactions
- **Values:**
  - `demo` — Deterministic simulated settlement with demo provider responses. No real blockchain transactions or payments. Best for local development and testing.
  - `live` — Real x402 payments on Avalanche Fuji with ERC-8004 reputation feedback. Requires funded wallets and valid private keys.
- **Default:** `demo`
- **Example:** `PAYMENTS_MODE=demo`

**`NEXT_PUBLIC_BASE_URL`** (required)
- **Purpose:** Base URL for the Next.js application, used for API route construction and client-side requests
- **Values:** Any valid HTTP/HTTPS URL
- **Default:** `http://localhost:3000`
- **Example:** `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

#### Avalanche Fuji Testnet Configuration

**`FUJI_RPC_URL`** (required for live mode)
- **Purpose:** RPC endpoint for connecting to Avalanche Fuji C-Chain
- **Default:** `https://api.avax-test.network/ext/bc/C/rpc`
- **Example:** `FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc`

**`FUJI_CHAIN_ID`** (required for live mode)
- **Purpose:** Chain ID for Avalanche Fuji testnet, used for EIP-712 signing and transaction construction
- **Value:** `43113`
- **Example:** `FUJI_CHAIN_ID=43113`

**`FUJI_USDC_ADDRESS`** (required for live mode)
- **Purpose:** Contract address for USDC token on Avalanche Fuji testnet, used for x402 payment settlements
- **Value:** `0x5425890298aed601595a70AB815c96711a31Bc65`
- **Example:** `FUJI_USDC_ADDRESS=0x5425890298aed601595a70AB815c96711a31Bc65`

**`X402_FACILITATOR_URL`** (required for live mode)
- **Purpose:** URL for the x402 protocol facilitator service that verifies payment authorizations and settles transactions
- **Default:** `https://facilitator.ultravioletadao.xyz`
- **Example:** `X402_FACILITATOR_URL=https://facilitator.ultravioletadao.xyz`

#### Wallet and Agent Configuration (Live Mode Only)

**`BUYER_PRIVATE_KEY`** (required for live mode)
- **Purpose:** Private key for the buyer agent's wallet, used to sign x402 payment authorizations
- **Security:** NEVER commit this to version control or expose via `NEXT_PUBLIC_*` variables
- **Format:** 64-character hexadecimal string (with or without `0x` prefix)
- **Example:** `BUYER_PRIVATE_KEY=0x1234...`

**`BUYER_AGENT_ID`** (required for live mode)
- **Purpose:** ERC-8004 agent ID for the buyer agent, used for identity verification and reputation lookups
- **Format:** Numeric string
- **Example:** `BUYER_AGENT_ID=100`

**`PROVIDER_FAST_AGENT_ID`** (required for live mode)
- **Purpose:** ERC-8004 agent ID for the "fast" provider (e.g., PulseCheck), used for discovery and payment routing
- **Format:** Numeric string
- **Example:** `PROVIDER_FAST_AGENT_ID=101`

**`PROVIDER_PREMIUM_AGENT_ID`** (required for live mode)
- **Purpose:** ERC-8004 agent ID for the "premium" provider (e.g., Oracle DeepTrace), used for discovery and payment routing
- **Format:** Numeric string
- **Example:** `PROVIDER_PREMIUM_AGENT_ID=102`

**`PROVIDER_ADVERSARIAL_AGENT_ID`** (required for live mode)
- **Purpose:** ERC-8004 agent ID for the "adversarial" provider (e.g., Mirage), used for testing reputation filtering
- **Format:** Numeric string
- **Example:** `PROVIDER_ADVERSARIAL_AGENT_ID=103`

#### ERC-8004 Registry Addresses

**`ERC8004_IDENTITY_REGISTRY`** (required for live mode)
- **Purpose:** Contract address for the ERC-8004 identity registry on Avalanche Fuji, used for agent discovery and verification
- **Value:** `0x8004A818BFB912233c491871b3d84c89A494BD9e`
- **Example:** `ERC8004_IDENTITY_REGISTRY=0x8004A818BFB912233c491871b3d84c89A494BD9e`

**`ERC8004_REPUTATION_REGISTRY`** (required for live mode)
- **Purpose:** Contract address for the ERC-8004 reputation registry on Avalanche Fuji, used for publishing utility feedback
- **Value:** `0x8004B663056A597Dffe9eCcC1965A193B7388713`
- **Example:** `ERC8004_REPUTATION_REGISTRY=0x8004B663056A597Dffe9eCcC1965A193B7388713`

### Demo Mode vs Live Mode

#### Demo Mode (`PAYMENTS_MODE=demo`)

- **Payments:** Simulated, deterministic settlement with no real blockchain transactions
- **Provider Responses:** Mock evidence generated locally
- **Reputation:** Demo reputation scores, no on-chain feedback
- **Requirements:**
  - Only `PAYMENTS_MODE=demo` and `NEXT_PUBLIC_BASE_URL` are required
  - No wallet funding or private keys needed
- **Use Cases:**
  - Local development and testing
  - Demonstrations without blockchain dependency
  - CI/CD pipeline testing

#### Live Mode (`PAYMENTS_MODE=live`)

- **Payments:** Real x402 payments on Avalanche Fuji using USDC
- **Provider Responses:** Real provider endpoints with x402 payment gates
- **Reputation:** On-chain ERC-8004 feedback publication
- **Requirements:**
  - All environment variables must be configured
  - Buyer wallet must be funded with test AVAX (for gas) and Fuji USDC (for payments)
  - Provider wallets must be registered in ERC-8004 identity registry
  - Valid agent IDs for buyer and all providers
- **Use Cases:**
  - End-to-end testing on Avalanche Fuji
  - Public demonstrations with real blockchain transactions
  - Integration testing with live x402 facilitators

### Setting Up for Live Mode

#### 1. Get Test AVAX

Test AVAX is required for transaction gas fees on Avalanche Fuji.

- Visit the [Avalanche Fuji Faucet](https://core.app/tools/testnet-faucet/?subnet=c&token=c)
- Connect your wallet or enter your wallet address
- Request test AVAX (you'll receive ~2 AVAX)
- Wait for confirmation (usually < 1 minute)

#### 2. Get Fuji USDC

Fuji USDC is required for x402 payment settlements.

**Option A: Use the official USDC Fuji faucet** (if available)
- Check [Circle's testnet faucet](https://faucet.circle.com/) for Fuji USDC

**Option B: Swap test AVAX for Fuji USDC**
- Use [Pangolin DEX](https://app.pangolin.exchange/) on Fuji testnet
- Connect your wallet to Fuji testnet
- Swap a small amount of test AVAX for USDC at `0x5425890298aed601595a70AB815c96711a31Bc65`

**Option C: Bridge from another testnet** (advanced)
- Use cross-chain bridges that support testnet assets
- Ensure destination is Avalanche Fuji C-Chain

#### 3. Register Agent Identities

Register your buyer and provider agents with ERC-8004:

```bash
npm run register:agents -- ipfs://your/buyer-metadata.json ipfs://your/provider-metadata.json
```

The script will output agent IDs. Add these to your `.env.local`:

```bash
BUYER_AGENT_ID=<buyer_id_from_registration>
PROVIDER_FAST_AGENT_ID=<provider_id_from_registration>
PROVIDER_PREMIUM_AGENT_ID=<provider_id_from_registration>
PROVIDER_ADVERSARIAL_AGENT_ID=<provider_id_from_registration>
```

#### 4. Configure Private Keys

Generate a new wallet for the buyer agent:

```bash
# Using ethers.js or web3.js
node -e "console.log(require('ethers').Wallet.createRandom().privateKey)"
```

Add the private key to `.env.local`:

```bash
BUYER_PRIVATE_KEY=0x<your_private_key>
```

**Security Warning:** Never commit private keys to version control. The `.env.local` file is already in `.gitignore`.

#### 5. Verify Configuration

Test your setup:

```bash
npm run dev
```

Check the console for connection status. In live mode, you should see:
- Successful RPC connection to Fuji
- Wallet address and balance
- ERC-8004 registry contract connections

### Troubleshooting

**"Insufficient funds" error:**
- Ensure your buyer wallet has both test AVAX (for gas) and Fuji USDC (for payments)
- Check balances using the Fuji explorer: [https://testnet.snowtrace.io](https://testnet.snowtrace.io)

**"Invalid agent ID" error:**
- Verify agent IDs are registered in the ERC-8004 identity registry
- Run the registration script again if needed

**"Facilitator timeout" error:**
- Check that `X402_FACILITATOR_URL` is correct and accessible
- Verify your network allows outbound HTTPS connections
- Try the backup facilitator if available

**"RPC connection failed" error:**
- Verify `FUJI_RPC_URL` is correct
- Try alternative RPC endpoints: `https://rpc.ankr.com/avalanche_fuji`
- Check if the Fuji testnet is operational: [status.avax.network](https://status.avax.network)

## Architecture

```mermaid
flowchart LR
  A["Buyer agent / policy engine"] --> B["ERC-8004 discovery + reputation gate"]
  B --> C["EVSI quote scorer"]
  C --> D{"Worth paying?"}
  D -- "yes" --> E["x402 payment fetch"]
  E --> F["Provider evidence endpoint"]
  F --> G["Bayesian risk update"]
  G --> C
  D -- "no" --> H["Final approve/block decision"]
  H --> I["ERC-8004 utility feedback"]
```

Key files:

- `lib/engine.ts` — autonomous procurement loop.
- `lib/voi.ts` — Bayesian update and expected value of sample information.
- `lib/provider-route.ts` — x402-gated provider endpoint factory.
- `lib/payments.ts` — demo and live x402 purchase paths.
- `lib/erc8004.ts` — ERC-8004 identity/reputation helpers.
- `app/page.tsx` — live demo UI.

## Live registration helper

Register agent metadata URIs with:

```bash
npm run register:agents -- ipfs://your/buyer.json ipfs://your/provider.json
```

The script prints transaction hashes. Add the resulting agent IDs to `.env.local` once indexed/known.

## What to skip for the hackathon

- Do not build a generic agent marketplace first.
- Do not over-optimize tokenomics.
- Do not build a chat interface as the core product.
- Do not claim perfect trustlessness: demo mode is simulated, and live ERC-8004 registry addresses must match the deployed challenge contracts.

## Production path

To turn this into a startup-grade system, replace the toy scenario with real provider performance logs, add cryptographic delivery validation, store evidence receipts in a database, make feedback slashing-resistant, and use a calibrated decision model per vertical: DeFi risk, data procurement, compliance checks, model routing, or API marketplace purchasing.
