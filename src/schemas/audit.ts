import { z } from "zod";
import { StressTestSeveritySchema } from "./cp2.js";

const requiredString = z.string().min(1);
const stringArray = z.array(requiredString);
export const CheckpointSchema = z.enum(["cp0", "cp1", "cp2", "cp3", "cp4"]);
export type Checkpoint = z.infer<typeof CheckpointSchema>;

export const AuditCriterionSchema = z.object({
  id: requiredString.describe("Stable identifier for the audit criterion."),
  checkpoint: CheckpointSchema.describe("Checkpoint evaluated by this criterion."),
  section: requiredString.describe("Section evaluated by this criterion."),
  description: requiredString.describe("What this criterion evaluates."),
  score: z.number().int().min(0).max(5).describe("Criterion score from 0 through 5."),
  weight: z.number().nonnegative().describe("Weight of this criterion in the audit."),
  critical: z.boolean().describe("Whether failure is critical."),
  passed: z.boolean().describe("Whether this criterion passed."),
  problems: stringArray.describe("Problems identified by this criterion."),
  requiredRevision: requiredString.describe("Revision required when this criterion fails."),
});
export type AuditCriterion = z.infer<typeof AuditCriterionSchema>;

export const CheckpointAuditSchema = z.object({
  checkpoint: CheckpointSchema.describe("Checkpoint being audited."),
  passed: z.boolean().describe("Whether the checkpoint passed."),
  score: z.number().int().min(0).max(5).describe("Checkpoint score from 0 through 5."),
  criticalFailures: stringArray.describe("Critical failures found."),
  criteria: z.array(AuditCriterionSchema).describe("Criteria used for the checkpoint audit."),
  revisionInstructions: stringArray.describe("Instructions for revision."),
});
export type CheckpointAudit = z.infer<typeof CheckpointAuditSchema>;

export const FinalAuditSchema = z.object({
  passed: z.boolean().describe("Whether the complete volume passed final audit."),
  overallScore: z.number().int().min(0).max(5).describe("Overall score from 0 through 5."),
  cp0Audit: CheckpointAuditSchema.describe("CP0 audit."),
  cp1Audit: CheckpointAuditSchema.describe("CP1 audit."),
  cp2Audit: CheckpointAuditSchema.describe("CP2 audit."),
  cp3Audit: CheckpointAuditSchema.describe("CP3 audit."),
  cp4Audit: CheckpointAuditSchema.describe("CP4 audit."),
  crossCheckpointProblems: stringArray.describe("Problems spanning multiple checkpoints."),
  finalRevisionInstructions: stringArray.describe("Final revision instructions."),
});
export type FinalAudit = z.infer<typeof FinalAuditSchema>;

export { StressTestSeveritySchema };