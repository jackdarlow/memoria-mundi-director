import { Agent, run } from "@openai/agents";
import { CP2StressTestSchema, type CP2StressTest } from "../schemas/cp2.js";
import {
  buildCp2ReviserPrompt,
  buildCp2ReviserInput,
} from "../prompts/cp2-reviser.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { AuditCriterion } from "../schemas/audit.js";
import { models } from "../config/models.js";

function makeCp2ReviserAgent(): Agent<undefined, typeof CP2StressTestSchema> {
  return new Agent({
    name: "CP2TargetedReviser",
    instructions: buildCp2ReviserPrompt(),
    model: models.historianModel,
    outputType: CP2StressTestSchema,
  });
}

export async function runCp2Reviser(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  currentCp2: CP2StressTest;
  failedCriteria: AuditCriterion[];
  revisionInstructions: string[];
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): Promise<CP2StressTest> {
  const agent = makeCp2ReviserAgent();
  const input = buildCp2ReviserInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP2 Targeted Reviser returned no output.");
  }
  return result.finalOutput as CP2StressTest;
}
