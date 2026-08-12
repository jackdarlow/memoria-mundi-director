import { Agent, run } from "@openai/agents";
import { buildCp4MobilizerPrompt, type Cp4MobilizerPromptOptions } from "../prompts/cp4-mobilizer.js";
import { CP4ResearchMobilizationSchema } from "../schemas/cp4.js";
import { models } from "../config/models.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";

const agent = new Agent({
  name: "CP4 Research Mobilizer",
  model: models.historianModel,
  outputType: CP4ResearchMobilizationSchema,
});

export async function runCp4Mobilizer(
  options: Cp4MobilizerPromptOptions
): Promise<CP4ResearchMobilization> {
  const prompt = buildCp4MobilizerPrompt(options);
  const result = await run(agent, prompt);
  return result.finalOutput as CP4ResearchMobilization;
}
