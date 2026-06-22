# Setup Guide

This guide covers the prerequisites and installation steps for the MARGINAL agentic payments system.

## Prerequisites

### System Requirements

- **Node.js**: Version 18.0 or higher (recommended: latest LTS version)
- **npm**: Version 8.0 or higher (comes with Node.js)
- **Operating System**: macOS, Linux, or Windows
- **Git**: For cloning the repository
- **Internet Connection**: Required for installing dependencies and interacting with Avalanche Fuji testnet

### Optional Requirements (for Live Mode)

- **Avalanche Fuji Testnet Access**: For live blockchain interactions
- **Test AVAX**: For gas fees on Fuji testnet
- **Fuji USDC**: For x402 payments (testnet USDC at `0x5425890298aed601595a70AB815c96711a31Bc65`)
- **Private Key**: A funded wallet private key for buyer agent operations

## Installation

Follow these steps to set up the project locally:

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Agentic-payment
```

### 2. Install Dependencies

Run the following command to install all required npm packages:

```bash
npm install
```

This will install:
- **Production dependencies**: Next.js, React, x402 libraries, viem, zod, lucide-react
- **Development dependencies**: TypeScript, ESLint, Vitest, tsx

The installation process typically takes 1-3 minutes depending on your internet connection.

### 3. Configure Environment Variables

Copy the example environment file to create your local configuration:

```bash
cp .env.example .env.local
```

Edit `.env.local` and configure the following variables based on your deployment mode.

## Environment Variables Reference

### Core Configuration

#### `PAYMENTS_MODE`
- **Purpose**: Controls whether the system uses simulated demo payments or real blockchain transactions
- **Values**: `demo` (default) | `live`
- **Demo Mode**: Uses deterministic simulated settlement with demo wallet addresses. No real blockchain transactions occur. Ideal for testing and demonstrations without spending testnet tokens.
- **Live Mode**: Executes real x402 payments on Avalanche Fuji testnet with actual USDC transfers and ERC-8004 reputation feedback. Requires funded wallets and valid private keys.
- **Default**: `demo`
- **Example**: `PAYMENTS_MODE=demo`

#### `NEXT_PUBLIC_BASE_URL`
- **Purpose**: Base URL for the Next.js application, used for constructing API endpoints and SSE connections
- **Default**: `http://localhost:3000`
- **Production**: Set to your deployed domain (e.g., `https://your-domain.com`)
- **Example**: `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

### Avalanche Fuji Testnet Configuration

#### `FUJI_RPC_URL`
- **Purpose**: RPC endpoint for connecting to Avalanche Fuji C-Chain testnet
- **Used For**: Reading blockchain state, submitting transactions, querying ERC-8004 registries
- **Default**: `https://api.avax-test.network/ext/bc/C/rpc`
- **Alternative**: You can use other Fuji RPC providers (Infura, Alchemy, etc.)
- **Example**: `FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc`

#### `FUJI_CHAIN_ID`
- **Purpose**: Chain identifier for Avalanche Fuji testnet
- **Value**: `43113` (fixed for Fuji testnet)
- **Used For**: Transaction signing, network validation, chain-specific operations
- **Example**: `FUJI_CHAIN_ID=43113`

#### `FUJI_USDC_ADDRESS`
- **Purpose**: Contract address for testnet USDC token on Avalanche Fuji
- **Value**: `0x5425890298aed601595a70AB815c96711a31Bc65` (official Fuji USDC)
- **Used For**: x402 payment token, provider compensation
- **Example**: `FUJI_USDC_ADDRESS=0x5425890298aed601595a70AB815c96711a31Bc65`

### x402 Payment Protocol

#### `X402_FACILITATOR_URL`
- **Purpose**: URL of the x402 facilitator service that processes payment authorizations and settles transactions
- **Default**: `https://facilitator.ultravioletadao.xyz`
- **Used For**: Submitting signed payment authorizations, verifying settlements, handling payment delivery
- **Live Mode**: Required for real payment processing
- **Demo Mode**: Simulated, no actual HTTP calls to facilitator
- **Example**: `X402_FACILITATOR_URL=https://facilitator.ultravioletadao.xyz`

### Live Mode - Wallet and Agent Configuration

**⚠️ Required only for `PAYMENTS_MODE=live`. Never expose these to `NEXT_PUBLIC_*` variables.**

