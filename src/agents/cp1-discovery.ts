import { Agent, run } from "@openai/agents";
import { CP1DiscoverySchema, type CP1Discovery } from "../schemas/cp1.js";
import { buildCp1DiscoveryPrompt, buildCp1DiscoveryInput } from "../prompts/cp1-discovery.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import { models } from "../config/models.js";

function makeCp1Agent(): Agent<undefined, typeof CP1DiscoverySchema> {
  return new Agent({
    name: "CP1DiscoveryHistorian",
    instructions: buildCp1DiscoveryPrompt(),
    model: models.historianModel,
    outputType: CP1DiscoverySchema,
  });
}

export async function runCp1Discovery(options: {
  cp0Assessment: CP0Assessment;
  rawCp0Text: string;
  adjacentVolumeContext?: string;
}): Promise<CP1Discovery> {
  const agent = makeCp1Agent();
  const input = buildCp1DiscoveryInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP1 Discovery Historian returned no output.");
  }
  return result.finalOutput as CP1Discovery;
}
