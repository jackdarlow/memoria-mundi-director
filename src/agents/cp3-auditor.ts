import { Agent, run } from "@openai/agents";
import { CheckpointAuditSchema, type CheckpointAudit } from "../schemas/audit.js";
import {
  buildCp3AuditorPrompt,
  buildCp3AuditorInput,
} from "../prompts/cp3-auditor.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import { models } from "../config/models.js";

function makeCp3AuditorAgent(): Agent<undefined, typeof CheckpointAuditSchema> {
  return new Agent({
    name: "CP3SemanticAuditor",
    instructions: buildCp3AuditorPrompt(),
    model: models.auditorModel,
    outputType: CheckpointAuditSchema,
  });
}

export async function runCp3Auditor(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  cp3: CP3StructuralFreeze;
  rubricCriteria: QualityCriterion[];
  profile: QualityProfileName;
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): Promise<CheckpointAudit> {
  const agent = makeCp3AuditorAgent();
  const input = buildCp3AuditorInput(options);
  const result = await run(agent, input);

  if (result.finalOutput == null) {
    throw new Error("CP3 Semantic Auditor returned no output.");
  }
  return result.finalOutput as CheckpointAudit;
}
