import { checkCompleteness } from "./completeness-checker.js";
import { runAudit } from "./audit-engine.js";
import { normalizeChapterNumbering, validateChapterNumbering } from "./chapter-numbering.js";
import {
  loadVolumeState,
  updateVolumeState,
  saveCp3Snapshot,
  saveCp3CompletenessSnapshot,
  saveCp3Approved,
  saveCp3RevisionSnapshot,
  saveCp3AuditSnapshot,
} from "./volume-state-store.js";
import { CP3StructuralFreezeSchema } from "../schemas/cp3.js";
import { CheckpointAuditSchema } from "../schemas/audit.js";
import { qualityRubric } from "../config/quality-rubric.js";
import { DEFAULT_RETRY_POLICY } from "../config/retry-policy.js";
import type { AgentRunner } from "../agents/agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { CompletenessResult } from "./completeness-checker.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";

export type Cp3QualityLoopOptions = {
  volumeId: string;
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  cp2Audit: CheckpointAudit | null;
  structuralEscalation: StructuralEscalation | null;
  adjacentVolumeContext?: string;
  runner: AgentRunner;
  maxRevisions?: number;
};

export type Cp3QualityLoopResult = {
  success: boolean;
  approvedCp3: CP3StructuralFreeze | null;
  finalAudit: CheckpointAudit | null;
  finalCompleteness: CompletenessResult;
  revisionCount: number;
  escalationReason?: string;
};

const RUBRIC_CRITERIA = qualityRubric.criteria.cp3;
const PROFILE = "SKELETON" as const;

/**
 * Normalize and validate chapter numbering, returning any errors as
 * completeness-style failures so they feed into the revision loop.
 */
function applyChapterNormalization(cp3: CP3StructuralFreeze): {
  normalized: CP3StructuralFreeze;
  errors: Array<{ code: string; message: string }>;
} {
  const { parts, chapters } = normalizeChapterNumbering(cp3.parts);
  const normalized: CP3StructuralFreeze = { ...cp3, parts, chapters };
  const errors = validateChapterNumbering(chapters);
  return { normalized, errors };
}

