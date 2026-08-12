import { Agent, run } from "@openai/agents";
import { CP2StressTestSchema, type CP2StressTest } from "../schemas/cp2.js";
import {
  buildCp2StressTestPrompt,
  buildCp2StressTestInput,
} from "../prompts/cp2-stress-test.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import { models } from "../config/models.js";

function makeCp2StressTesterAgent(): Agent<undefined, typeof CP2StressTestSchema> {
  return new Agent({
    name: "CP2AdversarialHistorian",
    instructions: buildCp2StressTestPrompt(),
    model: models.historianModel,
    outputType: CP2StressTestSchema,
  });
}

export async function runCp2StressTester(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  adjacentVolumeContext?: string;
  masterVolumeRegisterContext?: string;
  revisionNumber: number;
}): Promise<CP2StressTest> {
  const agent = makeCp2StressTesterAgent();
  const input = buildCp2StressTestInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP2 Adversarial Historian returned no output.");
  }
  return result.finalOutput as CP2StressTest;
}
