import { Agent, run } from "@openai/agents";
import { buildCp4AuditorPrompt, type Cp4AuditorPromptOptions } from "../prompts/cp4-auditor.js";
import { CheckpointAuditSchema } from "../schemas/audit.js";
import { models } from "../config/models.js";
import { loadQualityRubric } from "../config/quality-rubric.js";
import type { CheckpointAudit } from "../schemas/audit.js";

const qualityRubric = loadQualityRubric();

const agent = new Agent({
  name: "CP4 Auditor",
  model: models.auditorModel,
  outputType: CheckpointAuditSchema,
});

export async function runCp4Auditor(
  options: Omit<Cp4AuditorPromptOptions, "profileSpec">
): Promise<CheckpointAudit> {
  const profileSpec = qualityRubric.profiles[options.profile];
  const prompt = buildCp4AuditorPrompt({ ...options, profileSpec });
  const result = await run(agent, prompt);
  return result.finalOutput as CheckpointAudit;
}
