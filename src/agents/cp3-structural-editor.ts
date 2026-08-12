import { Agent, run } from "@openai/agents";
import { CP3StructuralFreezeSchema, type CP3StructuralFreeze } from "../schemas/cp3.js";
import {
  buildCp3StructuralEditorPrompt,
  buildCp3StructuralEditorInput,
} from "../prompts/cp3-structural-editor.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";
import { models } from "../config/models.js";

function makeCp3StructuralEditorAgent(): Agent<undefined, typeof CP3StructuralFreezeSchema> {
  return new Agent({
    name: "CP3StructuralEditor",
    instructions: buildCp3StructuralEditorPrompt(),
    model: models.historianModel,
    outputType: CP3StructuralFreezeSchema,
  });
}

export async function runCp3StructuralEditor(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  cp2Audit: CheckpointAudit | null;
  adjacentVolumeContext?: string;
  structuralEscalation: StructuralEscalation | null;
  revisionNumber: number;
}): Promise<CP3StructuralFreeze> {
  const agent = makeCp3StructuralEditorAgent();
  const input = buildCp3StructuralEditorInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP3 Structural Editor returned no output.");
  }
  return result.finalOutput as CP3StructuralFreeze;
}
