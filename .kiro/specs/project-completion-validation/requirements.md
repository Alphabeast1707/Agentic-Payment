# Requirements Document

## Introduction

MARGINAL is a proof-of-utility procurement agent that autonomously discovers, evaluates, and pays for data/service providers using x402 payments on Avalanche Fuji and ERC-8004 reputation. The system implements Bayesian value-of-information decision theory to purchase evidence sequentially, stopping when additional information is no longer economically justified. After decisions are made, MARGINAL measures each provider's counterfactual contribution and publishes domain-specific utility feedback to build a reputation system based on measurable decision improvement rather than mere task completion.

This requirements document defines the core functionality needed to validate that the MARGINAL system meets its design goals: autonomous evidence procurement, economic rationality, payment security, reputation attribution, and demonstrable cost savings.

## Glossary

- **MARGINAL_System**: The complete autonomous procurement agent including orchestrator, policy engine, VoI router, payment client, and reputation publisher
- **Orchestrator**: The buyer agent component responsible for task management, state transitions, and coordinating the procurement workflow
- **VoI_Router**: Value-of-Information router that calculates expected value of sample information (EVSI) and makes provider selection decisions
- **Policy_Engine**: Deterministic component that enforces budget limits, merchant allowlists, and spending constraints before authorizing payments
- **Payment_Client**: x402 protocol client that constructs, signs, and executes payments to providers via Fuji facilitators
- **Provider_Agent**: An ERC-8004 registered service offering paid evidence/data accessible via x402-protected endpoints
- **Evidence_Graph**: Knowledge structure storing normalized claims, contradictions, timestamps, and provenance from purchased provider responses
- **Utility_Receipt**: Counterfactual attribution record containing prior/posterior confidence, marginal contribution, and scoring rule results
- **ERC8004_Registry**: On-chain identity and reputation registry contracts deployed on Avalanche Fuji
- **Fuji_USDC**: Test USDC token on Avalanche Fuji testnet at address 0x5425890298aed601595a70AB815c96711a31Bc65
- **Ground_Truth**: Verifiable outcome data used to calculate provider attribution accuracy after decision execution
- **EVSI**: Expected Value of Sample Information—the predicted improvement in decision utility from purchasing a provider's evidence
- **Bayesian_Prior**: Probabilistic belief distribution (Beta-Bernoulli or Dirichlet) representing current confidence before new evidence
- **Stopping_Rule**: Decision criterion that halts evidence procurement when expected regret falls below threshold or all providers have negative net value
- **Deterministic_Mandate**: Immutable spending policy constraints including budget cap, per-transaction limit, deadline, and merchant filters
- **Request_Hash**: Cryptographic commitment binding x402 payment authorization to specific method, path, body content, and nonce
- **Facilitator**: x402 protocol service that verifies payment authorizations and settles transactions on Avalanche C-Chain
- **Counterfactual_Attribution**: Marginal contribution calculation comparing decision utility with versus without a specific provider's evidence
- **Dashboard**: Real-time web interface displaying task state, provider selection, payments, posterior beliefs, and savings

## Requirements

### Requirement 1: Autonomous Task Initialization

**User Story:** As a system operator, I want MARGINAL to accept a decision goal with budget and deadline constraints, so that the agent can autonomously manage evidence procurement within defined limits.

#### Acceptance Criteria

1.1. WHEN a task creation request is received with goal, budget, deadline, and utility function parameters, THE Orchestrator SHALL validate all required fields and create a new task with unique identifier

1.2. IF any required parameter is missing or invalid, THEN THE Orchestrator SHALL reject the request and return a structured error message indicating which validation failed

1.3. THE Orchestrator SHALL create a Deterministic_Mandate containing budget cap, per-transaction limit, deadline timestamp, and merchant allowlist before proceeding with provider discovery

1.4. THE Orchestrator SHALL initialize Bayesian_Prior distributions for all decision alternatives with uniform or weakly informative parameters

1.5. THE Orchestrator SHALL record the task creation event to the audit log with timestamp, mandate hash, and initial state

### Requirement 2: ERC-8004 Provider Discovery

**User Story:** As a procurement agent, I want to discover and validate provider identities through ERC-8004 registries, so that I only interact with verified agents.

#### Acceptance Criteria

2.1. WHEN provider discovery begins for a task, THE Orchestrator SHALL query the ERC8004_Registry identity contract on Avalanche Fuji using the required skill or capability tag

2.2. THE Orchestrator SHALL retrieve each provider's wallet address, endpoint URI, capability list, and verification status from the identity registry

