import { Agent, run } from "@openai/agents";
import { CP1DiscoverySchema, type CP1Discovery } from "../schemas/cp1.js";
import {
  buildCp1ReviserPrompt,
  buildCp1ReviserInput,
} from "../prompts/cp1-reviser.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { AuditCriterion } from "../schemas/audit.js";
import { models } from "../config/models.js";

function makeCp1ReviserAgent(): Agent<undefined, typeof CP1DiscoverySchema> {
  return new Agent({
    name: "CP1TargetedReviser",
    instructions: buildCp1ReviserPrompt(),
    model: models.historianModel,
    outputType: CP1DiscoverySchema,
  });
}

export async function runCp1Reviser(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  currentCp1: CP1Discovery;
  failedCriteria: AuditCriterion[];
  revisionInstructions: string[];
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): Promise<CP1Discovery> {
  const agent = makeCp1ReviserAgent();
  const input = buildCp1ReviserInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP1 Targeted Reviser returned no output.");
  }
  return result.finalOutput as CP1Discovery;
}
