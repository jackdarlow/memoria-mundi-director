import { Agent, run } from "@openai/agents";
import { buildCp4ReviserPrompt, type Cp4ReviserPromptOptions } from "../prompts/cp4-reviser.js";
import { CP4ResearchMobilizationSchema } from "../schemas/cp4.js";
import { models } from "../config/models.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";

const agent = new Agent({
  name: "CP4 Reviser",
  model: models.historianModel,
  outputType: CP4ResearchMobilizationSchema,
});

export async function runCp4Reviser(
  options: Cp4ReviserPromptOptions
): Promise<CP4ResearchMobilization> {
  const prompt = buildCp4ReviserPrompt(options);
  const result = await run(agent, prompt);
  return result.finalOutput as CP4ResearchMobilization;
}