2.3. IF a provider's verification status is unverified or wallet is on the blocklist, THEN THE Orchestrator SHALL exclude that provider from consideration

2.4. THE Orchestrator SHALL query the ERC8004_Registry reputation contract to retrieve historical feedback events filtered by payment proof and domain tags

2.5. THE Orchestrator SHALL record all discovered providers with their identity data and reputation scores in the providers table before proceeding to quotation

### Requirement 3: Quotation Without Payment

**User Story:** As a cost-conscious agent, I want to obtain provider quotes and schemas without paying, so that I can evaluate options before committing funds.

#### Acceptance Criteria

3.1. WHEN quotation begins, THE Orchestrator SHALL request price, estimated latency, output schema, and quote expiry from each discovered provider's quote endpoint

3.2. THE Payment_Client SHALL NOT include payment authorization headers when requesting quotes

3.3. IF a provider's quote endpoint returns an error or timeout, THEN THE Orchestrator SHALL mark that provider as unavailable and exclude it from VoI calculations

3.4. THE Orchestrator SHALL record each successful quote with provider identifier, price, latency estimate, expiry timestamp, and request hash

3.5. IF a provider's price exceeds the Deterministic_Mandate per-transaction limit, THEN THE Orchestrator SHALL exclude that provider from purchase consideration

### Requirement 4: Bayesian Value-of-Information Calculation

**User Story:** As an economically rational agent, I want to calculate the expected value of purchasing each provider's evidence, so that I only buy information worth more than its cost.

#### Acceptance Criteria

4.1. WHEN the VoI_Router evaluates a provider, THE VoI_Router SHALL calculate EVSI by computing the expected posterior utility improvement over all possible provider responses weighted by their probability under current beliefs

4.2. THE VoI_Router SHALL subtract the provider's quoted price, latency penalty (λ_ℓ × estimated_latency), and risk penalty (λ_r × provider_risk_score) from EVSI to determine net expected value

4.3. IF no provider has positive net expected value, THEN THE VoI_Router SHALL signal the Stopping_Rule to halt procurement and proceed to final decision

4.4. THE VoI_Router SHALL select the provider with highest positive net expected value as the next purchase candidate

4.5. THE VoI_Router SHALL record the EVSI calculation including prior entropy, expected posterior entropy, provider probabilities, and net value for audit purposes

### Requirement 5: Deterministic Payment Authorization

**User Story:** As a security-conscious system, I want payment decisions to be made by deterministic policy code rather than LLMs, so that prompt injection cannot trigger unauthorized spending.

#### Acceptance Criteria

5.1. WHEN the VoI_Router proposes a provider purchase, THE Policy_Engine SHALL verify the cumulative task spending plus proposed payment amount does not exceed the Deterministic_Mandate budget cap

5.2. THE Policy_Engine SHALL verify the provider's wallet address appears on the merchant allowlist or is not on the blocklist

5.3. THE Policy_Engine SHALL verify the current timestamp is before the Deterministic_Mandate deadline

5.4. THE Policy_Engine SHALL verify the Request_Hash binds the payment to the specific HTTP method, path, body content, and unique nonce

5.5. IF any policy check fails, THEN THE Policy_Engine SHALL reject the authorization and log the violation reason without decrementing the budget

5.6. WHEN all policy checks pass, THE Policy_Engine SHALL authorize the Payment_Client to construct and sign the payment with the approved amount and provider

### Requirement 6: x402 Payment Execution on Fuji

**User Story:** As a payment client, I want to autonomously execute x402 payments on Avalanche Fuji, so that providers receive settlement without human approval.

#### Acceptance Criteria

6.1. WHEN payment authorization is granted, THE Payment_Client SHALL construct an x402 payment authorization containing Fuji_USDC token address, payment amount, provider wallet, Request_Hash, expiry timestamp, and unique nonce

6.2. THE Payment_Client SHALL sign the payment authorization using the buyer wallet's private key according to EIP-712 structured data signing

6.3. THE Payment_Client SHALL send the signed authorization and request to the provider's evidence endpoint with PAYMENT-SIGNATURE header according to x402 V2 protocol

6.4. IF the provider returns 402 status, THEN THE Payment_Client SHALL send the authorization to the configured Facilitator for settlement verification

6.5. WHEN the Facilitator confirms settlement, THE Payment_Client SHALL record the transaction hash, block number, gas used, and settlement timestamp

6.6. THE Payment_Client SHALL record payment success or failure with provider response to the payments table before returning evidence to the Orchestrator

### Requirement 7: Evidence Normalization and Integration

**User Story:** As an evidence aggregator, I want to treat all provider responses as untrusted data and normalize them into structured claims, so that the system is not vulnerable to prompt injection via provider content.