#### `BUYER_PRIVATE_KEY`
- **Purpose**: Private key for the buyer agent's wallet that signs payment authorizations and transactions
- **Security**: Must be kept secret. Never commit to version control or expose publicly.
- **Format**: Hex string starting with `0x` (64 hex characters)
- **Requirements**: 
  - Wallet must be funded with test AVAX for gas fees
  - Wallet must be funded with Fuji USDC for payments
- **Demo Mode**: Not required (uses demo wallet `0x00000000000000000000000000000000bA5E0001`)
- **Example**: `BUYER_PRIVATE_KEY=0xabcdef1234567890...` (keep secret!)

#### `BUYER_AGENT_ID`
- **Purpose**: ERC-8004 agent identifier for the buyer agent
- **Used For**: Registering buyer agent identity, linking payments to agent reputation
- **Format**: Numeric string or hex identifier from ERC-8004 identity registry
- **Setup**: Obtained by registering agent metadata with the identity registry
- **Example**: `BUYER_AGENT_ID=1001`

#### `PROVIDER_FAST_AGENT_ID`
- **Purpose**: ERC-8004 agent identifier for the fast/cheap provider (PulseCheck in demo)
- **Used For**: Provider discovery, reputation queries, payment routing
- **Example**: `PROVIDER_FAST_AGENT_ID=2001`

#### `PROVIDER_PREMIUM_AGENT_ID`
- **Purpose**: ERC-8004 agent identifier for the premium provider (DeepTrace in demo)
- **Used For**: Provider discovery, reputation queries, payment routing
- **Example**: `PROVIDER_PREMIUM_AGENT_ID=2002`

#### `PROVIDER_ADVERSARIAL_AGENT_ID`
- **Purpose**: ERC-8004 agent identifier for the low-reputation provider (Mirage in demo)
- **Used For**: Testing reputation gating, demonstrating provider filtering
- **Example**: `PROVIDER_ADVERSARIAL_AGENT_ID=2003`

### ERC-8004 Registry Contracts

#### `ERC8004_IDENTITY_REGISTRY`
- **Purpose**: Contract address for ERC-8004 identity registry on Avalanche Fuji
- **Value**: `0x8004A818BFB912233c491871b3d84c89A494BD9e`
- **Used For**: Agent identity registration, capability discovery, verification status
- **Example**: `ERC8004_IDENTITY_REGISTRY=0x8004A818BFB912233c491871b3d84c89A494BD9e`

#### `ERC8004_REPUTATION_REGISTRY`
- **Purpose**: Contract address for ERC-8004 reputation registry on Avalanche Fuji
- **Value**: `0x8004B663056A597Dffe9eCcC1965A193B7388713`
- **Used For**: Publishing utility feedback, querying provider reputation, reading historical performance
- **Example**: `ERC8004_REPUTATION_REGISTRY=0x8004B663056A597Dffe9eCcC1965A193B7388713`

## Configuration Examples

### Demo Mode Configuration (Default)

For a quick demo without blockchain transactions:

```bash
PAYMENTS_MODE=demo
NEXT_PUBLIC_BASE_URL=http://localhost:3000
FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
FUJI_CHAIN_ID=43113
FUJI_USDC_ADDRESS=0x5425890298aed601595a70AB815c96711a31Bc65
X402_FACILITATOR_URL=https://facilitator.ultravioletadao.xyz

# Not required for demo mode
BUYER_PRIVATE_KEY=
BUYER_AGENT_ID=
PROVIDER_FAST_AGENT_ID=
PROVIDER_PREMIUM_AGENT_ID=
PROVIDER_ADVERSARIAL_AGENT_ID=

ERC8004_IDENTITY_REGISTRY=0x8004A818BFB912233c491871b3d84c89A494BD9e
ERC8004_REPUTATION_REGISTRY=0x8004B663056A597Dffe9eCcC1965A193B7388713
```

**What happens in demo mode:**
- Payments are simulated with deterministic receipt hashes
- No real USDC transfers occur
- Uses hardcoded demo wallet addresses
- Reputation feedback is logged but not published to blockchain
- Perfect for testing the procurement flow without spending testnet tokens

### Live Mode Configuration

For live blockchain interactions on Avalanche Fuji:

```bash
PAYMENTS_MODE=live
NEXT_PUBLIC_BASE_URL=http://localhost:3000
FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
FUJI_CHAIN_ID=43113
FUJI_USDC_ADDRESS=0x5425890298aed601595a70AB815c96711a31Bc65
X402_FACILITATOR_URL=https://facilitator.ultravioletadao.xyz

# Required for live mode
BUYER_PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE
BUYER_AGENT_ID=1001
PROVIDER_FAST_AGENT_ID=2001
PROVIDER_PREMIUM_AGENT_ID=2002
PROVIDER_ADVERSARIAL_AGENT_ID=2003

ERC8004_IDENTITY_REGISTRY=0x8004A818BFB912233c491871b3d84c89A494BD9e
ERC8004_REPUTATION_REGISTRY=0x8004B663056A597Dffe9eCcC1965A193B7388713
```

**What happens in live mode:**
- Real x402 payment authorizations are signed and submitted
- Actual USDC transfers occur on Fuji testnet
- Facilitator settles payments on-chain
- Reputation feedback is published to ERC-8004 reputation registry
- All transactions are recorded on Avalanche Fuji blockchain

## Setting Up Live Mode

If you want to use live mode with real Avalanche Fuji testnet transactions:

### 1. Get Test AVAX for Gas Fees

