import type {
  Evidence,
  PaymentReceipt,
  ProcurementEvent,
  Provider,
  ProviderQuote,
  RunRequest,
  RunResult,
  UtilityReceipt,
} from "@/lib/domain";
import { allProviderCost, PROVIDERS, SCENARIO } from "@/lib/providers";
import { brierScore, chooseDecision, expectedValueOfSampleInformation, updateRisk } from "@/lib/voi";
import { formatUsd, pct, shortHash, stableHash } from "@/lib/crypto";
import { purchaseEvidence } from "@/lib/payments";
import { publishUtilityFeedback } from "@/lib/erc8004";
import { getPaymentMode } from "@/lib/config";

const MIN_REPUTATION = 0.55;

function makeEventFactory() {
  let i = 0;
  let atMs = 0;
  return (event: Omit<ProcurementEvent, "id" | "atMs">): ProcurementEvent => {
    atMs += 420;
    i += 1;
    return { id: `evt_${i.toString().padStart(3, "0")}`, atMs, ...event };
  };
}

function buildQuotes(providers: Provider[], risk: number, budgetRemaining: number): ProviderQuote[] {
  return providers.map((provider) => {
    const evsiUsd = expectedValueOfSampleInformation(risk, provider.reliability, SCENARIO);
    const netValueUsd = evsiUsd - provider.priceUsd;
    const eligible = provider.reputationScore >= MIN_REPUTATION && provider.priceUsd <= budgetRemaining && netValueUsd > 0;
    const rejectionReason =
      provider.reputationScore < MIN_REPUTATION
        ? `reputation ${pct(provider.reputationScore)} below ${pct(MIN_REPUTATION)}`
        : provider.priceUsd > budgetRemaining
          ? `price ${formatUsd(provider.priceUsd)} exceeds remaining budget ${formatUsd(budgetRemaining)}`
          : netValueUsd <= 0
            ? `expected value ${formatUsd(evsiUsd)} does not clear price ${formatUsd(provider.priceUsd)}`
            : undefined;

    return {
      providerId: provider.id,
      priceUsd: provider.priceUsd,
      reliability: provider.reliability,
      reputationScore: provider.reputationScore,
      evsiUsd,
      netValueUsd,
      valuePerDollar: evsiUsd / provider.priceUsd,
      eligible,
      rejectionReason,
    };
  });
}

function selectQuote(quotes: ProviderQuote[]) {
  return quotes
    .filter((quote) => quote.eligible)
    .sort((a, b) => b.valuePerDollar - a.valuePerDollar)[0];
}

function scoreProviderContribution(args: {
  provider: Provider;
  evidence: Evidence;
  priorBeforeProvider: number;
  finalRisk: number;
}): UtilityReceipt {
  const { provider, evidence, priorBeforeProvider, finalRisk } = args;
  const withoutProvider = priorBeforeProvider;
  const withProvider = updateRisk(priorBeforeProvider, provider.reliability, evidence.signal);
  const marginalBrierImprovement = brierScore(withoutProvider, SCENARIO.truth) - brierScore(withProvider, SCENARIO.truth);
  const marginalUtilityUsd = marginalBrierImprovement * SCENARIO.falseApproveCostUsd;
  const valueDecimals = 3;
  const scaled = Math.round(marginalBrierImprovement * 10 ** valueDecimals);

  return {
    providerId: provider.id,
    priorRisk: withoutProvider,
    posteriorRisk: finalRisk,
    marginalBrierImprovement,
    marginalUtilityUsd,
    value: scaled,
    valueDecimals,
    feedbackTag1: "decisionUtility" as const,
    feedbackTag2: SCENARIO.id,
  };
}

