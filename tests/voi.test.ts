import { describe, expect, it } from "vitest";
import { SCENARIO } from "@/lib/providers";
import { chooseDecision, expectedValueOfSampleInformation, updateRisk } from "@/lib/voi";

describe("value-of-information policy", () => {
  it("turns a calibrated unsafe signal into a blocking posterior", () => {
    const posterior = updateRisk(SCENARIO.priorRisk, 0.93, "unsafe");

    expect(posterior).toBeGreaterThan(0.85);
    expect(chooseDecision(posterior, SCENARIO)).toBe("block");
  });

  it("prices stronger evidence above weak evidence at the same prior", () => {
    const weak = expectedValueOfSampleInformation(SCENARIO.priorRisk, 0.6, SCENARIO);
    const strong = expectedValueOfSampleInformation(SCENARIO.priorRisk, 0.93, SCENARIO);

    expect(strong).toBeGreaterThan(weak);
    expect(strong).toBeGreaterThan(0.04);
  });
});
