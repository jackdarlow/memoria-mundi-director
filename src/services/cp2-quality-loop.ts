import { checkCompleteness } from "./completeness-checker.js";
import { runAudit } from "./audit-engine.js";
import {
  loadVolumeState,
  updateVolumeState,
  saveCp2Snapshot,
  saveCp2CompletenessSnapshot,
  saveCp2Approved,
  saveCp2RevisionSnapshot,
  saveCp2AuditSnapshot,
} from "./volume-state-store.js";
import { CP2StressTestSchema } from "../schemas/cp2.js";
import { CheckpointAuditSchema } from "../schemas/audit.js";
import { qualityRubric } from "../config/quality-rubric.js";
import { DEFAULT_RETRY_POLICY } from "../config/retry-policy.js";
import type { AgentRunner } from "../agents/agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { CompletenessResult } from "./completeness-checker.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";

export type Cp2QualityLoopOptions = {
  volumeId: string;
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  adjacentVolumeContext?: string;
  masterVolumeRegisterContext?: string;
  runner: AgentRunner;
  maxRevisions?: number;
  /** Optional hook for detecting contradictory boundary proposals. Return true to escalate to human review. */
  checkContradictoryBoundaries?: (cp2: CP2StressTest) => boolean;
};

export type Cp2QualityLoopResult = {
  success: boolean;
  approvedCp2: CP2StressTest | null;
  finalAudit: CheckpointAudit | null;
  finalCompleteness: CompletenessResult;
  revisionCount: number;
  structuralEscalation: StructuralEscalation | null;
  escalationReason?: string;
};

const RUBRIC_CRITERIA = qualityRubric.criteria.cp2;
const PROFILE = "SKELETON" as const;

function buildStructuralEscalation(cp2: CP2StressTest, contradictory: boolean): StructuralEscalation {
  const verdict = cp2.verdict as "split" | "combine";
  const structuralCase = verdict === "split" ? cp2.splitCase : cp2.combineCase;
  return {
    required: true,
    verdict,
    proposedChange: cp2.verdictReason,
    affectedVolumes: structuralCase.consequences.slice(0, 5), // first few consequences as affected summary
    reason: cp2.verdictReason,
    proposedBoundaries: structuralCase.consequences,
    contradictoryBoundaries: contradictory,
  };
}

