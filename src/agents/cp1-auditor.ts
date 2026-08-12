import { Agent, run } from "@openai/agents";
import { CheckpointAuditSchema, type CheckpointAudit } from "../schemas/audit.js";
import {
  buildCp1AuditorPrompt,
  buildCp1AuditorInput,
} from "../prompts/cp1-auditor.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import { models } from "../config/models.js";

function makeCp1AuditorAgent(): Agent<undefined, typeof CheckpointAuditSchema> {
  return new Agent({
    name: "CP1SemanticAuditor",
    instructions: buildCp1AuditorPrompt(),
    model: models.auditorModel,
    outputType: CheckpointAuditSchema,
  });
}

export async function runCp1Auditor(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  cp1: CP1Discovery;
  rubricCriteria: QualityCriterion[];
  profile: QualityProfileName;
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): Promise<CheckpointAudit> {
  const agent = makeCp1AuditorAgent();
  const input = buildCp1AuditorInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP1 Semantic Auditor returned no output.");
  }
  return result.finalOutput as CheckpointAudit;
}
