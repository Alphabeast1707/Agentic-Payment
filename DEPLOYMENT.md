# Deployment and Production Considerations

## Overview

This document outlines the requirements, considerations, and steps needed to deploy MARGINAL in a production environment. **The current implementation is a hackathon prototype** and requires significant hardening before production use.

For a complete list of implementation limitations, see [CAVEATS.md](CAVEATS.md).

---

## Table of Contents

1. [Production Readiness Status](#production-readiness-status)
2. [Deployment Architecture](#deployment-architecture)
3. [Infrastructure Requirements](#infrastructure-requirements)
4. [Security Considerations](#security-considerations)
5. [Scalability and Performance](#scalability-and-performance)
6. [Monitoring and Observability](#monitoring-and-observability)
7. [Disaster Recovery](#disaster-recovery)
8. [Deployment Checklist](#deployment-checklist)

---

## Production Readiness Status

### Current State: Hackathon Prototype

MARGINAL is currently a **proof-of-concept** demonstrating:
- ✅ Autonomous evidence procurement with VoI decision-making
- ✅ x402 payments on Avalanche Fuji testnet
- ✅ ERC-8004 reputation feedback publication
- ✅ Basic budget enforcement and policy controls
- ✅ Real-time dashboard for procurement monitoring

### Critical Gaps for Production

The following must be addressed before production deployment:

#### 1. Data Persistence (CRITICAL)
- **Current:** All state is in-memory; restarts lose all data
- **Required:** PostgreSQL or similar for:
  - Task history and audit trails
  - Payment receipts and evidence storage
  - Provider reputation calibration data
  - Budget spending counters with atomic increments


#### 2. Key Management (CRITICAL)
- **Current:** Private keys in environment variables
- **Required:** 
  - AWS KMS, HashiCorp Vault, or similar secure key storage
  - Hardware Security Module (HSM) for signing operations
  - Key rotation policies and multi-signature workflows
  - Separate keys for different environments (dev/staging/prod)

#### 3. Authentication and Authorization (CRITICAL)
- **Current:** Public API endpoints with no access control
- **Required:**
  - API key authentication for `/api/runs` endpoint
  - Role-based access control (buyer vs admin vs viewer)
  - Rate limiting per API consumer (e.g., 100 requests/hour)
  - Request quotas and spending limits per user/org

#### 4. Error Recovery (HIGH PRIORITY)
- **Current:** Minimal retry logic; failures abort tasks
- **Required:**
  - Exponential backoff with jitter for provider calls
  - Facilitator failover with health checks
  - Circuit breaker pattern for external dependencies
  - Dead letter queue for failed procurements

#### 5. Test Coverage (HIGH PRIORITY)
- **Current:** 3 basic tests; no property-based testing
- **Required:**
  - Implement all 20 properties from design document
  - Integration tests for failure modes (timeouts, outages)
  - End-to-end tests with real Fuji transactions
  - Target: >80% line coverage, >70% branch coverage

---

## Deployment Architecture

### Recommended Production Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Load Balancer (ALB/NGINX)                │
│                  (SSL termination, rate limiting)            │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Next.js Application Cluster                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  App Server  │  │  App Server  │  │  App Server  │      │
│  │   Instance   │  │   Instance   │  │   Instance   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
         │                   │                   │
         ▼                   ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│                    Shared Data Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  PostgreSQL  │  │  Redis Cache │  │  Task Queue  │      │
│  │   (Primary)  │  │   (Hot data) │  │  (RabbitMQ)  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
         │                   │                   │
         ▼                   ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│                   External Dependencies                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Avalanche    │  │  ERC-8004    │  │  x402        │      │
│  │ Fuji/Mainnet │  │  Registry    │  │ Facilitator  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

**Load Balancer:**
- SSL/TLS termination with certificates
- Rate limiting and DDoS protection
- Health checks and automatic failover
- Request routing to healthy instances

**Application Servers:**
- Stateless Next.js instances (can scale horizontally)
- Handle API requests and procurement orchestration
- Connect to shared data layer for persistence
- Emit metrics and structured logs


**Data Layer:**
- **PostgreSQL:** Task history, audit logs, payment receipts, provider metadata
- **Redis:** Provider quote caching, reputation scores, session data
- **Task Queue:** Asynchronous procurement jobs, retry handling

**External Services:**
- **Blockchain RPC:** Avalanche nodes (Fuji testnet or mainnet)
- **ERC-8004 Contracts:** Identity and reputation registries
- **x402 Facilitators:** Payment settlement services (primary + backup)

---

## Infrastructure Requirements

### Compute Resources

#### Minimum Configuration (Development/Staging)
- **Application Servers:** 2x t3.medium (2 vCPU, 4GB RAM)
- **Database:** db.t3.small PostgreSQL (2 vCPU, 2GB RAM)
- **Cache:** cache.t3.micro Redis (2 vCPU, 0.5GB RAM)
- **Expected capacity:** ~50 concurrent tasks, ~500 procurement decisions/day

#### Recommended Configuration (Production)
- **Application Servers:** 3-5x t3.large (2 vCPU, 8GB RAM) with autoscaling
- **Database:** db.r5.large PostgreSQL (2 vCPU, 16GB RAM) with read replicas
- **Cache:** cache.r5.large Redis (2 vCPU, 13GB RAM) with cluster mode
- **Expected capacity:** ~500 concurrent tasks, ~10,000 procurement decisions/day

### Storage Requirements

**Database Storage:**
- **Audit logs:** ~1KB per event × ~50 events/task = 50KB/task
- **Evidence receipts:** ~5KB per evidence × ~3 providers/task = 15KB/task
- **Total per task:** ~65KB
- **Monthly growth:** 10,000 tasks/day × 65KB = 650MB/day = ~20GB/month

**Recommendation:** Start with 100GB provisioned storage, enable autoscaling


### Network Configuration

**Inbound:**
- Port 443 (HTTPS) — Public API and dashboard access
- Port 80 (HTTP) — Redirect to HTTPS

**Outbound (Egress):**
- Port 443 — Avalanche RPC endpoints, x402 facilitators, ERC-8004 registries
- Port 9650 — Alternative Avalanche node ports (if using direct node connections)

**Security Groups:**
- Application servers: Allow 443 from load balancer, 22 (SSH) from bastion only
- Database: Allow 5432 from application servers only (no public access)
- Redis: Allow 6379 from application servers only (no public access)

### DNS and SSL

**Domain Setup:**
- Primary domain: `api.marginal.example.com` for API endpoints
- Dashboard domain: `app.marginal.example.com` for UI
- Admin domain: `admin.marginal.example.com` for management interface

**SSL Certificates:**
- Use AWS Certificate Manager (ACM) or Let's Encrypt
- Enable automatic renewal
- Enforce TLS 1.2 or higher
- Configure HSTS headers for security

---

## Security Considerations

### 1. Wallet Key Management

**Critical Security Requirement:** Private keys must NEVER be stored in code, environment variables, or plain text.

#### Recommended Approach: AWS KMS

```typescript
// Example: Secure key retrieval from AWS KMS
import { KMSClient, DecryptCommand } from "@aws-sdk/client-kms";

async function getBuyerPrivateKey(): Promise<string> {
  const kmsClient = new KMSClient({ region: "us-east-1" });
  const encryptedKey = process.env.ENCRYPTED_BUYER_KEY;
  
  const command = new DecryptCommand({
    CiphertextBlob: Buffer.from(encryptedKey, "base64"),
    KeyId: "arn:aws:kms:us-east-1:123456789:key/your-key-id"
  });
  
  const response = await kmsClient.send(command);
  return Buffer.from(response.Plaintext).toString("utf-8");
}
```


#### Alternative: HashiCorp Vault

```typescript
// Example: Retrieve key from Vault
import vault from "node-vault";

async function getBuyerPrivateKey(): Promise<string> {
  const client = vault({
    apiVersion: "v1",
    endpoint: process.env.VAULT_ADDR,
    token: process.env.VAULT_TOKEN
  });
  
  const result = await client.read("secret/data/marginal/buyer-key");
  return result.data.data.privateKey;
}
```

#### Key Rotation Policy

- **Frequency:** Rotate buyer wallet keys every 90 days
- **Process:**
  1. Generate new wallet and fund with test/production assets
  2. Update ERC-8004 identity registry with new wallet address
  3. Deploy new key to KMS/Vault
  4. Update application configuration
  5. Monitor for 24 hours before decommissioning old wallet
  6. Transfer remaining funds from old wallet to new wallet

### 2. API Authentication

**Required Implementation:**

```typescript
// Example: API key middleware
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export async function authenticateAPIKey(req: NextRequest): Promise<boolean> {
  const apiKey = req.headers.get("x-api-key");
  if (!apiKey) return false;
  
  // Hash API key for comparison
  const hashedKey = crypto.createHash("sha256").update(apiKey).digest("hex");
  
  // Check against database of authorized keys
  const authorized = await db.query(
    "SELECT 1 FROM api_keys WHERE key_hash = $1 AND active = true",
    [hashedKey]
  );
  
  return authorized.rowCount > 0;
}
```


**Rate Limiting:**

```typescript
// Example: Redis-based rate limiter
import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL);

async function checkRateLimit(apiKey: string): Promise<boolean> {
  const key = `ratelimit:${apiKey}`;
  const limit = 100; // requests per hour
  const window = 3600; // 1 hour in seconds
  
  const current = await redis.incr(key);
  if (current === 1) {
    await redis.expire(key, window);
  }
  
  return current <= limit;
}
```

### 3. Input Validation

**Critical:** All API inputs must be validated to prevent injection attacks.

```typescript
import { z } from "zod";

const TaskRequestSchema = z.object({
  goal: z.string().min(10).max(500),
  budgetUsd: z.number().positive().max(10), // Max $10 per task
  deadlineMs: z.number().positive(),
  utilityFunction: z.enum(["merchant-risk", "data-quality"]),
});

export async function validateTaskRequest(data: unknown) {
  return TaskRequestSchema.parse(data); // Throws on invalid input
}
```

### 4. Secrets Management Checklist

- [ ] Remove all private keys from `.env` files
- [ ] Configure KMS or Vault for key storage
- [ ] Rotate all keys used in development/testing
- [ ] Enable secret rotation policies (90 days)
- [ ] Audit secret access logs monthly
- [ ] Restrict secret access to minimum required roles
- [ ] Enable MFA for secret access


---

## Scalability and Performance

### Current Limitations

1. **Sequential Provider Calls**
   - Providers evaluated one at a time
   - Latency accumulates linearly (e.g., 3 providers × 200ms = 600ms)
   - **Solution:** Parallelize quote requests and EVSI calculations

2. **No Caching**
   - Provider quotes fetched every time
   - Reputation scores queried from blockchain repeatedly
   - Evidence responses not deduplicated
   - **Solution:** Implement Redis caching layer

3. **In-Memory State**
   - Cannot scale horizontally (no shared state)
   - Process restart loses all tasks
   - **Solution:** Move to database-backed state management

### Optimization Strategies

#### 1. Parallel Provider Discovery

```typescript
// Replace sequential discovery with parallel
async function discoverProviders(skillTag: string): Promise<Provider[]> {
  const providerIds = await registry.queryProviders(skillTag);
  
  // Fetch all provider metadata in parallel
  const providers = await Promise.all(
    providerIds.map(id => fetchProviderMetadata(id))
  );
  
  return providers.filter(p => p.verified);
}
```

#### 2. Redis Caching

```typescript
// Cache provider quotes with TTL
async function getCachedQuote(providerId: string): Promise<Quote | null> {
  const cached = await redis.get(`quote:${providerId}`);
  if (cached) {
    return JSON.parse(cached);
  }
  
  const quote = await fetchProviderQuote(providerId);
  await redis.setex(`quote:${providerId}`, 300, JSON.stringify(quote)); // 5 min TTL
  
  return quote;
}
```


#### 3. Database Connection Pooling

```typescript
// Configure PostgreSQL connection pool
import { Pool } from "pg";

const pool = new Pool({
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20, // Max connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

#### 4. Asynchronous Task Processing

```typescript
// Move long-running procurement to background queue
import Bull from "bull";

const procurementQueue = new Bull("procurement", process.env.REDIS_URL);

// API endpoint enqueues task
app.post("/api/runs", async (req, res) => {
  const taskRequest = await validateTaskRequest(req.body);
  
  const job = await procurementQueue.add(taskRequest, {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 }
  });
  
  res.json({ taskId: job.id, status: "queued" });
});

// Worker processes tasks from queue
procurementQueue.process(async (job) => {
  return await runProcurement(job.data);
});
```

### Expected Performance Targets

| Metric | Current (Prototype) | Target (Production) |
|--------|---------------------|---------------------|
| Task latency (3 providers) | ~2-5 seconds | <1 second |
| Concurrent tasks | ~10 | 500+ |
| API response time (P95) | ~500ms | <200ms |
| Provider quote caching | None | 95% hit rate |
| Database query latency (P95) | N/A (in-memory) | <50ms |
| Throughput | ~100 tasks/hour | 10,000 tasks/hour |


---

## Monitoring and Observability

### Required Monitoring Infrastructure

#### 1. Application Metrics (Prometheus + Grafana)

**Key Metrics to Track:**

```typescript
// Example: Prometheus metrics
import client from "prom-client";

const taskDuration = new client.Histogram({
  name: "marginal_task_duration_seconds",
  help: "Time to complete procurement task",
  labelNames: ["status", "provider_count"],
});

const budgetUtilization = new client.Gauge({
  name: "marginal_budget_utilization",
  help: "Percentage of task budget spent",
  labelNames: ["task_id"],
});

const providerPaymentSuccess = new client.Counter({
  name: "marginal_provider_payment_total",
  help: "Total provider payments by status",
  labelNames: ["provider_id", "status"], // status: success, failed, timeout
});

const voiCalculationLatency = new client.Histogram({
  name: "marginal_voi_calculation_seconds",
  help: "Time to calculate EVSI for provider",
  labelNames: ["provider_id"],
});
```

**Critical Dashboards:**

1. **Procurement Overview**
   - Active tasks (gauge)
   - Tasks completed per minute (rate)
   - Task success rate (%)
   - Average task duration (histogram)

2. **Financial Monitoring**
   - Total spend per hour/day (counter)
   - Budget violations (counter, should be 0)
   - Average cost per task (gauge)
   - Cost savings vs buy-all baseline (%)

3. **Provider Performance**
   - Provider payment success rate per provider
   - Provider latency P50/P95/P99 per provider
   - Provider EVSI scores over time
   - Provider reputation changes

4. **System Health**
   - API endpoint latency P95
   - Database connection pool utilization
   - Redis cache hit rate
   - Error rate by type


#### 2. Structured Logging (ELK Stack or CloudWatch)

**Log Format:**

```typescript
// Example: Structured logging
import winston from "winston";

const logger = winston.createLogger({
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "audit.log" }),
  ],
});

// Log procurement events
logger.info("provider_payment_success", {
  taskId: "task-123",
  providerId: "pulse",
  amountUsd: 0.003,
  txHash: "0xabc...",
  correlationId: "run-456",
});
```

**Required Log Events:**

- Task creation (`task_created`)
- Provider discovery (`providers_discovered`)
- VoI calculations (`voi_calculated`)
- Policy checks (`policy_checked`, `policy_rejected`)
- Payments (`payment_authorized`, `payment_success`, `payment_failed`)
- Budget violations (`budget_violation_prevented`)
- Security events (`prompt_injection_detected`, `unauthorized_access`)
- Errors (`provider_timeout`, `facilitator_error`, `database_error`)

#### 3. Alerting Rules

**Critical Alerts (PagerDuty):**

| Alert | Condition | Severity | Response Time |
|-------|-----------|----------|---------------|
| Budget violation | `budget_violation_detected > 0` | CRITICAL | Immediate |
| Database down | `db_connection_errors > 5 in 1min` | CRITICAL | <5 minutes |
| Payment failures | `payment_failure_rate > 20% in 5min` | HIGH | <15 minutes |
| API errors | `error_rate > 10% in 5min` | HIGH | <15 minutes |
| Wallet balance low | `wallet_balance_usdc < 1.0` | MEDIUM | <1 hour |

**Warning Alerts (Email/Slack):**

| Alert | Condition | Action |
|-------|-----------|--------|
| High latency | `p95_latency > 5s for 10min` | Investigate performance |
| Low cache hit rate | `cache_hit_rate < 80%` | Check cache configuration |
| Provider unavailable | `provider_timeout_rate > 30%` | Contact provider |
| Facilitator slow | `facilitator_latency > 10s` | Check facilitator health |


#### 4. Distributed Tracing (OpenTelemetry)

```typescript
// Example: OpenTelemetry tracing
import { trace } from "@opentelemetry/api";

const tracer = trace.getTracer("marginal-procurement");

export async function runProcurement(request: TaskRequest) {
  return await tracer.startActiveSpan("procurement", async (span) => {
    span.setAttribute("task.id", request.taskId);
    span.setAttribute("task.budget", request.budgetUsd);
    
    try {
      // Discovery phase
      const providers = await tracer.startActiveSpan("discovery", async (subSpan) => {
        const result = await discoverProviders();
        subSpan.setAttribute("providers.count", result.length);
        return result;
      });
      
      // Procurement loop
      // ... rest of procurement logic
      
      span.setStatus({ code: SpanStatusCode.OK });
    } catch (error) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
      throw error;
    } finally {
      span.end();
    }
  });
}
```

---

## Disaster Recovery

### Backup Strategy

#### Database Backups

**Automated Backups:**
- **Frequency:** Daily full backups + continuous WAL archiving
- **Retention:** 30 days for daily backups, 7 days for point-in-time recovery
- **Storage:** S3 with cross-region replication
- **Encryption:** AES-256 at rest, TLS 1.2 in transit

**Backup Verification:**
- Weekly automated restore tests to verify backup integrity
- Monthly manual disaster recovery drills


#### Configuration Backups

```bash
# Backup critical configuration
aws s3 cp /etc/marginal/config.json s3://marginal-backups/config/$(date +%Y%m%d)/

# Backup environment variables (encrypted)
vault kv get -format=json secret/marginal/prod > env-backup.json.enc

# Backup ERC-8004 agent IDs and metadata
psql -h $DB_HOST -U $DB_USER -d marginal -c \
  "COPY (SELECT * FROM providers) TO STDOUT CSV HEADER" > providers-backup.csv
```

### Disaster Recovery Plan

#### RTO/RPO Targets

| Component | Recovery Time Objective (RTO) | Recovery Point Objective (RPO) |
|-----------|-------------------------------|--------------------------------|
| Application servers | <5 minutes | N/A (stateless) |
| Database | <15 minutes | <5 minutes |
| Redis cache | <2 minutes | N/A (cache only) |
| Complete system | <30 minutes | <5 minutes |

#### Recovery Procedures

**Scenario 1: Application Server Failure**
1. Load balancer automatically routes traffic to healthy instances
2. Auto-scaling group launches replacement instance
3. New instance pulls latest code from deployment pipeline
4. Health checks pass, instance receives traffic
5. **Expected downtime:** 0 (automatic failover)

**Scenario 2: Database Failure**
1. Monitoring alerts on database connection errors
2. Failover to read replica (promoted to primary)
3. Update application connection strings
4. Verify data consistency
5. Restore from backup if corruption detected
6. **Expected downtime:** <15 minutes

**Scenario 3: Complete Region Outage**
1. DNS failover to secondary region (manual trigger)
2. Restore database from latest S3 backup to secondary region
3. Deploy application to secondary region infrastructure
4. Update ERC-8004 registry if wallet addresses changed
5. Verify end-to-end functionality
6. **Expected downtime:** <1 hour

---

## ERC-8004 Registry Assumptions and Considerations

### Overview

MARGINAL depends on the ERC-8004 standard for **agent identity** and **reputation management**. The current implementation makes several assumptions about registry behavior, data availability, and operational requirements.

### Registry Contract Assumptions

#### 1. Identity Registry

**Assumed Contract Interface:**

```solidity
interface IERC8004Identity {
    function registerAgent(
        uint256 agentId,
        string calldata metadataURI,
        address wallet,
        string[] calldata capabilities
    ) external;
    
    function getAgent(uint256 agentId) external view returns (
        address wallet,
        string metadataURI,
        bool verified,
        uint256 registeredAt
    );
    
    function queryByCapability(string calldata capability) external view returns (uint256[] memory);
}
```

**Current Implementation Gaps:**

- **No dynamic discovery:** System uses hardcoded provider list in `lib/providers.ts` instead of querying the identity registry
- **No verification checks:** System does not verify agent `verified` status before procurement
- **No capability matching:** Provider capabilities are assumed, not discovered via registry queries
- **No wallet validation:** System does not confirm that payment recipient wallet matches registered agent wallet in ERC-8004

**Production Requirements:**

1. Implement `queryByCapability()` calls to discover providers dynamically
2. Add verification status checks and reject unverified agents
3. Validate provider wallet addresses against registry before payment authorization
4. Cache registry query results with TTL to reduce on-chain read costs

#### 2. Reputation Registry

**Assumed Contract Interface:**

```solidity
interface IERC8004Reputation {
    function submitFeedback(
        uint256 subjectAgentId,
        uint256 reviewerAgentId,
        string calldata domain,
        int256 value,
        uint8 decimals,
        bytes calldata proof,
        string calldata metadataURI
    ) external;
    
    function queryFeedback(
        uint256 subjectAgentId,
        string calldata domain,
        uint256 fromTimestamp
    ) external view returns (FeedbackEvent[] memory);
    
    function getAggregateScore(
        uint256 agentId,
        string calldata domain
    ) external view returns (int256 score, uint256 count);
}
```

**Current Implementation:**

- **Feedback publication works in live mode:** System calls `submitFeedback()` with utility receipt metadata
- **No feedback verification:** System does not check transaction success or event emission
- **No aggregate score queries:** Provider reputation scores are hardcoded, not computed from on-chain feedback
- **No historical feedback analysis:** System does not query `queryFeedback()` for provider track record

**Production Requirements:**

1. Query `getAggregateScore()` for each discovered provider to compute real-time reputation
2. Implement feedback verification by confirming transaction inclusion and event logs
3. Add historical feedback analysis to calibrate provider reliability estimates
4. Handle reputation score interpretation (e.g., mapping raw scores to 0-1 reliability range)

### Registry Data Availability

#### Synchronization Assumptions

**Current Assumption:** ERC-8004 registry state is immediately available after transactions confirm.

**Reality in Production:**

- **Block confirmation delays:** Fuji has ~2 second block time; mainnet varies
- **RPC node sync lag:** Some nodes may be 1-2 blocks behind chain head
- **Event indexing lag:** If using The Graph or similar indexer, data may lag by 5-30 seconds
- **Cross-contract consistency:** Identity and reputation registries may be separate contracts with independent state

**Mitigation Strategies:**

```typescript
// Wait for minimum confirmations before querying registry
async function waitForRegistryUpdate(txHash: string, minConfirmations = 3): Promise<void> {
  const receipt = await provider.waitForTransaction(txHash, minConfirmations);
  
  // Additional wait for indexer sync if using The Graph
  if (process.env.USE_GRAPH_INDEXER === 'true') {
    await new Promise(resolve => setTimeout(resolve, 10_000)); // 10 second buffer
  }
}

// Cache registry queries with conservative TTL
const registryCache = new LRUCache<string, Provider>({
  max: 500,
  ttl: 300_000, // 5 minutes
});
```

#### Data Completeness Assumptions

**Assumed Data Quality:**

- All registered agents have valid `metadataURI` pointing to accessible IPFS/HTTP metadata
- Metadata URIs return JSON matching expected schema
- Agent wallet addresses are valid and not zero address
- Capability tags use consistent naming (e.g., "risk-assessment" not "risk_assessment" or "riskAssessment")

**Production Handling:**

```typescript
// Validate registry data before using
async function validateProviderMetadata(provider: RegistryProvider): Promise<boolean> {
  // Check wallet address
  if (!ethers.isAddress(provider.wallet) || provider.wallet === ethers.ZeroAddress) {
    logger.warn(`Invalid wallet for agent ${provider.agentId}`);
    return false;
  }
  
  // Fetch and validate metadata
  try {
    const metadata = await fetchWithTimeout(provider.metadataURI, 5000);
    const parsed = ProviderMetadataSchema.parse(metadata); // Zod validation
    return true;
  } catch (error) {
    logger.warn(`Invalid metadata for agent ${provider.agentId}: ${error.message}`);
    return false;
  }
}
```

### Registry Operation Costs

#### Gas Cost Estimates

**Feedback Publication (Reputation Registry):**

| Operation | Estimated Gas | Cost at 25 gwei | Cost at 100 gwei |
|-----------|---------------|-----------------|------------------|
| First-time feedback submission | ~80,000 gas | ~$0.05 | ~$0.20 |
| Subsequent feedback (warm storage) | ~45,000 gas | ~$0.03 | ~$0.12 |
| Query aggregate score (view) | 0 gas (free) | $0.00 | $0.00 |
| Query historical feedback (view) | 0 gas (free) | $0.00 | $0.00 |

**Identity Registry Queries:**

- **All view functions are free** (no gas cost for read operations)
- Provider discovery via `queryByCapability` has no transaction cost
- Wallet/verification lookups via `getAgent` are free

**Budget Implications:**

- Each procurement task that buys evidence from 2-3 providers will incur ~$0.09-0.36 in feedback publication costs (at 100 gwei)
- **This is separate from the evidence purchase cost** (e.g., $0.003-0.010 per provider)
- Total task cost = evidence costs + gas costs for feedback
- **Current implementation does not account for gas costs in budget calculations**

**Production Enhancement:**

```typescript
// Factor gas costs into budget calculations
const estimatedGasCostPerFeedback = 50_000; // gas units
const gasPriceGwei = await provider.getGasPrice(); // dynamic
const gasCostUsd = (estimatedGasCostPerFeedback * gasPriceGwei * ethToUsdRate) / 1e18;

const totalTaskCost = evidenceCostsUsd + (providerCount * gasCostUsd);

if (totalTaskCost > task.budgetUsd) {
  throw new Error('Task cost including gas fees exceeds budget');
}
```

### Registry Contract Trust Model

#### Centralization vs Decentralization

**Current Trust Assumptions:**

1. **Registry contract is deployed and immutable**
   - Assumes contract at configured address will not be upgraded or replaced
   - No handling for proxy pattern upgrades or contract migrations
   
2. **Registry operator is honest**
   - Assumes registry admin (if exists) does not censor feedback or manipulate scores
   - No verification that published feedback appears in query results
   
3. **Agent registration is permissionless**
   - Assumes any agent can register without approval
   - No handling for registration requirements or whitelisting

**Production Considerations:**

- **Contract upgradeability:** If registry uses proxy pattern (EIP-1967), monitor for upgrade events and handle address changes
- **Governance risks:** Understand registry governance model (DAO, multisig, single owner) and mitigation strategies
- **Censorship resistance:** Consider off-chain reputation backup or IPFS-pinned feedback records
- **Registration requirements:** Document any KYC, staking, or verification requirements for agent registration

#### Feedback Gaming and Sybil Resistance

**Potential Attack Vectors:**

1. **Self-dealing:** Agent creates multiple buyer identities to submit fake positive feedback
2. **Collusion:** Multiple agents coordinate to boost each other's reputation
3. **Retaliation:** Malicious agents submit false negative feedback to competitors
4. **Sybil attacks:** Single actor creates many identities to amplify feedback

**Current Protections:**

- **Proof-of-payment:** Feedback requires transaction hash linking to actual payment
  - Prevents feedback without service delivery
  - Does not prevent collusion or circular payments
  
**Production Enhancements:**

```typescript
// Verify feedback authenticity
async function validateFeedbackProof(
  feedback: FeedbackEvent,
  expectedProvider: string
): Promise<boolean> {
  // Extract chain ID and tx hash from proof
  const { chainId, txHash } = parseProofOfPayment(feedback.proof);
  
  // Verify transaction exists and was successful
  const tx = await provider.getTransaction(txHash);
  const receipt = await provider.getTransactionReceipt(txHash);
  
  if (!receipt || receipt.status !== 1) {
    logger.warn(`Feedback references failed transaction: ${txHash}`);
    return false;
  }
  
  // Verify transaction involved expected provider wallet
  if (tx.to?.toLowerCase() !== expectedProvider.toLowerCase()) {
    logger.warn(`Feedback transaction recipient mismatch: ${tx.to} vs ${expectedProvider}`);
    return false;
  }
  
  return true;
}

// Weight feedback by reviewer reputation (recursive trust)
function computeWeightedReputation(
  feedbackEvents: FeedbackEvent[],
  reviewerScores: Map<string, number>
): number {
  let weightedSum = 0;
  let totalWeight = 0;
  
  for (const event of feedbackEvents) {
    const reviewerWeight = reviewerScores.get(event.reviewerAgentId) ?? 0.5;
    weightedSum += event.value * reviewerWeight;
    totalWeight += reviewerWeight;
  }
  
  return totalWeight > 0 ? weightedSum / totalWeight : 0.5; // Default 0.5 if no feedback
}
```

### Registry Availability and Fault Tolerance

#### Dependency on ERC-8004

**Critical Operations Requiring Registry:**

1. **Provider discovery** (identity registry query)
2. **Wallet validation** (identity registry lookup)
3. **Reputation calculation** (reputation registry query)
4. **Feedback publication** (reputation registry write)

**Failure Modes:**

- **Registry contract reverted/paused:** Cannot discover providers or publish feedback
- **RPC node failure:** Cannot query or write to registry
- **Network congestion:** High gas fees may make feedback publication uneconomical
- **Contract migration:** Registry address changes require reconfiguration

**Resilience Strategies:**

```typescript
// Fallback to cached provider list if registry unavailable
async function discoverProvidersWithFallback(capability: string): Promise<Provider[]> {
  try {
    const providers = await registryContract.queryByCapability(capability);
    return providers;
  } catch (error) {
    logger.warn(`Registry query failed: ${error.message}, using fallback provider list`);
    
    // Use last known good provider list from cache/database
    const fallbackProviders = await db.query(
      'SELECT * FROM cached_providers WHERE capability = $1 AND cached_at > NOW() - INTERVAL \'1 hour\'',
      [capability]
    );
    
    return fallbackProviders.rows;
  }
}

// Graceful degradation for feedback publication failures
async function publishFeedbackWithRetry(feedback: FeedbackEvent): Promise<boolean> {
  const maxRetries = 3;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const tx = await reputationRegistry.submitFeedback(/* ... */);
      await tx.wait(1);
      logger.info(`Feedback published successfully: ${tx.hash}`);
      return true;
    } catch (error) {
      logger.warn(`Feedback publication attempt ${attempt} failed: ${error.message}`);
      
      if (attempt === maxRetries) {
        // Store feedback locally for later publication
        await db.query(
          'INSERT INTO pending_feedback (provider_id, feedback_data, attempts) VALUES ($1, $2, $3)',
          [feedback.subjectAgentId, JSON.stringify(feedback), attempt]
        );
        logger.error('Feedback publication failed after max retries, stored for retry');
        return false;
      }
      
      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, 2 ** attempt * 1000));
    }
  }
  
  return false;
}
```

### Testnet vs Mainnet Differences

#### Avalanche Fuji (Testnet)

**Current Configuration:**

- ERC-8004 registry contracts deployed on Fuji testnet
- Test USDC at address `0x5425890298aed601595a70AB815c96711a31Bc65`
- Gas fees paid in test AVAX (free from faucet)
- Low transaction volume, fast block inclusion

**Testnet Assumptions:**

- Registry contract addresses are known and documented
- Test USDC is available and mintable
- Agent registration is permissionless
- No economic cost for mistakes or testing

#### Avalanche Mainnet (Production)

**Migration Considerations:**

1. **Contract Addresses Change:**
   - ERC-8004 registry contracts may have different addresses on mainnet
   - Update all contract address configurations in environment variables
   - Verify contract deployment and ownership before production launch

2. **Real Economic Costs:**
   - Gas fees paid in real AVAX (~$20-50 per transaction depending on network load)
   - USDC is real money, payment failures result in actual losses
   - Budget violations have financial consequences

3. **Higher Security Requirements:**
   - Mainnet private keys require HSM/KMS, not environment variables
   - Multi-signature wallets for buyer identity may be required
   - Contract interactions should use Defender Relayers or similar secure signing services

4. **Performance Differences:**
   - Higher transaction volume may increase confirmation times
   - Gas price volatility requires dynamic fee estimation
   - RPC rate limits may be stricter on public mainnet nodes

**Mainnet Migration Checklist:**

- [ ] Verify ERC-8004 registry contract addresses on mainnet
- [ ] Test registry read/write operations on mainnet with small amounts
- [ ] Update all environment variables to mainnet configuration
- [ ] Migrate wallet private keys to secure key management system
- [ ] Fund buyer wallet with sufficient AVAX and USDC for production load
- [ ] Register buyer agent in mainnet ERC-8004 identity registry
- [ ] Verify provider agent registrations on mainnet
- [ ] Test end-to-end procurement with minimal budget on mainnet
- [ ] Set up mainnet RPC infrastructure (Alchemy, Infura, or self-hosted nodes)
- [ ] Configure monitoring and alerting for mainnet operations
- [ ] Document rollback procedure in case of critical issues

### Registry Governance and Evolution

#### Contract Upgradeability

**If Registry Uses Proxy Pattern:**

```typescript
// Monitor for proxy upgrade events
registryContract.on('Upgraded', async (implementation) => {
  logger.critical(`ERC-8004 registry upgraded to new implementation: ${implementation}`);
  
  // Alert operations team
  await sendAlert('CRITICAL: ERC-8004 registry contract upgraded', {
    newImplementation: implementation,
    timestamp: Date.now()
  });
  
  // Pause procurement until upgrade is verified
  await pauseAllTasks('registry_upgrade_verification_required');
});
```

**If Registry Is Immutable:**

- Monitor for new registry contract deployments (e.g., v2 registry)
- Plan migration strategy for agent re-registration
- Handle coexistence of old and new registry during transition period

#### Schema Evolution

**Metadata Schema Changes:**

- Current implementation assumes specific provider metadata schema
- Future versions may add/change fields (endpoint URL format, capability tags, pricing models)
- **Use versioned schemas** with backward compatibility handling

```typescript
// Version-aware metadata parsing
interface ProviderMetadataV1 {
  version: '1.0';
  name: string;
  endpoint: string;
  capabilities: string[];
}

