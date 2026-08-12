import { Agent, run } from "@openai/agents";
import { CP0AssessmentSchema, type CP0Assessment } from "../schemas/cp0.js";
import { buildCp0ReaderPrompt, buildCp0ReaderInput } from "../prompts/cp0-reader.js";
import { models } from "../config/models.js";

function makeCp0Agent(): Agent<undefined, typeof CP0AssessmentSchema> {
  return new Agent({
    name: "CP0Reader",
    instructions: buildCp0ReaderPrompt(),
    model: models.directorModel,
    outputType: CP0AssessmentSchema,
  });
}

export async function runCp0Reader(options: {
  rawCp0Text: string;
  sourceFile: string;
  expectedVolumeNumber?: number;
}): Promise<CP0Assessment> {
  const agent = makeCp0Agent();
  const input = buildCp0ReaderInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP0 Reader returned no output.");
  }
  return result.finalOutput as CP0Assessment;
}