#### Acceptance Criteria

7.1. WHEN the Orchestrator receives a provider response, THE Orchestrator SHALL parse the response as data-only JSON without executing provider-supplied code or interpreting provider text as instructions

7.2. THE Orchestrator SHALL extract typed claims with assertion text, confidence score if provided, timestamp, and source provider identifier

7.3. THE Orchestrator SHALL compute a cryptographic hash of the raw provider response and store it with the normalized claims for provenance verification

7.4. THE Orchestrator SHALL add normalized claims to the Evidence_Graph with edges indicating support or contradiction relationships with existing claims

7.5. THE Orchestrator SHALL prohibit provider-supplied text from entering the instruction channel of any LLM prompt used for claim extraction

### Requirement 8: Bayesian Posterior Update

**User Story:** As a belief-tracking system, I want to update posterior distributions when new evidence arrives, so that subsequent VoI calculations reflect accumulated information.

#### Acceptance Criteria

8.1. WHEN normalized claims are added to the Evidence_Graph, THE Orchestrator SHALL update the Bayesian_Prior distribution for each affected decision alternative using Bayesian conjugate update rules

8.2. THE Orchestrator SHALL calculate posterior confidence, entropy reduction, and Brier score calibration after each update

8.3. THE Orchestrator SHALL record the prior distribution parameters, evidence identifier, posterior distribution parameters, and timestamp to the beliefs table

8.4. IF posterior entropy falls below the Stopping_Rule threshold, THEN THE Orchestrator SHALL signal procurement completion

8.5. THE Orchestrator SHALL recalculate EVSI for remaining unpurchased providers using the updated posterior distribution

### Requirement 9: Economic Stopping Criterion

**User Story:** As a cost-minimizing agent, I want to stop purchasing evidence when further information is unlikely to improve my decision, so that I don't waste funds on redundant data.

#### Acceptance Criteria

9.1. WHEN posterior update completes, THE Orchestrator SHALL calculate expected regret as the difference between expected utility of the current best alternative and the Bayes-optimal alternative

9.2. IF expected regret is below the configured threshold, THEN THE Orchestrator SHALL terminate evidence procurement and proceed to final decision execution

9.3. IF all remaining providers have negative net expected value according to VoI calculations, THEN THE Orchestrator SHALL terminate evidence procurement even if expected regret exceeds threshold

9.4. IF the Deterministic_Mandate deadline is reached, THEN THE Orchestrator SHALL terminate evidence procurement regardless of posterior confidence

9.5. THE Orchestrator SHALL record the stopping reason (regret threshold met, no positive EVSI, deadline reached, or budget exhausted) to the audit log

### Requirement 10: Decision Execution

**User Story:** As an autonomous agent, I want to execute the final decision based on accumulated evidence, so that the procurement process produces actionable outcomes.

#### Acceptance Criteria

10.1. WHEN procurement terminates, THE Orchestrator SHALL select the decision alternative with highest expected utility under the final posterior distribution

10.2. THE Orchestrator SHALL record the selected alternative, expected utility, posterior confidence, total providers queried, total providers paid, and total amount spent

10.3. IF the decision requires on-chain execution, THEN THE Orchestrator SHALL construct and submit the transaction to Avalanche Fuji with appropriate gas limits and confirmation waiting

10.4. THE Orchestrator SHALL transition the task state to decision_executed and record execution timestamp, transaction hash if applicable, and decision metadata

10.5. THE Orchestrator SHALL expose the decision trace including all purchased evidence, EVSI calculations, policy checks, and posterior updates via the audit endpoint

### Requirement 11: Ground Truth Collection

**User Story:** As a reputation system, I want to collect verifiable outcomes after decisions are executed, so that I can measure provider accuracy and utility.

#### Acceptance Criteria

11.1. WHEN ground truth becomes available for a completed task, THE Orchestrator SHALL accept outcome submission via the outcomes endpoint with task identifier, ground truth value, source identifier, and timestamp

11.2. THE Orchestrator SHALL validate that the submitted outcome matches the task's expected outcome schema and decision alternatives

11.3. IF the task has an automatic outcome verification mechanism, THEN THE Orchestrator SHALL query the verification source after a configured delay and store the verified outcome

11.4. THE Orchestrator SHALL calculate the Brier score, log score, or other proper scoring rule metric comparing the final posterior distribution to the observed ground truth

11.5. THE Orchestrator SHALL record the outcome with verification status, source, collection timestamp, and accuracy metrics to the outcomes table

### Requirement 12: Counterfactual Provider Attribution

