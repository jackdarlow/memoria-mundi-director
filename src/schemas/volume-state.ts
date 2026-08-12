import { z } from "zod";
import { AuditCriterionSchema, CheckpointAuditSchema, FinalAuditSchema } from "./audit.js";
import { CP0AssessmentSchema } from "./cp0.js";
import { CP1DiscoverySchema } from "./cp1.js";
import { CP2StressTestSchema } from "./cp2.js";
import { CP3StructuralFreezeSchema } from "./cp3.js";
import { CP4ResearchMobilizationSchema } from "./cp4.js";

const requiredString = z.string().min(1);
const isoDateTime = z.iso.datetime({ offset: true });

export const VolumeStatusSchema = z.enum([
  "cp0_ingested",
  "cp1_in_progress",
  "cp1_audit",
  "cp1_approved",
  "cp2_in_progress",
  "cp2_audit",
  "cp2_approved",
  "cp3_in_progress",
  "cp3_approved",
  "cp4_in_progress",
  "cp4_approved",
  "final_audit",
  "approved",
  "human_review_required",
  "failed",
]);
export type VolumeStatus = z.infer<typeof VolumeStatusSchema>;

export const RevisionCountsSchema = z.object({
  cp1: z.number().int().nonnegative().describe("Number of CP1 revisions."),
  cp2: z.number().int().nonnegative().describe("Number of CP2 revisions."),
  cp3: z.number().int().nonnegative().describe("Number of CP3 revisions."),
  cp4: z.number().int().nonnegative().describe("Number of CP4 revisions."),
});
export type RevisionCounts = z.infer<typeof RevisionCountsSchema>;

export const OutputFileSchema = z.object({
  path: requiredString.describe("Workspace-relative output path."),
  type: requiredString.describe("Output file type."),
  checkpoint: requiredString.describe("Checkpoint that produced the output."),
  createdAt: isoDateTime.describe("Time the output file was created."),
});
export type OutputFile = z.infer<typeof OutputFileSchema>;

/**
 * Records a structural escalation when CP2 returns a split or combine verdict
 * that materially affects adjacent volumes. Does not block progression to cp2_approved
 * unless contradictoryBoundaries is true.
 */
export const StructuralEscalationSchema = z.object({
  required: z.boolean().describe("Whether structural escalation is required."),
  verdict: z.enum(["split", "combine"]).describe("The structural verdict that triggered escalation."),
  proposedChange: requiredString.describe("Proposed structural change."),
  affectedVolumes: z.array(requiredString).describe("Adjacent volumes affected by the proposal."),
  reason: requiredString.describe("Historical reason for the proposed change."),
  proposedBoundaries: z.array(requiredString).describe("Proposed new boundary definitions."),
  contradictoryBoundaries: z.boolean().describe("True if proposed boundaries are contradictory or impossible."),
});
export type StructuralEscalation = z.infer<typeof StructuralEscalationSchema>;

export const VolumeStateSchema = z
  .object({
    schemaVersion: requiredString.describe("Version of the canonical volume-state schema."),
    volumeId: requiredString.describe("Stable identifier for the volume."),
    status: VolumeStatusSchema.describe("Current processing status."),
    createdAt: isoDateTime.describe("Processing creation timestamp."),
    updatedAt: isoDateTime.describe("Latest processing update timestamp."),
    cp0: CP0AssessmentSchema.describe("Ingested CP0 assessment."),
    cp1: CP1DiscoverySchema.nullable().describe("CP1 discovery, or null before discovery exists."),
    cp1Audit: CheckpointAuditSchema.nullable().describe("CP1 audit, or null before it exists."),
    cp2: CP2StressTestSchema.nullable().describe("CP2 stress test, or null before it exists."),
    cp2Audit: CheckpointAuditSchema.nullable().describe("CP2 audit, or null before it exists."),
    cp3: CP3StructuralFreezeSchema.nullable().describe("CP3 structural freeze, or null before it exists."),
    cp3Audit: CheckpointAuditSchema.nullable().describe("CP3 audit, or null before it exists."),
    cp4: CP4ResearchMobilizationSchema.nullable().describe("CP4 research mobilization, or null before it exists."),
    cp4Audit: CheckpointAuditSchema.nullable().describe("CP4 audit, or null before it exists."),
    finalAudit: FinalAuditSchema.nullable().describe("Final audit, or null before it exists."),
    revisionCounts: RevisionCountsSchema.describe("Revision count by checkpoint."),
    outputFiles: z.array(OutputFileSchema).describe("Files generated during processing."),
    notionSyncStatus: requiredString.nullable().describe("Notion synchronization status, when integration exists."),
    zoteroSyncStatus: requiredString.nullable().describe("Zotero synchronization status, when integration exists."),
    structuralEscalation: StructuralEscalationSchema.nullable().describe(
      "Structural escalation record when CP2 verdict is split or combine. Null unless escalation occurred."
    ),
  })
  .superRefine((state, context) => {
    if (state.status === "approved" && (!state.finalAudit || !state.finalAudit.passed)) {
      context.addIssue({
        code: "custom",
        path: ["finalAudit"],
        message: "Approved volumes require a passing finalAudit.",
      });
    }
  });
export type VolumeState = z.infer<typeof VolumeStateSchema>;

export { AuditCriterionSchema };
