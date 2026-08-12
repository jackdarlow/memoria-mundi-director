import path from "node:path";
import { checkCompleteness } from "./completeness-checker.js";
import { runAudit } from "./audit-engine.js";
import {
  loadVolumeState,
  updateVolumeState,
  saveCp1Snapshot,
  saveCp1CompletenessSnapshot,
  saveCp1Approved,
  saveCp1RevisionSnapshot,
  saveCp1AuditSnapshot,
  volumeDir,
} from "./volume-state-store.js";
import { CP1DiscoverySchema } from "../schemas/cp1.js";
import { CheckpointAuditSchema } from "../schemas/audit.js";
import { qualityRubric } from "../config/quality-rubric.js";
import { DEFAULT_RETRY_POLICY } from "../config/retry-policy.js";
import type { AgentRunner } from "../agents/agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { CompletenessResult } from "./completeness-checker.js";

export type Cp1QualityLoopOptions = {
  volumeId: string;
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  cp1Initial: CP1Discovery;
  adjacentVolumeContext?: string;
  runner: AgentRunner;
  maxRevisions?: number;
};

export type Cp1QualityLoopResult = {
  success: boolean;
  approvedCp1: CP1Discovery | null;
  finalAudit: CheckpointAudit | null;
  finalCompleteness: CompletenessResult;
  revisionCount: number;
  escalationReason?: string;
};

const RUBRIC_CRITERIA = qualityRubric.criteria.cp1;
const PROFILE = "SKELETON" as const;

export async function runCp1QualityLoop(
  options: Cp1QualityLoopOptions
): Promise<Cp1QualityLoopResult> {
  const {
    volumeId,
    rawCp0Text,
    cp0Assessment,
    adjacentVolumeContext,
    runner,
    maxRevisions = DEFAULT_RETRY_POLICY.cp1,
  } = options;

  let currentCp1 = options.cp1Initial;
  let revisionCount = 0;
  let lastAudit: CheckpointAudit | null = null;

  // ── Main loop ────────────────────────────────────────────────────────────────
  while (true) {
    // A. Deterministic completeness check
    const completeness = checkCompleteness({ cp1: currentCp1 });
    saveCp1CompletenessSnapshot(volumeId, completeness);

    if (completeness.objectiveFailures.length > 0) {
      // Completeness failure: send to reviser before any semantic audit
      if (revisionCount >= maxRevisions) {
        updateVolumeState(volumeId, {
          status: "human_review_required",
          cp1: currentCp1,
          revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp1: revisionCount },
        });
        return {
          success: false,
          approvedCp1: null,
          finalAudit: lastAudit,
          finalCompleteness: completeness,
          revisionCount,
          escalationReason: `Maximum CP1 revisions (${maxRevisions}) reached with remaining completeness failures: ${completeness.objectiveFailures.map((f) => f.code).join(", ")}`,
        };
      }
      revisionCount++;
      saveCp1RevisionSnapshot(volumeId, revisionCount, currentCp1);
      updateVolumeState(volumeId, {
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp1: revisionCount },
      });

      const revisedRaw = await runner.runCp1Reviser({
        rawCp0Text,
        cp0Assessment,
        currentCp1,
        failedCriteria: [],
        revisionInstructions: completeness.objectiveFailures.map((f) => f.message),
        adjacentVolumeContext,
        revisionNumber: revisionCount,
      });
      const revisedResult = CP1DiscoverySchema.safeParse(revisedRaw);
      if (!revisedResult.success) {
        updateVolumeState(volumeId, { status: "failed" });
        const lastCompleteness = checkCompleteness({ cp1: currentCp1 });
        return {
          success: false,
          approvedCp1: null,
          finalAudit: lastAudit,
          finalCompleteness: lastCompleteness,
          revisionCount,
          escalationReason: `Reviser returned invalid CP1 schema on revision ${revisionCount}.`,
        };
      }
      currentCp1 = revisedResult.data;
      saveCp1Snapshot(volumeId, currentCp1);
      continue;
    }

    // B. Semantic audit
    updateVolumeState(volumeId, { status: "cp1_audit", cp1: currentCp1 });

    const auditRaw = await runner.runCp1Auditor({
      rawCp0Text,
      cp0Assessment,
      cp1: currentCp1,
      rubricCriteria: RUBRIC_CRITERIA,
      profile: PROFILE,
      adjacentVolumeContext,
      revisionNumber: revisionCount,
    });

    const auditResult = CheckpointAuditSchema.safeParse(auditRaw);
    if (!auditResult.success) {
      throw new Error(
        `CP1 Auditor returned invalid CheckpointAudit schema: ${auditResult.error.message}`
      );
    }
    lastAudit = auditResult.data;
    saveCp1AuditSnapshot(volumeId, revisionCount, lastAudit);

    // C. Feed through deterministic audit engine
    const engineResult = runAudit({
      criteria: lastAudit.criteria,
      profile: PROFILE,
      checkpoint: "cp1",
      revisionCount,
    });

    // D. PASS
    if (engineResult.outcome === "PASS") {
      saveCp1Approved(volumeId, currentCp1);
      updateVolumeState(volumeId, {
        status: "cp1_approved",
        cp1: currentCp1,
        cp1Audit: lastAudit,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp1: revisionCount },
      });
      return {
        success: true,
        approvedCp1: currentCp1,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
      };
    }

    // G. HUMAN_REVIEW_REQUIRED (max revisions or structural contradiction)
    if (engineResult.outcome === "HUMAN_REVIEW_REQUIRED") {
      updateVolumeState(volumeId, {
        status: "human_review_required",
        cp1: currentCp1,
        cp1Audit: lastAudit,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp1: revisionCount },
      });
      return {
        success: false,
        approvedCp1: null,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
        escalationReason: `Maximum CP1 revisions (${maxRevisions}) reached. Human review required.`,
      };
    }

    // E. REVISE
    if (revisionCount >= maxRevisions) {
      updateVolumeState(volumeId, {
        status: "human_review_required",
        cp1: currentCp1,
        cp1Audit: lastAudit,
        revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp1: revisionCount },
      });
      return {
        success: false,
        approvedCp1: null,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
        escalationReason: `Maximum CP1 revisions (${maxRevisions}) reached with score ${engineResult.overallPercentage.toFixed(1)}% and ${engineResult.criticalFailures.length} critical failure(s). Human review required.`,
      };
    }

    revisionCount++;
    saveCp1RevisionSnapshot(volumeId, revisionCount, currentCp1);
    updateVolumeState(volumeId, {
      revisionCounts: { ...loadVolumeState(volumeId).revisionCounts, cp1: revisionCount },
    });

    // Invoke reviser with failed criteria and instructions
    const failedCriteria = lastAudit.criteria.filter((c) => !c.passed);
    const revisedRaw = await runner.runCp1Reviser({
      rawCp0Text,
      cp0Assessment,
      currentCp1,
      failedCriteria,
      revisionInstructions: lastAudit.revisionInstructions,
      adjacentVolumeContext,
      revisionNumber: revisionCount,
    });

    const revisedResult = CP1DiscoverySchema.safeParse(revisedRaw);
    if (!revisedResult.success) {
      updateVolumeState(volumeId, { status: "failed" });
      return {
        success: false,
        approvedCp1: null,
        finalAudit: lastAudit,
        finalCompleteness: completeness,
        revisionCount,
        escalationReason: `Reviser returned invalid CP1 schema on revision ${revisionCount}.`,
      };
    }
    currentCp1 = revisedResult.data;
    saveCp1Snapshot(volumeId, currentCp1);
  }
}