export async function runCp2QualityLoop(
  options: Cp2QualityLoopOptions
): Promise<Cp2QualityLoopResult> {
  const {
    volumeId,
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    adjacentVolumeContext,
    masterVolumeRegisterContext,
    runner,
    maxRevisions = DEFAULT_RETRY_POLICY.cp2,
    checkContradictoryBoundaries = () => false,
  } = options;

  // Guard: CP2 must not run unless CP1 is approved
  const state = loadVolumeState(volumeId);
  const cp1ApprovedStatuses = new Set(["cp1_approved", "cp2_in_progress", "cp2_audit", "cp2_approved"]);
  if (!cp1ApprovedStatuses.has(state.status)) {
    throw new Error(
      `CP2 cannot run: volume "${volumeId}" has status "${state.status}". CP1 must be approved first.`
    );
  }

  let currentCp2: CP2StressTest | null = null;
  let revisionCount = 0;
  let lastAudit: CheckpointAudit | null = null;

  // Generate initial CP2
  updateVolumeState(volumeId, { status: "cp2_in_progress" });

  const cp2Raw = await runner.runCp2StressTester({
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    adjacentVolumeContext,
    masterVolumeRegisterContext,
    revisionNumber: 0,
  });

  const cp2ParseResult = CP2StressTestSchema.safeParse(cp2Raw);
  if (!cp2ParseResult.success) {
    updateVolumeState(volumeId, { status: "failed" });
    const lastCompleteness = checkCompleteness({ cp1: approvedCp1, cp2: null });
    return {
      success: false,
      approvedCp2: null,
      finalAudit: null,
      finalCompleteness: lastCompleteness,
      revisionCount: 0,
      structuralEscalation: null,
      escalationReason: `CP2 stress tester returned invalid schema: ${cp2ParseResult.error.message}`,
    };
  }
  currentCp2 = cp2ParseResult.data;
  saveCp2Snapshot(volumeId, currentCp2);

  // ── Main loop ────────────────────────────────────────────────────────────────
  while (true) {
    // A. Deterministic completeness
    const completeness = checkCompleteness({ cp1: approvedCp1, cp2: currentCp2 });
    saveCp2CompletenessSnapshot(volumeId, completeness);

    if (completeness.objectiveFailures.length > 0) {
      if (revisionCount >= maxRevisions) {
        updateVolumeState(volumeId, {
          status: "human_review_required",
          cp2: currentCp2,
          revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp2: revisionCount },
        });
        const fc = checkCompleteness({ cp1: approvedCp1, cp2: currentCp2 });
        return {
          success: false,
          approvedCp2: null,
          finalAudit: lastAudit,
          finalCompleteness: fc,
          revisionCount,
          structuralEscalation: null,
          escalationReason: `Maximum CP2 revisions (${maxRevisions}) reached with remaining completeness failures.`,
        };
      }
      revisionCount++;
      saveCp2RevisionSnapshot(volumeId, revisionCount, currentCp2);
      updateVolumeState(volumeId, {
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp2: revisionCount },
      });

      const revisedRaw = await runner.runCp2Reviser({
        rawCp0Text,
        cp0Assessment,
        approvedCp1,
        currentCp2,
        failedCriteria: [],
        revisionInstructions: completeness.objectiveFailures.map((f) => f.message),
        adjacentVolumeContext,
        revisionNumber: revisionCount,
      });
      const revisedResult = CP2StressTestSchema.safeParse(revisedRaw);
      if (!revisedResult.success) {
        updateVolumeState(volumeId, { status: "failed" });
        const fc = checkCompleteness({ cp1: approvedCp1, cp2: currentCp2 });
        return {
          success: false,
          approvedCp2: null,
          finalAudit: lastAudit,
          finalCompleteness: fc,
          revisionCount,
          structuralEscalation: null,
          escalationReason: `Reviser returned invalid CP2 schema on revision ${revisionCount}.`,
        };
      }
      currentCp2 = revisedResult.data;
      saveCp2Snapshot(volumeId, currentCp2);
      continue;
    }

    // B. Semantic audit
    updateVolumeState(volumeId, { status: "cp2_audit", cp2: currentCp2 });

    const auditRaw = await runner.runCp2Auditor({
      rawCp0Text,
      cp0Assessment,
      approvedCp1,
      cp2: currentCp2,
      rubricCriteria: RUBRIC_CRITERIA,
      profile: PROFILE,
      adjacentVolumeContext,
      revisionNumber: revisionCount,
    });

    const auditResult = CheckpointAuditSchema.safeParse(auditRaw);
    if (!auditResult.success) {
      throw new Error(
        `CP2 Auditor returned invalid CheckpointAudit schema: ${auditResult.error.message}`
      );
    }
    lastAudit = auditResult.data;
    saveCp2AuditSnapshot(volumeId, revisionCount, lastAudit);

    // C. Deterministic audit engine
    const engineResult = runAudit({
      criteria: lastAudit.criteria,
      profile: PROFILE,
      checkpoint: "cp2",
      revisionCount,
    });

    // D. PASS
    if (engineResult.outcome === "PASS") {
      // Structural escalation for split/combine verdicts
      let structuralEscalation: StructuralEscalation | null = null;
      if (currentCp2.verdict === "split" || currentCp2.verdict === "combine") {
        const contradictory = checkContradictoryBoundaries(currentCp2);
        structuralEscalation = buildStructuralEscalation(currentCp2, contradictory);
        if (contradictory) {
          // Contradictory boundaries → human review even on PASS
          updateVolumeState(volumeId, {
            status: "human_review_required",
            cp2: currentCp2,
            cp2Audit: lastAudit,
            structuralEscalation,
            revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp2: revisionCount },
          });
          return {
            success: false,
            approvedCp2: null,
            finalAudit: lastAudit,
            finalCompleteness: completeness,
            revisionCount,
            structuralEscalation,
            escalationReason:
              "CP2 verdict requires structural change with contradictory or impossible adjacent boundaries. Human review required.",
          };
        }
      }

      saveCp2Approved(volumeId, currentCp2);
      updateVolumeState(volumeId, {
        status: "cp2_approved",
        cp2: currentCp2,
        cp2Audit: lastAudit,
        structuralEscalation,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp2: revisionCount },
      });
      return {
        success: true,
        approvedCp2: currentCp2,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
        structuralEscalation,
      };
    }

    // G. Max revisions / HUMAN_REVIEW_REQUIRED from engine
    if (engineResult.outcome === "HUMAN_REVIEW_REQUIRED" || revisionCount >= maxRevisions) {
      updateVolumeState(volumeId, {
        status: "human_review_required",
        cp2: currentCp2,
        cp2Audit: lastAudit,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp2: revisionCount },
      });
      return {
        success: false,
        approvedCp2: null,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
        structuralEscalation: null,
        escalationReason: `Maximum CP2 revisions (${maxRevisions}) reached with score ${engineResult.overallPercentage.toFixed(1)}% and ${engineResult.criticalFailures.length} critical failure(s). Human review required.`,
      };
    }

    // E. REVISE
    revisionCount++;
    saveCp2RevisionSnapshot(volumeId, revisionCount, currentCp2);
    updateVolumeState(volumeId, {
      revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp2: revisionCount },
    });

    const failedCriteria = lastAudit.criteria.filter((c) => !c.passed);
    const revisedRaw = await runner.runCp2Reviser({
      rawCp0Text,
      cp0Assessment,
      approvedCp1,
      currentCp2,
      failedCriteria,
      revisionInstructions: lastAudit.revisionInstructions,
      adjacentVolumeContext,
      revisionNumber: revisionCount,
    });

    const revisedResult = CP2StressTestSchema.safeParse(revisedRaw);
    if (!revisedResult.success) {
      updateVolumeState(volumeId, { status: "failed" });
      return {
        success: false,
        approvedCp2: null,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
        structuralEscalation: null,
        escalationReason: `Reviser returned invalid CP2 schema on revision ${revisionCount}.`,
      };
    }
    currentCp2 = revisedResult.data;
    saveCp2Snapshot(volumeId, currentCp2);
  }
}
