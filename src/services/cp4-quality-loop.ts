import { checkCompleteness } from "./completeness-checker.js";
import { runAudit } from "./audit-engine.js";
import {
  loadVolumeState,
  updateVolumeState,
  saveCp4Snapshot,
  saveCp4CompletenessSnapshot,
  saveCp4Approved,
  saveCp4RevisionSnapshot,
  saveCp4AuditSnapshot,
} from "./volume-state-store.js";
import { CP4ResearchMobilizationSchema } from "../schemas/cp4.js";
import { CheckpointAuditSchema } from "../schemas/audit.js";
import { qualityRubric } from "../config/quality-rubric.js";
import { DEFAULT_RETRY_POLICY } from "../config/retry-policy.js";
import type { AgentRunner } from "../agents/agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { CompletenessResult } from "./completeness-checker.js";

export type Cp4QualityLoopOptions = {
  volumeId: string;
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  approvedCp3: CP3StructuralFreeze;
  adjacentVolumeContext?: string;
  runner: AgentRunner;
  maxRevisions?: number;
};

export type Cp4QualityLoopResult = {
  success: boolean;
  approvedCp4: CP4ResearchMobilization | null;
  finalAudit: CheckpointAudit | null;
  finalCompleteness: CompletenessResult;
  revisionCount: number;
  escalationReason?: string;
};

// CP4 uses both its own criteria and the mobilization cross-checkpoint criteria.
const CP4_RUBRIC_CRITERIA = [
  ...qualityRubric.criteria.cp4,
  ...qualityRubric.criteria.cross_checkpoint.filter((c) => c.section === "mobilization"),
];

const PROFILE = "SKELETON" as const;