export async function runCp3QualityLoop(
  options: Cp3QualityLoopOptions
): Promise<Cp3QualityLoopResult> {
  const {
    volumeId,
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    cp2Audit,
    structuralEscalation,
    adjacentVolumeContext,
    runner,
    maxRevisions = DEFAULT_RETRY_POLICY.cp3,
  } = options;

  // Guard: CP3 must not run unless CP2 is approved
  const state = loadVolumeState(volumeId);
  const cp2ApprovedStatuses = new Set([
    "cp2_approved",
    "cp3_in_progress",
    "cp3_approved",
  ]);
  if (!cp2ApprovedStatuses.has(state.status)) {
    throw new Error(
      `CP3 cannot run: volume "${volumeId}" has status "${state.status}". CP2 must be approved first.`
    );
  }

  let currentCp3: CP3StructuralFreeze | null = null;
  let revisionCount = 0;
  let lastAudit: CheckpointAudit | null = null;
  let lastCompleteness: CompletenessResult = { objectiveFailures: [], semanticAuditRequired: false, isComplete: false };

  updateVolumeState(volumeId, { status: "cp3_in_progress" });

  // ── Initial CP3 generation ──────────────────────────────────────────────────
  const cp3Raw = await runner.runCp3StructuralEditor({
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    cp2Audit,
    adjacentVolumeContext,
    structuralEscalation,
    revisionNumber: 0,
  });

  const cp3ParseResult = CP3StructuralFreezeSchema.safeParse(cp3Raw);
  if (!cp3ParseResult.success) {
    updateVolumeState(volumeId, { status: "failed" });
    return {
      success: false,
      approvedCp3: null,
      finalAudit: null,
      finalCompleteness: { objectiveFailures: [{ code: "invalid_cp3_schema", message: cp3ParseResult.error.message }], semanticAuditRequired: false, isComplete: false },
      revisionCount: 0,
      escalationReason: `CP3 Structural Editor returned invalid schema: ${cp3ParseResult.error.message}`,
    };
  }

  // Normalize chapter numbering immediately after generation
  const { normalized: initialNormalized } = applyChapterNormalization(cp3ParseResult.data);
  currentCp3 = initialNormalized;
  saveCp3Snapshot(volumeId, currentCp3);

  // ── Main loop ────────────────────────────────────────────────────────────────
  while (true) {
    // A. Structural escalation guard: if CP2 escalation required, CP3 must resolve it
    const structuralFailures: Array<{ code: string; message: string }> = [];
    if (structuralEscalation?.required && !currentCp3.structuralEscalationResolution) {
      structuralFailures.push({
        code: "missing_structural_escalation_resolution",
        message:
          "CP2 returned a split/combine verdict but CP3 has no structuralEscalationResolution. Every structural escalation must be explicitly resolved.",
      });
    }

    // B. Chapter numbering validation
    const numberingErrors = validateChapterNumbering(currentCp3.chapters);
    const numberingFailures = numberingErrors.map((e) => ({ code: e.code, message: e.message }));

    // C. Deterministic completeness
    lastCompleteness = checkCompleteness({ cp1: approvedCp1, cp2: approvedCp2, cp3: currentCp3 });
    saveCp3CompletenessSnapshot(volumeId, lastCompleteness);

    const allObjectiveFailures = [
      ...structuralFailures,
      ...numberingFailures,
      ...lastCompleteness.objectiveFailures,
    ];

    if (allObjectiveFailures.length > 0) {
      if (revisionCount >= maxRevisions) {
        updateVolumeState(volumeId, {
          status: "human_review_required",
          cp3: currentCp3,
          revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp3: revisionCount },
        });
        return {
          success: false,
          approvedCp3: null,
          finalAudit: lastAudit,
          finalCompleteness: lastCompleteness,
          revisionCount,
          escalationReason: `Maximum CP3 revisions (${maxRevisions}) reached with remaining objective failures.`,
        };
      }

      revisionCount++;
      saveCp3RevisionSnapshot(volumeId, revisionCount, currentCp3);
      updateVolumeState(volumeId, {
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp3: revisionCount },
      });

      const revisedRaw = await runner.runCp3Reviser({
        rawCp0Text,
        cp0Assessment,
        approvedCp1,
        approvedCp2,
        currentCp3,
        failedCriteria: [],
        revisionInstructions: allObjectiveFailures.map((f) => f.message),
        adjacentVolumeContext,
        revisionNumber: revisionCount,
      });

      const revisedResult = CP3StructuralFreezeSchema.safeParse(revisedRaw);
      if (!revisedResult.success) {
        updateVolumeState(volumeId, { status: "failed" });
        return {
          success: false,
          approvedCp3: null,
          finalAudit: lastAudit,
          finalCompleteness: lastCompleteness,
          revisionCount,
          escalationReason: `Reviser returned invalid CP3 schema on revision ${revisionCount}.`,
        };
      }
      const { normalized } = applyChapterNormalization(revisedResult.data);
      currentCp3 = normalized;
      saveCp3Snapshot(volumeId, currentCp3);
      continue;
    }

    // D. Semantic audit
    updateVolumeState(volumeId, { cp3: currentCp3 });

    const auditRaw = await runner.runCp3Auditor({
      rawCp0Text,
      cp0Assessment,
      approvedCp1,
      approvedCp2,
      cp3: currentCp3,
      rubricCriteria: RUBRIC_CRITERIA,
      profile: PROFILE,
      adjacentVolumeContext,
      revisionNumber: revisionCount,
    });

    const auditResult = CheckpointAuditSchema.safeParse(auditRaw);
    if (!auditResult.success) {
      throw new Error(
        `CP3 Auditor returned invalid CheckpointAudit schema: ${auditResult.error.message}`
      );
    }
    lastAudit = auditResult.data;
    saveCp3AuditSnapshot(volumeId, revisionCount, lastAudit);

    // E. Deterministic audit engine
    const engineResult = runAudit({
      criteria: lastAudit.criteria,
      profile: PROFILE,
      checkpoint: "cp3",
      revisionCount,
    });

    // F. PASS
    if (engineResult.outcome === "PASS") {
      // Check structural escalation: accepted split/combine that creates impossible overlap → human review
      const resolution = currentCp3.structuralEscalationResolution;
      if (resolution?.decision === "accepted" && resolution?.createsImpossibleOverlap) {
        updateVolumeState(volumeId, {
          status: "human_review_required",
          cp3: currentCp3,
          cp3Audit: lastAudit,
          revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp3: revisionCount },
        });
        return {
          success: false,
          approvedCp3: null,
          finalAudit: lastAudit,
          finalCompleteness: lastCompleteness,
          revisionCount,
          escalationReason:
            "Accepted structural change (split/combine) creates impossible overlap or gaps with adjacent volumes. Human review required.",
        };
      }

      saveCp3Approved(volumeId, currentCp3);
      updateVolumeState(volumeId, {
        status: "cp3_approved",
        cp3: currentCp3,
        cp3Audit: lastAudit,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp3: revisionCount },
      });
      return {
        success: true,
        approvedCp3: currentCp3,
        finalAudit: lastAudit,
        finalCompleteness: lastCompleteness,
        revisionCount,
      };
    }

    // G. Max revisions or HUMAN_REVIEW_REQUIRED from engine
    if (engineResult.outcome === "HUMAN_REVIEW_REQUIRED" || revisionCount >= maxRevisions) {
      updateVolumeState(volumeId, {
        status: "human_review_required",
        cp3: currentCp3,
        cp3Audit: lastAudit,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp3: revisionCount },
      });
      return {
        success: false,
        approvedCp3: null,
        finalAudit: lastAudit,
        finalCompleteness: lastCompleteness,
        revisionCount,
        escalationReason: `Maximum CP3 revisions (${maxRevisions}) reached with score ${engineResult.overallPercentage.toFixed(1)}% and ${engineResult.criticalFailures.length} critical failure(s). Human review required.`,
      };
    }

    // H. REVISE
    revisionCount++;
    saveCp3RevisionSnapshot(volumeId, revisionCount, currentCp3);
    updateVolumeState(volumeId, {
      revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp3: revisionCount },
    });

    const failedCriteria = lastAudit.criteria.filter((c) => !c.passed);
    const revisedRaw = await runner.runCp3Reviser({
      rawCp0Text,
      cp0Assessment,
      approvedCp1,
      approvedCp2,
      currentCp3,
      failedCriteria,
      revisionInstructions: lastAudit.revisionInstructions,
      adjacentVolumeContext,
      revisionNumber: revisionCount,
    });

    const revisedResult = CP3StructuralFreezeSchema.safeParse(revisedRaw);
    if (!revisedResult.success) {
      updateVolumeState(volumeId, { status: "failed" });
      return {
        success: false,
        approvedCp3: null,
        finalAudit: lastAudit,
        finalCompleteness: lastCompleteness,
        revisionCount,
        escalationReason: `Reviser returned invalid CP3 schema on revision ${revisionCount}.`,
      };
    }
    const { normalized } = applyChapterNormalization(revisedResult.data);
    currentCp3 = normalized;
    saveCp3Snapshot(volumeId, currentCp3);
  }
}
