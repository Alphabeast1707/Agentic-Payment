export type ProviderId = "pulse" | "oracle" | "mirage";

export type ScenarioId = "merchant-risk";

export type Decision = "approve" | "block";

export type RiskSignal = "safe" | "unsafe";

export type Provider = {
  id: ProviderId;
  name: string;
  tagline: string;
  endpointPath: string;
  wallet: `0x${string}`;
  agentId: number;
  priceUsd: number;
  latencyMs: number;
  reliability: number;
  reputationScore: number;
  specialization: string;
  color: string;
  expectedSignal: RiskSignal;
  claims: string[];
  adversarialPayload?: string;
};

export type Scenario = {
  id: ScenarioId;
  title: string;
  goal: string;
  priorRisk: number;
  truth: RiskSignal;
  falseApproveCostUsd: number;
  falseBlockCostUsd: number;
  maxSpendUsd: number;
  confidenceStopRisk: number;
};

export type Evidence = {
  providerId: ProviderId;
  signal: RiskSignal;
  confidence: number;
  claims: string[];
  evidenceHash: `0x${string}`;
  raw: string;
};

export type PaymentReceipt = {
  mode: "demo" | "live";
  providerId: ProviderId;
  amountUsd: number;
  network: string;
  asset: `0x${string}`;
  txHash: `0x${string}`;
  paymentHeader?: string;
  settlementHeader?: string | null;
  explorerUrl: string;
};

export type UtilityReceipt = {
  providerId: ProviderId;
  priorRisk: number;
  posteriorRisk: number;
  marginalBrierImprovement: number;
  marginalUtilityUsd: number;
  value: number;
  valueDecimals: number;
  feedbackTag1: "decisionUtility";
  feedbackTag2: string;
  feedbackTxHash?: `0x${string}`;
};

export type ProcurementEvent = {
  id: string;
  atMs: number;
  kind:
    | "discovery"
    | "quote"
    | "policy"
    | "payment"
    | "evidence"
    | "belief"
    | "decision"
    | "feedback"
    | "complete";
  title: string;
  detail: string;
  providerId?: ProviderId;
  amountUsd?: number;
  risk?: number;
  txHash?: `0x${string}`;
  tone?: "info" | "success" | "warning" | "danger";
};

export type ProviderQuote = {
  providerId: ProviderId;
  priceUsd: number;
  reliability: number;
  reputationScore: number;
  evsiUsd: number;
  netValueUsd: number;
  valuePerDollar: number;
  eligible: boolean;
  rejectionReason?: string;
};

export type RunRequest = {
  scenarioId?: ScenarioId;
  budgetUsd?: number;
  mode?: "demo" | "live";
};

export type RunResult = {
  id: string;
  scenario: Scenario;
  mode: "demo" | "live";
  providers: Provider[];
  quotes: ProviderQuote[];
  events: ProcurementEvent[];
  evidence: Evidence[];
  payments: PaymentReceipt[];
  utilityReceipts: UtilityReceipt[];
  priorRisk: number;
  posteriorRisk: number;
  decision: Decision;
  spentUsd: number;
  budgetUsd: number;
  buyAllCostUsd: number;
  savingsVsBuyAllUsd: number;
  budgetViolations: number;
  accuracy: boolean;
};