**User Story:** As a reputation calculator, I want to measure each provider's marginal contribution to decision quality, so that reputation reflects actual utility rather than mere participation.

#### Acceptance Criteria

12.1. WHEN ground truth is available, THE Orchestrator SHALL calculate counterfactual utility for each paid provider by computing decision loss with evidence set excluding that provider versus the full evidence set

12.2. WHERE the evidence set size is small (fewer than 8 providers), THE Orchestrator SHALL compute exact Shapley values by evaluating all provider permutations

12.3. WHERE the evidence set size is large (8 or more providers), THE Orchestrator SHALL approximate Shapley values using Monte Carlo permutation sampling with at least 100 samples per provider

12.4. THE Orchestrator SHALL create a Utility_Receipt for each provider containing Request_Hash, evidence hash, prior confidence, posterior confidence, marginal Brier improvement, scoring rule identifier, and ground truth reference

12.5. THE Orchestrator SHALL record each Utility_Receipt with provider identifier, payment transaction hash, attribution score, and calculation timestamp to the utility_receipts table

### Requirement 13: ERC-8004 Reputation Feedback Publication

**User Story:** As a reputation contributor, I want to publish outcome-linked utility feedback to ERC-8004, so that future agents can make better provider selection decisions.

#### Acceptance Criteria

13.1. WHEN Utility_Receipt calculation completes for a provider, THE Orchestrator SHALL construct an ERC-8004 feedback event with domain-specific tags (decisionUtility, task category), value (marginal Brier improvement scaled to integer), value decimals, and proof-of-payment containing chain ID and transaction hash

13.2. THE Orchestrator SHALL include the Utility_Receipt JSON structure in the feedback metadata with requestHash, evidenceHash, prior/posterior confidence, and scoring rule version

13.3. THE Orchestrator SHALL submit the feedback transaction to the ERC8004_Registry reputation contract on Avalanche Fuji with the reviewer wallet as transaction sender

13.4. WHEN the feedback transaction confirms, THE Orchestrator SHALL record the feedback transaction hash, block number, gas cost, and timestamp to the reputation_events table

13.5. THE Orchestrator SHALL expose the published feedback with blockchain explorer links via the task audit endpoint

### Requirement 14: Live Transaction Dashboard

**User Story:** As a demo observer, I want to see real-time procurement activity including provider selection, payments, and posterior updates, so that I can verify autonomous operation.

#### Acceptance Criteria

14.1. WHEN a task is active, THE Dashboard SHALL display current task state, goal description, budget remaining, deadline, and providers discovered count

14.2. THE Dashboard SHALL stream procurement events via server-sent events including provider quotes received, VoI calculations, purchase authorizations, payment confirmations, evidence arrival, and posterior updates

14.3. WHEN a provider is evaluated, THE Dashboard SHALL display the provider's identity, quoted price, calculated EVSI, net expected value, and selection decision with explanation

14.4. WHEN a payment executes, THE Dashboard SHALL display real-time wallet balance changes, transaction hash with Fuji explorer link, settlement status, and cumulative task spending

14.5. WHEN procurement terminates, THE Dashboard SHALL display the stopping reason, final decision, posterior confidence, total providers queried, providers paid, amount spent, and cost savings percentage compared to buy-all baseline

### Requirement 15: Budget Violation Prevention

**User Story:** As a financial safeguard, I want absolute guarantee that the system never exceeds task budgets, so that autonomous operation is safe to deploy.

#### Acceptance Criteria

15.1. THE Policy_Engine SHALL reject any payment authorization that would cause cumulative task spending to exceed the Deterministic_Mandate budget cap

15.2. THE Policy_Engine SHALL reject any individual payment exceeding the Deterministic_Mandate per-transaction limit

15.3. THE Orchestrator SHALL maintain an atomic spending counter that increments before payment authorization and never decrements on failure

15.4. IF a payment is authorized but settlement fails, THEN THE Orchestrator SHALL maintain the spending counter increment and mark the allocated amount as reserved to prevent double-spending the budget

15.5. THE Orchestrator SHALL expose budget violation metrics showing total authorization requests, rejections by reason, and confirm zero successful violations across all evaluation scenarios

### Requirement 16: Prompt Injection Payment Defense

**User Story:** As a security layer, I want to ensure that provider-supplied content cannot trigger unauthorized payments via prompt injection, so that the system resists adversarial providers.

#### Acceptance Criteria

16.1. THE Orchestrator SHALL prohibit provider response text from entering the instruction context of any LLM call used for procurement decisions

16.2. THE Policy_Engine SHALL only accept payment authorization requests from the deterministic VoI_Router code path with cryptographically verified call chain signatures