export async function runCp4QualityLoop(
  options: Cp4QualityLoopOptions
): Promise<Cp4QualityLoopResult> {
  const {
    volumeId,
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    approvedCp3,
    adjacentVolumeContext,
    runner,
    maxRevisions = DEFAULT_RETRY_POLICY.cp4,
  } = options;

  // Guard: CP4 must not run unless CP3 is approved
  const state = loadVolumeState(volumeId);
  const cp3ApprovedStatuses = new Set([
    "cp3_approved",
    "cp4_in_progress",
    "cp4_approved",
  ]);
  if (!cp3ApprovedStatuses.has(state.status)) {
    throw new Error(
      `CP4 cannot run: volume "${volumeId}" has status "${state.status}". CP3 must be approved first.`
    );
  }

  let currentCp4: CP4ResearchMobilization | null = null;
  let revisionCount = 0;
  let lastAudit: CheckpointAudit | null = null;
  let lastCompleteness: CompletenessResult = {
    objectiveFailures: [],
    semanticAuditRequired: false,
    isComplete: false,
  };

  updateVolumeState(volumeId, { status: "cp4_in_progress" });

  // ── A. Initial CP4 generation ───────────────────────────────────────────────
  const cp4Raw = await runner.runCp4Mobilizer({
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    approvedCp3,
    adjacentVolumeContext,
    revisionNumber: 0,
  });

  const cp4ParseResult = CP4ResearchMobilizationSchema.safeParse(cp4Raw);
  if (!cp4ParseResult.success) {
    updateVolumeState(volumeId, { status: "failed" });
    const completeness = checkCompleteness({ cp1: approvedCp1, cp2: approvedCp2, cp3: approvedCp3, cp4: null });
    return {
      success: false,
      approvedCp4: null,
      finalAudit: null,
      finalCompleteness: completeness,
      revisionCount: 0,
      escalationReason: `CP4 Mobilizer returned invalid schema: ${cp4ParseResult.error.message}`,
    };
  }

  currentCp4 = cp4ParseResult.data;
  saveCp4Snapshot(volumeId, currentCp4);
  updateVolumeState(volumeId, { cp4: currentCp4 });

  // ── Main quality loop ───────────────────────────────────────────────────────
  for (;;) {
    // B. Completeness check
    const completeness = checkCompleteness({
      cp1: approvedCp1,
      cp2: approvedCp2,
      cp3: approvedCp3,
      cp4: currentCp4,
    });
    lastCompleteness = completeness;
    saveCp4CompletenessSnapshot(volumeId, completeness);

    if (!completeness.isComplete) {
      // Objective failures — enter revision loop without semantic audit
      if (revisionCount >= maxRevisions) {
        updateVolumeState(volumeId, {
          status: "human_review_required",
          cp4Audit: lastAudit,
          revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp4: revisionCount },
        });
        return {
          success: false,
          approvedCp4: null,
          finalAudit: lastAudit,
          finalCompleteness: completeness,
          revisionCount,
          escalationReason: `Maximum CP4 revisions (${maxRevisions}) reached with objective completeness failures: ${completeness.objectiveFailures.map((f) => f.code).join(", ")}. Human review required.`,
        };
      }

      revisionCount++;
      saveCp4RevisionSnapshot(volumeId, revisionCount, currentCp4);
      updateVolumeState(volumeId, {
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp4: revisionCount },
      });

      const revisedRaw = await runner.runCp4Reviser({
        rawCp0Text,
        cp0Assessment,
        approvedCp1,
        approvedCp2,
        approvedCp3,
        currentCp4,
        failedCriteria: [],
        revisionInstructions: completeness.objectiveFailures.map((f) => f.message),
        adjacentVolumeContext,
        revisionNumber: revisionCount,
      });

      const revisedResult = CP4ResearchMobilizationSchema.safeParse(revisedRaw);
      if (!revisedResult.success) {
        updateVolumeState(volumeId, { status: "failed" });
        return {
          success: false,
          approvedCp4: null,
          finalAudit: lastAudit,
          finalCompleteness: completeness,
          revisionCount,
          escalationReason: `Reviser returned invalid CP4 schema on revision ${revisionCount}.`,
        };
      }
      currentCp4 = revisedResult.data;
      saveCp4Snapshot(volumeId, currentCp4);
      updateVolumeState(volumeId, { cp4: currentCp4 });
      continue;
    }

    // C. Semantic audit
    const auditRaw = await runner.runCp4Auditor({
      rawCp0Text,
      cp0Assessment,
      approvedCp1,
      approvedCp2,
      approvedCp3,
      cp4: currentCp4,
      rubricCriteria: CP4_RUBRIC_CRITERIA,
      profile: PROFILE,
      adjacentVolumeContext,
      revisionNumber: revisionCount,
    });

    const auditResult = CheckpointAuditSchema.safeParse(auditRaw);
    if (!auditResult.success) {
      updateVolumeState(volumeId, { status: "failed" });
      return {
        success: false,
        approvedCp4: null,
        finalAudit: null,
        finalCompleteness: completeness,
        revisionCount,
        escalationReason: `CP4 Auditor returned invalid audit schema: ${auditResult.error.message}`,
      };
    }
    lastAudit = auditResult.data;
    saveCp4AuditSnapshot(volumeId, revisionCount, lastAudit);
    updateVolumeState(volumeId, { cp4Audit: lastAudit });

    // D. Engine evaluation
    const engineResult = runAudit({
      criteria: lastAudit.criteria,
      profile: PROFILE,
      checkpoint: "cp4",
      revisionCount,
    });

    if (engineResult.outcome === "PASS") {
      // PASS
      saveCp4Approved(volumeId, currentCp4);
      updateVolumeState(volumeId, {
        status: "cp4_approved",
        cp4: currentCp4,
        cp4Audit: lastAudit,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp4: revisionCount },
      });
      return {
        success: true,
        approvedCp4: currentCp4,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
      };
    }

    // E. Check max revisions
    if (engineResult.outcome === "HUMAN_REVIEW_REQUIRED" || revisionCount >= maxRevisions) {
      updateVolumeState(volumeId, {
        status: "human_review_required",
        cp4Audit: lastAudit,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp4: revisionCount },
      });
      return {
        success: false,
        approvedCp4: null,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
        escalationReason: `Maximum CP4 revisions (${maxRevisions}) reached with score ${engineResult.overallPercentage.toFixed(1)}% and ${engineResult.criticalFailures.length} critical failure(s). Human review required.`,
      };
    }

    // F. REVISE
    revisionCount++;
    saveCp4RevisionSnapshot(volumeId, revisionCount, currentCp4);
    updateVolumeState(volumeId, {
      revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp4: revisionCount },
    });

    const failedCriteria = lastAudit.criteria.filter((c) => !c.passed);
    const revisedRaw = await runner.runCp4Reviser({
      rawCp0Text,
      cp0Assessment,
      approvedCp1,
      approvedCp2,
      approvedCp3,
      currentCp4,
      failedCriteria,
      revisionInstructions: lastAudit.revisionInstructions,
      adjacentVolumeContext,
      revisionNumber: revisionCount,
    });

    const revisedResult = CP4ResearchMobilizationSchema.safeParse(revisedRaw);
    if (!revisedResult.success) {
      updateVolumeState(volumeId, { status: "failed" });
      return {
        success: false,
        approvedCp4: null,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
        escalationReason: `Reviser returned invalid CP4 schema on revision ${revisionCount}.`,
      };
    }
    currentCp4 = revisedResult.data;
    saveCp4Snapshot(volumeId, currentCp4);
    updateVolumeState(volumeId, { cp4: currentCp4 });
  }
}
