import { Agent, run } from "@openai/agents";
import { CP3StructuralFreezeSchema, type CP3StructuralFreeze } from "../schemas/cp3.js";
import {
  buildCp3ReviserPrompt,
  buildCp3ReviserInput,
} from "../prompts/cp3-reviser.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { AuditCriterion } from "../schemas/audit.js";
import { models } from "../config/models.js";

function makeCp3ReviserAgent(): Agent<undefined, typeof CP3StructuralFreezeSchema> {
  return new Agent({
    name: "CP3TargetedReviser",
    instructions: buildCp3ReviserPrompt(),
    model: models.historianModel,
    outputType: CP3StructuralFreezeSchema,
  });
}

export async function runCp3Reviser(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  currentCp3: CP3StructuralFreeze;
  failedCriteria: AuditCriterion[];
  revisionInstructions: string[];
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): Promise<CP3StructuralFreeze> {
  const agent = makeCp3ReviserAgent();
  const input = buildCp3ReviserInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP3 Targeted Reviser returned no output.");
  }
  return result.finalOutput as CP3StructuralFreeze;
}
