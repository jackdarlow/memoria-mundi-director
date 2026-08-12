import { Agent, run } from "@openai/agents";
import { CheckpointAuditSchema, type CheckpointAudit } from "../schemas/audit.js";
import {
  buildCp2AuditorPrompt,
  buildCp2AuditorInput,
} from "../prompts/cp2-auditor.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import { models } from "../config/models.js";

function makeCp2AuditorAgent(): Agent<undefined, typeof CheckpointAuditSchema> {
  return new Agent({
    name: "CP2SemanticAuditor",
    instructions: buildCp2AuditorPrompt(),
    model: models.auditorModel,
    outputType: CheckpointAuditSchema,
  });
}

export async function runCp2Auditor(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  cp2: CP2StressTest;
  rubricCriteria: QualityCriterion[];
  profile: QualityProfileName;
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): Promise<CheckpointAudit> {
  const agent = makeCp2AuditorAgent();
  const input = buildCp2AuditorInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP2 Semantic Auditor returned no output.");
  }
  return result.finalOutput as CheckpointAudit;
}