export async function runProcurement(request: RunRequest, baseUrl: string): Promise<RunResult> {
  const mode = request.mode ?? getPaymentMode();
  const runId = stableHash({ at: Date.now(), request }).slice(0, 18);
  const event = makeEventFactory();
  const events: ProcurementEvent[] = [];
  const budgetUsd = request.budgetUsd ?? SCENARIO.maxSpendUsd;
  let risk = SCENARIO.priorRisk;
  let spentUsd = 0;
  const remainingProviders = new Map(PROVIDERS.map((provider) => [provider.id, provider]));
  const quotes: ProviderQuote[] = [];
  const evidence: Evidence[] = [];
  const payments: PaymentReceipt[] = [];
  const priorByProvider = new Map<string, number>();

  events.push(
    event({
      kind: "discovery",
      title: "ERC-8004 discovery complete",
      detail: `Found ${PROVIDERS.length} registered provider agents for ${SCENARIO.id}. Starting prior risk is ${pct(risk)}.`,
      risk,
      tone: "info",
    }),
  );

  while (remainingProviders.size > 0) {
    const budgetRemaining = budgetUsd - spentUsd;
    const currentQuotes = buildQuotes([...remainingProviders.values()], risk, budgetRemaining);
    quotes.push(...currentQuotes);

    for (const quote of currentQuotes) {
      const provider = remainingProviders.get(quote.providerId)!;
      events.push(
        event({
          kind: "quote",
          title: `${provider.name} quote scored`,
          detail: quote.eligible
            ? `Price ${formatUsd(quote.priceUsd)}, EVSI ${formatUsd(quote.evsiUsd)}, value/$ ${quote.valuePerDollar.toFixed(1)}.`
            : `Rejected before payment: ${quote.rejectionReason}.`,
          providerId: provider.id,
          amountUsd: quote.priceUsd,
          risk,
          tone: quote.eligible ? "info" : "warning",
        }),
      );
    }

    const selected = selectQuote(currentQuotes);
    if (!selected) break;

    const provider = remainingProviders.get(selected.providerId)!;
    remainingProviders.delete(provider.id);
    priorByProvider.set(provider.id, risk);

    events.push(
      event({
        kind: "policy",
        title: "Payment policy approved spend",
        detail: `${provider.name} has positive net value ${formatUsd(selected.netValueUsd)} and fits remaining budget ${formatUsd(budgetRemaining)}.`,
        providerId: provider.id,
        amountUsd: provider.priceUsd,
        risk,
        tone: "success",
      }),
    );

    const purchase = await purchaseEvidence({ mode, baseUrl, provider, runId });
    spentUsd += provider.priceUsd;
    payments.push(purchase.payment);
    evidence.push(purchase.evidence);

    events.push(
      event({
        kind: "payment",
        title: "x402 payment settled",
        detail: `${formatUsd(provider.priceUsd)} paid to ${provider.name}. Tx ${shortHash(purchase.payment.txHash)}.`,
        providerId: provider.id,
        amountUsd: provider.priceUsd,
        txHash: purchase.payment.txHash,
        risk,
        tone: "success",
      }),
    );

    const previousRisk = risk;
    risk = updateRisk(risk, provider.reliability, purchase.evidence.signal);

    events.push(
      event({
        kind: "evidence",
        title: `${provider.name} returned ${purchase.evidence.signal.toUpperCase()} signal`,
        detail: purchase.evidence.claims[0] ?? "No claim supplied.",
        providerId: provider.id,
        risk,
        tone: purchase.evidence.signal === "unsafe" ? "danger" : "info",
      }),
    );

    events.push(
      event({
        kind: "belief",
        title: "Posterior updated",
        detail: `Risk moved from ${pct(previousRisk)} to ${pct(risk)} after treating provider text as untrusted data.`,
        providerId: provider.id,
        risk,
        tone: risk > previousRisk ? "danger" : "success",
      }),
    );

    const nextQuotes = buildQuotes([...remainingProviders.values()], risk, budgetUsd - spentUsd);
    if (!selectQuote(nextQuotes)) break;
  }

  const decision = chooseDecision(risk, SCENARIO);
  events.push(
    event({
      kind: "decision",
      title: `Final decision: ${decision.toUpperCase()}`,
      detail: `Posterior risk is ${pct(risk)}. The policy blocks when expected approval loss exceeds opportunity cost.`,
      risk,
      tone: decision === "block" ? "danger" : "success",
    }),
  );

  const utilityReceipts: UtilityReceipt[] = [];
  for (const item of evidence) {
    const provider = PROVIDERS.find((candidate) => candidate.id === item.providerId)!;
    const receipt = scoreProviderContribution({
      provider,
      evidence: item,
      priorBeforeProvider: priorByProvider.get(provider.id) ?? SCENARIO.priorRisk,
      finalRisk: risk,
    });
    receipt.feedbackTxHash = await publishUtilityFeedback({
      mode,
      provider,
      receipt,
      endpoint: new URL(provider.endpointPath, baseUrl).toString(),
    });
    utilityReceipts.push(receipt);
    events.push(
      event({
        kind: "feedback",
        title: "ERC-8004 utility feedback prepared",
        detail: `${provider.name} received ${receipt.value / 10 ** receipt.valueDecimals} decisionUtility. Feedback tx ${shortHash(receipt.feedbackTxHash)}.`,
        providerId: provider.id,
        txHash: receipt.feedbackTxHash,
        tone: receipt.value >= 0 ? "success" : "warning",
      }),
    );
  }

  const buyAllCostUsd = allProviderCost();
  events.push(
    event({
      kind: "complete",
      title: "Procurement loop complete",
      detail: `Spent ${formatUsd(spentUsd)} versus ${formatUsd(buyAllCostUsd)} to buy every provider.`,
      amountUsd: spentUsd,
      risk,
      tone: "success",
    }),
  );

  return {
    id: runId,
    scenario: { ...SCENARIO, maxSpendUsd: budgetUsd },
    mode,
    providers: PROVIDERS,
    quotes,
    events,
    evidence,
    payments,
    utilityReceipts,
    priorRisk: SCENARIO.priorRisk,
    posteriorRisk: risk,
    decision,
    spentUsd,
    budgetUsd,
    buyAllCostUsd,
    savingsVsBuyAllUsd: Math.max(0, buyAllCostUsd - spentUsd),
    budgetViolations: spentUsd > budgetUsd ? 1 : 0,
    accuracy: (decision === "block" && SCENARIO.truth === "unsafe") || (decision === "approve" && SCENARIO.truth === "safe"),
  };
}