interface ProviderMetadataV2 {
  version: '2.0';
  name: string;
  endpoints: { [capability: string]: string }; // Multiple endpoints
  capabilities: { name: string; version: string }[]; // Versioned capabilities
}

function parseProviderMetadata(raw: unknown): ProviderMetadata {
  const parsed = JSON.parse(raw);
  
  switch (parsed.version) {
    case '1.0':
      return normalizeV1Metadata(parsed as ProviderMetadataV1);
    case '2.0':
      return normalizeV2Metadata(parsed as ProviderMetadataV2);
    default:
      throw new Error(`Unsupported metadata version: ${parsed.version}`);
  }
}
```

---

## Deployment Checklist

### Pre-Deployment Verification

Before deploying to production, complete the following checklist:

#### Infrastructure
- [ ] Provision compute resources (application servers, load balancer)
- [ ] Set up PostgreSQL database with backups enabled
- [ ] Configure Redis cache cluster
- [ ] Set up task queue (RabbitMQ or similar)
- [ ] Configure DNS records and SSL certificates
- [ ] Set up VPC, security groups, and network ACLs

#### Security
- [ ] Migrate private keys to KMS/Vault
- [ ] Implement API key authentication
- [ ] Configure rate limiting
- [ ] Enable MFA for all production access
- [ ] Audit IAM roles and permissions
- [ ] Set up secrets rotation policies
- [ ] Configure Web Application Firewall (WAF)

#### ERC-8004 Integration
- [ ] Verify registry contract addresses on target network (Fuji/Mainnet)
- [ ] Register buyer agent in identity registry
- [ ] Verify provider agent registrations
- [ ] Test registry read operations (provider discovery, reputation queries)
- [ ] Test registry write operations (feedback publication)
- [ ] Implement registry query caching
- [ ] Set up registry contract monitoring (upgrade events, ownership changes)
- [ ] Document registry trust assumptions and governance model

#### Monitoring
- [ ] Deploy Prometheus and Grafana
- [ ] Configure application metrics collection
- [ ] Set up structured logging (ELK or CloudWatch)
- [ ] Implement distributed tracing (OpenTelemetry)
- [ ] Configure alerting rules (PagerDuty or similar)
- [ ] Create operational dashboards
- [ ] Test alert delivery and escalation

#### Testing
- [ ] Run full test suite (`npm test`)
- [ ] Execute integration tests against testnet
- [ ] Perform load testing (target throughput)
- [ ] Conduct security audit
- [ ] Test disaster recovery procedures
- [ ] Verify budget enforcement under load
- [ ] Test registry failover scenarios

#### Documentation
- [ ] Update deployment runbook
- [ ] Document incident response procedures
- [ ] Create operational playbooks
- [ ] Document ERC-8004 registry assumptions and limitations
- [ ] Prepare rollback plan
- [ ] Document monitoring dashboards and alerts

### Post-Deployment Monitoring

#### First 24 Hours
- Monitor error rates and latency closely
- Verify budget enforcement is working
- Check payment success rate
- Verify feedback publication success
- Monitor wallet balances (AVAX and USDC)
- Verify registry queries are succeeding
- Check for any security alerts

#### First Week
- Review all alert triggers and adjust thresholds
- Analyze performance metrics vs targets
- Review cost vs budget projections
- Check provider reputation trends
- Verify data backup integrity
- Review security logs for anomalies
- Document any issues or incidents

#### Ongoing Operations
- Weekly review of financial metrics
- Monthly security audit review
- Quarterly disaster recovery drills
- Bi-annual key rotation
- Continuous monitoring of ERC-8004 registry health and governance

---

## Additional Resources

- [ERC-8004 Standard Specification](https://eips.ethereum.org/EIPS/eip-8004) (replace with actual link when available)
- [Avalanche Fuji Testnet Documentation](https://docs.avax.network/build/dapp/chain-settings#fuji-testnet-settings)
- [x402 Protocol Specification](https://docs.x402.org) (replace with actual link when available)
- [CAVEATS.md](CAVEATS.md) - Implementation limitations and known issues
- [SETUP.md](SETUP.md) - Local development setup instructions

---

## Support and Maintenance

For production deployment support, operational issues, or questions about this deployment guide:

- **Technical Issues:** Open an issue in the project repository
- **Security Concerns:** Contact security@example.com (replace with actual contact)
- **Registry Questions:** Refer to ERC-8004 standard documentation and registry operator contact

**This deployment guide is a living document.** Update it as production experience reveals additional considerations, best practices, or operational requirements.