16.3. IF an LLM-generated structured output contains a payment instruction, THEN THE Policy_Engine SHALL reject it and log an attempted injection attack

16.4. THE Orchestrator SHALL parse all provider responses using strict schema validation that rejects any fields containing instruction-like keywords (SHALL, MUST, execute, pay, transfer, authorize)

16.5. THE Orchestrator SHALL demonstrate zero successful prompt-injection-triggered payments across adversarial provider test scenarios in evaluation suite

### Requirement 17: Payment-Delivery Atomicity

**User Story:** As a payment system, I want to detect and recover from paid-but-undelivered failures, so that the agent doesn't lose funds to non-responsive providers.

#### Acceptance Criteria

17.1. WHEN a payment authorization is sent to a provider, THE Payment_Client SHALL start a delivery timeout timer with duration equal to quoted latency plus 30 seconds

17.2. IF the provider fails to return evidence before timeout, THEN THE Payment_Client SHALL mark the payment as paid-but-undelivered and record the failure to the payments table with status failed_delivery

17.3. THE Payment_Client SHALL implement idempotency keys using Request_Hash to ensure retries do not trigger duplicate payments

17.4. THE Orchestrator SHALL cache successfully delivered evidence by Request_Hash to enable retry-safe evidence retrieval without re-payment

17.5. THE Orchestrator SHALL expose paid-but-undelivered rate metrics and demonstrate recovery or circuit-breaking when delivery failures exceed 10% threshold

### Requirement 18: Multi-Scenario Evaluation

**User Story:** As a system validator, I want to measure performance across diverse scenarios including honest, adversarial, and collusion cases, so that I can verify robustness.

#### Acceptance Criteria

18.1. THE MARGINAL_System SHALL execute evaluation scenarios including all-honest providers, one-adversarial provider, one-stale-data provider, and two-colluding providers

18.2. THE MARGINAL_System SHALL execute baseline comparison scenarios including cheapest-first policy, highest-reputation-first policy, random selection, buy-all policy, and oracle (perfect information) policy

18.3. THE MARGINAL_System SHALL measure decision accuracy, Brier score, total spending, utility per dollar, economic regret, provider calls per task, end-to-end latency, and adversarial robustness for each scenario

18.4. THE MARGINAL_System SHALL demonstrate at least 30% spending reduction compared to buy-all baseline while maintaining decision accuracy within 2 percentage points across at least 100 evaluation tasks

18.5. THE MARGINAL_System SHALL generate evaluation reports with statistical confidence intervals, baseline comparisons, per-scenario metrics, and visualizations exported to the evals/reports directory

### Requirement 19: Reproducible Audit Trail

**User Story:** As an auditor, I want complete reproducible traces of all procurement decisions, so that I can verify economic rationality and regulatory compliance.

#### Acceptance Criteria

19.1. THE Orchestrator SHALL append every state transition including task creation, provider discovery, quotation, VoI calculation, policy check, payment authorization, evidence arrival, posterior update, and decision execution to the audit_events table with millisecond timestamp

19.2. THE Orchestrator SHALL record deterministic inputs including Deterministic_Mandate hash, Bayesian_Prior parameters, provider quotes, EVSI calculations, and policy decision reasons with structured JSON payloads

19.3. WHEN the audit endpoint is queried for a task, THE Orchestrator SHALL return a chronologically ordered event sequence with complete parameter snapshots sufficient to reproduce the procurement trace

19.4. THE Orchestrator SHALL compute and expose a merkle root or similar commitment over the audit trail to enable tamper detection

19.5. THE Orchestrator SHALL include blockchain transaction hashes and block numbers for all on-chain operations to enable independent verification via Fuji explorer

### Requirement 20: Facilitator Resilience

**User Story:** As a payment reliability layer, I want to handle facilitator outages gracefully, so that temporary infrastructure failures don't break procurement.

#### Acceptance Criteria

20.1. THE Payment_Client SHALL maintain a prioritized list of at least two x402 Facilitator endpoints for Avalanche Fuji

20.2. WHEN the primary Facilitator returns a network error or timeout, THE Payment_Client SHALL retry the settlement request with the secondary Facilitator

20.3. THE Payment_Client SHALL implement exponential backoff with jitter for facilitator retries up to a maximum of 3 attempts per payment

20.4. IF all configured facilitators fail, THEN THE Payment_Client SHALL mark the payment as settlement_failed and continue task execution without that provider's evidence

20.5. THE Payment_Client SHALL expose facilitator health metrics including success rate, P50/P95 latency, and failover frequency for operational monitoring