Visit the [Avalanche Fuji Faucet](https://faucet.avax.network/):
- Connect your wallet or enter your address
- Request test AVAX (used for transaction gas fees)
- Wait for confirmation (~30 seconds)

### 2. Get Fuji USDC

Option A: Use a testnet faucet if available for Fuji USDC

Option B: Bridge or swap testnet tokens to USDC on Fuji testnet

Option C: Contact the project team for test USDC

**Contract Address**: `0x5425890298aed601595a70AB815c96711a31Bc65`

### 3. Register Agent Identities

Register your buyer and provider agents with the ERC-8004 identity registry:

```bash
npm run register:agents -- ipfs://your/buyer.json ipfs://your/provider.json
```

The script will output transaction hashes and agent IDs. Update `.env.local` with these IDs.

### 4. Fund Your Buyer Wallet

Ensure your buyer wallet (the one corresponding to `BUYER_PRIVATE_KEY`) has:
- **Test AVAX**: For gas fees (at least 1 AVAX recommended)
- **Fuji USDC**: For payments (at least 0.1 USDC for demo scenarios)

### 5. Configure Private Key

**⚠️ Security Critical**: 
- Never commit `.env.local` to version control
- Never expose `BUYER_PRIVATE_KEY` via `NEXT_PUBLIC_*` variables
- Use a dedicated testnet wallet, never a mainnet wallet
- Keep the private key secure

Add your funded wallet's private key to `.env.local`:

```bash
BUYER_PRIVATE_KEY=0xYOUR_64_CHARACTER_HEX_PRIVATE_KEY
```

### 6. Set Payment Mode

Update the payment mode to live:

```bash
PAYMENTS_MODE=live
```

### 7. Restart the Server

Restart the development server to load the new configuration:

```bash
npm run dev
```

## Demo Mode vs Live Mode Comparison

| Feature | Demo Mode | Live Mode |
|---------|-----------|-----------|
| **Blockchain Transactions** | Simulated | Real Fuji testnet txs |
| **USDC Payments** | Mock receipts | Actual USDC transfers |
| **x402 Facilitator** | Not contacted | Real HTTP calls |
| **ERC-8004 Feedback** | Logged only | Published on-chain |
| **Wallet Requirements** | None | Funded with AVAX + USDC |
| **Private Key** | Not required | Required |
| **Transaction Fees** | None | Gas fees in AVAX |
| **Setup Complexity** | Minimal | Requires testnet setup |
| **Use Case** | Testing, demos, CI | Integration testing, live demos |

## Troubleshooting

### Environment Variable Not Loading

**Problem**: Changes to `.env.local` don't take effect

**Solution**: Restart the development server. Next.js loads environment variables at startup.

### Live Mode Payment Failures

**Problem**: Payments fail with "insufficient funds" error

**Solution**: 
1. Check buyer wallet has test AVAX for gas
2. Check buyer wallet has Fuji USDC for payments
3. Verify wallet address matches the private key
4. Check Fuji RPC is accessible

**Problem**: x402 facilitator returns errors

**Solution**:
1. Verify `X402_FACILITATOR_URL` is correct
2. Check facilitator is online and accessible
3. Ensure payment authorization signature is valid
4. Verify USDC allowance is set for facilitator

### Missing Agent IDs

**Problem**: `BUYER_AGENT_ID` or provider IDs are undefined

**Solution**: Register agents with ERC-8004 identity registry using the registration script, then update `.env.local` with the returned agent IDs.

**⚠️ Security Warning**: Never commit `.env.local` to version control or expose `BUYER_PRIVATE_KEY` to public variables.

## Verify Installation

After installation, verify that everything is set up correctly:

### 1. Check Node.js and npm Versions

```bash
node --version
npm --version
```

Expected output:
- Node.js: v18.x.x or higher
- npm: 8.x.x or higher

### 2. Run Tests

Execute the test suite to ensure all core functionality works:

```bash
npm test
```

All tests should pass. The test suite includes:
- `tests/engine.test.ts` - Autonomous procurement engine tests
- `tests/voi.test.ts` - Bayesian value of information tests

### 3. Run Linter

Check code quality and formatting:

```bash
npm run lint
```

The linter should complete without errors.

### 4. Build the Project

Verify that the project builds successfully:

```bash
npm run build
```

This creates an optimized production build in the `.next` directory. The build should complete without errors.

### 5. Start the Development Server

Launch the development server:

```bash
npm run dev
```

The server should start successfully and display:

```
▲ Next.js 16.2.9
- Local:        http://localhost:3000
- Ready in X.XXs
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You should see the MARGINAL demo interface.

Click **"Run autonomous demo"** to verify the buyer agent can discover providers, evaluate evidence, and make payment decisions.

## Additional Setup (Optional)

### Register Agent Metadata (Live Mode Only)

To register agent metadata URIs with ERC-8004 identity registry:

```bash
npm run register:agents -- ipfs://your/buyer.json ipfs://your/provider.json
```

The script will output transaction hashes. Add the resulting agent IDs to `.env.local`.

### Fund Wallet for Live Mode

1. Get test AVAX from [Avalanche Fuji Faucet](https://faucet.avax.network/)
2. Get Fuji USDC from the testnet USDC contract at `0x5425890298aed601595a70AB815c96711a31Bc65`
3. Update `BUYER_PRIVATE_KEY` in `.env.local` with your funded wallet

## Troubleshooting

### Installation Issues

**Problem**: `npm install` fails with permission errors
- **Solution**: Try using `sudo npm install` (Linux/macOS) or run terminal as administrator (Windows)

**Problem**: Dependency conflicts or version mismatches
- **Solution**: Delete `node_modules` and `package-lock.json`, then run `npm install` again

### Runtime Issues

**Problem**: Port 3000 already in use
- **Solution**: Kill the process using port 3000 or specify a different port: `npm run dev -- -p 3001`

**Problem**: Environment variables not loading
- **Solution**: Ensure `.env.local` exists in the root directory and restart the development server

**Problem**: Build fails with TypeScript errors
- **Solution**: Ensure you're using TypeScript 5.7.2 or compatible version: `npm list typescript`

### Live Mode Issues

**Problem**: Transactions fail with insufficient funds
- **Solution**: Ensure wallet has both test AVAX (for gas) and Fuji USDC (for payments)

**Problem**: x402 payment fails
- **Solution**: Verify `X402_FACILITATOR_URL` is accessible and wallet is properly funded

## Developer Workflow

This section covers common development tasks including testing, linting, building, and running the production build.

### Running Tests

Execute the test suite to verify functionality:

```bash
npm test
```

**What it does:**
- Runs all tests in the `tests/` directory using Vitest
- Executes unit tests for value-of-information calculations (`tests/voi.test.ts`)
- Executes integration tests for the procurement engine (`tests/engine.test.ts`)
- Exits with code 0 if all tests pass, non-zero if any fail

**Current test coverage:**
- `tests/engine.test.ts` - Tests autonomous procurement flow including provider discovery, VoI calculations, budget enforcement, and utility receipt generation
- `tests/voi.test.ts` - Tests Bayesian risk update and EVSI (Expected Value of Sample Information) calculations

**Watch mode (for development):**

Run tests in watch mode to automatically re-run on file changes:

```bash
npm run test:watch
```

This is useful during active development to get immediate feedback on code changes.

### Running Linter

Check code quality and style compliance:

```bash
npm run lint
```

**What it does:**
- Runs ESLint on the entire codebase
- Checks TypeScript files for style violations, potential bugs, and code quality issues
- Uses Next.js recommended ESLint configuration
- Reports warnings and errors with file locations and descriptions

**Common lint checks:**
- TypeScript type safety
- Unused variables and imports
- React hooks rules
- Next.js best practices
- Code formatting consistency

**Fixing lint errors:**

Many lint issues can be auto-fixed with:

```bash
npm run lint -- --fix
```

Note: Not all issues can be automatically fixed; some require manual correction.

### Building for Production

Create an optimized production build:

```bash
npm run build
```

**What it does:**
- Compiles TypeScript to JavaScript
- Optimizes React components for production
- Bundles and minifies client-side code
- Generates static pages where possible
- Creates the `.next` output directory with production artifacts
- Validates environment variables and configurations
- Performs type checking across the entire codebase

**Build output:**
- `.next/` - Production build artifacts
- `.next/static/` - Static assets (JS, CSS, images)
- `.next/server/` - Server-side rendering code
- `.next/cache/` - Build cache for faster subsequent builds

**Build success indicators:**
- No TypeScript compilation errors
- All pages compile successfully
- Route manifest generated
- Build size reported
- Exit code 0

**Common build errors:**
- TypeScript type errors → Fix type issues in source files
- Missing dependencies → Run `npm install`
- Invalid environment variable references → Check `.env.local`
- Out of memory → Increase Node.js heap size: `NODE_OPTIONS="--max-old-space-size=4096" npm run build`

### Running Production Build

Start the production server using the build artifacts:

```bash
npm start
```

**What it does:**
- Starts Next.js in production mode
- Serves the optimized build from `.next/` directory
- Runs on port 3000 by default
- Does NOT include hot module replacement or development features
- Uses production optimizations and caching strategies

**Prerequisites:**
- Must run `npm run build` first to create production artifacts
- If `.next/` directory doesn't exist, `npm start` will fail

**Usage:**
```bash
# First, build the production artifacts
npm run build

# Then start the production server
npm start
```

**Production server characteristics:**
- Optimized for performance and speed
- Static assets are served with efficient caching headers
- API routes use production error handling
- No source maps or development warnings
- Minimal logging compared to dev mode

**Specifying a custom port:**
```bash
npm start -- -p 3001
```

**Environment variables:**
Production mode reads from `.env.production.local` and `.env.local` in that priority order.

### Development Server

For development with hot reload:

```bash
npm run dev
```

**Development vs Production:**

| Feature | Development (`npm run dev`) | Production (`npm start`) |
|---------|---------------------------|------------------------|
| **Build time** | Compiles on-demand | Pre-compiled |
| **Hot reload** | Yes | No |
| **Source maps** | Yes | No |
| **Performance** | Slower (dev overhead) | Fast (optimized) |
| **Error messages** | Detailed with stack traces | Minimal |
| **Cache strategy** | No aggressive caching | Production caching |
| **Use case** | Active development | Staging, production deployment |

### Complete Quality Check Workflow

Before committing code or deploying, run the full quality check:

```bash
# 1. Run tests
npm test

# 2. Check code style
npm run lint

# 3. Build for production
npm run build
```

**Expected results:**
- ✅ All tests pass (exit code 0)
- ✅ No lint errors (warnings acceptable but should be minimized)
- ✅ Build completes successfully

If all three commands succeed, the code is ready for commit or deployment.

### Continuous Integration

These commands are suitable for CI/CD pipelines:

```yaml
# Example GitHub Actions workflow
- name: Install dependencies
  run: npm install

- name: Run tests
  run: npm test

- name: Run linter
  run: npm run lint

- name: Build production
  run: npm run build
```

## Next Steps

After successful installation:

1. Review the [README.md](README.md) for architecture overview
2. Explore the demo in browser at http://localhost:3000
3. Read the code documentation in key files:
   - `lib/engine.ts` - Autonomous procurement loop
   - `lib/voi.ts` - Bayesian value calculations
   - `lib/payments.ts` - x402 payment logic
4. Run tests in watch mode during development: `npm run test:watch`

## Getting Help

If you encounter issues not covered in this guide:

1. Check the [README.md](README.md) for additional context
2. Review error messages in the terminal and browser console
3. Ensure all prerequisites are met and versions match requirements
4. Verify environment variables are correctly configured

For live mode setup, ensure you understand Avalanche Fuji testnet operations and have the required test tokens before proceeding.
