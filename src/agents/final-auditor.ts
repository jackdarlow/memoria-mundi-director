import { Agent, run } from "@openai/agents";
import { buildFinalAuditorPrompt, type FinalAuditorPromptOptions } from "../prompts/final-auditor.js";
import { FinalAuditSchema } from "../schemas/audit.js";
import { models } from "../config/models.js";
import { loadQualityRubric } from "../config/quality-rubric.js";
import type { FinalAudit } from "../schemas/audit.js";

const qualityRubric = loadQualityRubric();

const agent = new Agent({
  name: "Final Auditor",
  model: models.auditorModel,
  outputType: FinalAuditSchema,
});

export async function runFinalAuditor(
  options: Omit<FinalAuditorPromptOptions, "profileSpec">
): Promise<FinalAudit> {
  const profileSpec = qualityRubric.profiles[options.profile];
  const prompt = buildFinalAuditorPrompt({ ...options, profileSpec });
  const result = await run(agent, prompt);
  return result.finalOutput as FinalAudit;
}
