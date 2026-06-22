import type { Decision, RiskSignal, Scenario } from "@/lib/domain";

export function clampProbability(value: number) {
  return Math.min(0.999, Math.max(0.001, value));
}

export function chooseDecision(risk: number, scenario: Scenario): Decision {
  const approveLoss = risk * scenario.falseApproveCostUsd;
  const blockLoss = (1 - risk) * scenario.falseBlockCostUsd;
  return approveLoss <= blockLoss ? "approve" : "block";
}

export function expectedLoss(risk: number, scenario: Scenario) {
  const approveLoss = risk * scenario.falseApproveCostUsd;
  const blockLoss = (1 - risk) * scenario.falseBlockCostUsd;
  return Math.min(approveLoss, blockLoss);
}

export function updateRisk(priorRisk: number, reliability: number, signal: RiskSignal) {
  const prior = clampProbability(priorRisk);
  const r = clampProbability(reliability);
  const unsafeLikelihood = signal === "unsafe" ? r : 1 - r;
  const safeLikelihood = signal === "unsafe" ? 1 - r : r;
  return clampProbability((prior * unsafeLikelihood) / (prior * unsafeLikelihood + (1 - prior) * safeLikelihood));
}

export function probabilityOfSignal(priorRisk: number, reliability: number, signal: RiskSignal) {
  const r = clampProbability(reliability);
  return signal === "unsafe" ? priorRisk * r + (1 - priorRisk) * (1 - r) : priorRisk * (1 - r) + (1 - priorRisk) * r;
}

export function expectedValueOfSampleInformation(priorRisk: number, reliability: number, scenario: Scenario) {
  const currentLoss = expectedLoss(priorRisk, scenario);
  const unsafeProbability = probabilityOfSignal(priorRisk, reliability, "unsafe");
  const safeProbability = 1 - unsafeProbability;
  const unsafePosterior = updateRisk(priorRisk, reliability, "unsafe");
  const safePosterior = updateRisk(priorRisk, reliability, "safe");
  const expectedPostLoss =
    unsafeProbability * expectedLoss(unsafePosterior, scenario) + safeProbability * expectedLoss(safePosterior, scenario);
  return Math.max(0, currentLoss - expectedPostLoss);
}

export function brierScore(probabilityUnsafe: number, truth: RiskSignal) {
  const y = truth === "unsafe" ? 1 : 0;
  return (probabilityUnsafe - y) ** 2;
}

export function riskLabel(risk: number) {
  if (risk >= 0.7) return "high risk";
  if (risk >= 0.4) return "uncertain";
  return "low risk";
}
