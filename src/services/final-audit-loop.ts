/**
 * final-audit-loop.ts
 *
 * Orchestrates the Final Audit quality loop:
 *   1. Deterministic cross-checkpoint integrity check
 *   2. Final Semantic Auditor
 *   3. Deterministic audit engine evaluation
 *   4. Dependency-aware revision routing (max 2 cycles)
 *   5. Checkpoint reruns from the owning checkpoint down
 *
 * The revision count is at the final-audit level, separate from per-checkpoint limits.
 */

import { runCrossCheckpointIntegrity } from "./cross-checkpoint-integrity.js";
import { routeFinalAuditRevision } from "./final-revision-router.js";
import { runAudit } from "./audit-engine.js";
import {
  loadVolumeState,
  updateVolumeState,
  saveIntegritySnapshot,
  saveFinalAuditSnapshot,
  saveFinalRoutingSnapshot,
  saveFinalApproved,
  saveCp1RevisionSnapshot,
  saveCp2RevisionSnapshot,
  saveCp3RevisionSnapshot,
  saveCp4RevisionSnapshot,
  saveCp1AuditSnapshot,
  saveCp2AuditSnapshot,
  saveCp3AuditSnapshot,
  saveCp4AuditSnapshot,
} from "./volume-state-store.js";
import { FinalAuditSchema } from "../schemas/audit.js";
import { qualityRubric } from "../config/quality-rubric.js";
import { DEFAULT_RETRY_POLICY } from "../config/retry-policy.js";
import type { AgentRunner } from "../agents/agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { CheckpointAudit, FinalAudit } from "../schemas/audit.js";
import type { CrossCheckpointIntegrityResult } from "./cross-checkpoint-integrity.js";
import type { FinalRevisionRoute } from "./final-revision-router.js";
import type { QualityProfileName } from "../config/quality-rubric.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export type FinalAuditLoopOptions = {
  volumeId: string;
  rawCp0Text: string;
  cp0: CP0Assessment;
  approvedCp1: CP1Discovery;
  cp1Audit: CheckpointAudit | null;
  approvedCp2: CP2StressTest;
  cp2Audit: CheckpointAudit | null;
  approvedCp3: CP3StructuralFreeze;
  cp3Audit: CheckpointAudit | null;
  approvedCp4: CP4ResearchMobilization;
  cp4Audit: CheckpointAudit | null;
  structuralEscalation: StructuralEscalation | null;
  adjacentVolumeContext?: string;
  governingDirective?: string;
  runner: AgentRunner;
  profile?: QualityProfileName;
  maxRevisions?: number;
};

export type FinalAuditLoopResult = {
  success: boolean;
  finalAudit: FinalAudit | null;
  integrityResult: CrossCheckpointIntegrityResult | null;
  revisionCount: number;
  escalationReason?: string;
};

// ─── Internal mutable state type ─────────────────────────────────────────────

type ActiveCheckpoints = {
  cp1: CP1Discovery;
  cp1Audit: CheckpointAudit | null;
  cp2: CP2StressTest;
  cp2Audit: CheckpointAudit | null;
  cp3: CP3StructuralFreeze;
  cp3Audit: CheckpointAudit | null;
  cp4: CP4ResearchMobilization;
  cp4Audit: CheckpointAudit | null;
};

// ─── Rubric criterion sets for checkpoint reruns ──────────────────────────────

const CP1_CRITERIA = qualityRubric.criteria.cp1;
const CP2_CRITERIA = qualityRubric.criteria.cp2;
const CP3_CRITERIA = qualityRubric.criteria.cp3;
const CP4_CRITERIA = [
  ...qualityRubric.criteria.cp4,
  ...qualityRubric.criteria.cross_checkpoint.filter((c) => c.section === "mobilization"),
];

// ─── Flatten FinalAudit criteria for engine evaluation ────────────────────────

export function flattenFinalAuditCriteria(audit: FinalAudit) {
  return [
    ...audit.cp0Audit.criteria,
    ...audit.cp1Audit.criteria,
    ...audit.cp2Audit.criteria,
    ...audit.cp3Audit.criteria,
    ...audit.cp4Audit.criteria,
  ];
}

// ─── Checkpoint rerun mechanics ───────────────────────────────────────────────

/**
 * Apply a routed revision: call the owning checkpoint's reviser, then regenerate
 * all downstream checkpoints using their respective generators and auditors.
 * Returns updated checkpoint data; does not touch volume state.
 */
async function applyRoutedRevision(
  route: FinalRevisionRoute,
  current: ActiveCheckpoints,
  opts: {
    rawCp0Text: string;
    cp0: CP0Assessment;
    structuralEscalation: StructuralEscalation | null;
    adjacentVolumeContext?: string;
    profile: QualityProfileName;
    revisionNumber: number;
    volumeId: string;
  },
  runner: AgentRunner
): Promise<ActiveCheckpoints> {
  const { rawCp0Text, cp0, structuralEscalation, adjacentVolumeContext, profile, revisionNumber, volumeId } = opts;
  let next = { ...current };

  // ── CP1 revision ────────────────────────────────────────────────────────────
  if (route.owningCheckpoint === "cp1" || route.downstreamCheckpoints.includes("cp1")) {
    if (route.owningCheckpoint === "cp1") {
      // Revise CP1
      const revisedCp1 = await runner.runCp1Reviser({
        rawCp0Text,
        cp0Assessment: cp0,
        currentCp1: current.cp1,
        failedCriteria: [],
        revisionInstructions: route.revisionInstructions,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp1RevisionSnapshot(volumeId, revisionNumber, revisedCp1);
      const cp1Audit = await runner.runCp1Auditor({
        rawCp0Text,
        cp0Assessment: cp0,
        cp1: revisedCp1,
        rubricCriteria: CP1_CRITERIA,
        profile,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp1AuditSnapshot(volumeId, revisionNumber, cp1Audit);
      next = { ...next, cp1: revisedCp1, cp1Audit };
    }

    // Regenerate CP2 from new CP1
    if (route.downstreamCheckpoints.includes("cp2") || route.owningCheckpoint === "cp1") {
      const newCp2 = await runner.runCp2StressTester({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp2RevisionSnapshot(volumeId, revisionNumber, newCp2);
      const cp2Audit = await runner.runCp2Auditor({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        cp2: newCp2,
        rubricCriteria: CP2_CRITERIA,
        profile,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp2AuditSnapshot(volumeId, revisionNumber, cp2Audit);
      next = { ...next, cp2: newCp2, cp2Audit };
    }
  }

  // ── CP2 revision ────────────────────────────────────────────────────────────
  if (route.owningCheckpoint === "cp2") {
    const revisedCp2 = await runner.runCp2Reviser({
      rawCp0Text,
      cp0Assessment: cp0,
      approvedCp1: current.cp1,
      currentCp2: current.cp2,
      failedCriteria: [],
      revisionInstructions: route.revisionInstructions,
      adjacentVolumeContext,
      revisionNumber,
    });
    saveCp2RevisionSnapshot(volumeId, revisionNumber, revisedCp2);
    const cp2Audit = await runner.runCp2Auditor({
      rawCp0Text,
      cp0Assessment: cp0,
      approvedCp1: next.cp1,
      cp2: revisedCp2,
      rubricCriteria: CP2_CRITERIA,
      profile,
      adjacentVolumeContext,
      revisionNumber,
    });
    saveCp2AuditSnapshot(volumeId, revisionNumber, cp2Audit);
    next = { ...next, cp2: revisedCp2, cp2Audit };
  }

  // ── CP3 rerun (downstream of CP1/CP2, or owning) ─────────────────────────────
  if (
    route.owningCheckpoint === "cp3" ||
    route.downstreamCheckpoints.includes("cp3")
  ) {
    if (route.owningCheckpoint === "cp3") {
      // Revise CP3
      const revisedCp3 = await runner.runCp3Reviser({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        approvedCp2: next.cp2,
        currentCp3: current.cp3,
        failedCriteria: [],
        revisionInstructions: route.revisionInstructions,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp3RevisionSnapshot(volumeId, revisionNumber, revisedCp3);
      const cp3Audit = await runner.runCp3Auditor({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        approvedCp2: next.cp2,
        cp3: revisedCp3,
        rubricCriteria: CP3_CRITERIA,
        profile,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp3AuditSnapshot(volumeId, revisionNumber, cp3Audit);
      next = { ...next, cp3: revisedCp3, cp3Audit };
    } else {
      // Regenerate CP3 from new upstream data
      const newCp3 = await runner.runCp3StructuralEditor({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        approvedCp2: next.cp2,
        cp2Audit: next.cp2Audit,
        adjacentVolumeContext,
        structuralEscalation,
        revisionNumber,
      });
      saveCp3RevisionSnapshot(volumeId, revisionNumber, newCp3);
      const cp3Audit = await runner.runCp3Auditor({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        approvedCp2: next.cp2,
        cp3: newCp3,
        rubricCriteria: CP3_CRITERIA,
        profile,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp3AuditSnapshot(volumeId, revisionNumber, cp3Audit);
      next = { ...next, cp3: newCp3, cp3Audit };
    }
  }

  // ── CP4 rerun (downstream of CP1/CP2/CP3, or owning) ─────────────────────────
  if (
    route.owningCheckpoint === "cp4" ||
    route.downstreamCheckpoints.includes("cp4")
  ) {
    if (route.owningCheckpoint === "cp4") {
      // Revise CP4
      const revisedCp4 = await runner.runCp4Reviser({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        approvedCp2: next.cp2,
        approvedCp3: next.cp3,
        currentCp4: current.cp4,
        failedCriteria: [],
        revisionInstructions: route.revisionInstructions,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp4RevisionSnapshot(volumeId, revisionNumber, revisedCp4);
      const cp4Audit = await runner.runCp4Auditor({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        approvedCp2: next.cp2,
        approvedCp3: next.cp3,
        cp4: revisedCp4,
        rubricCriteria: CP4_CRITERIA,
        profile,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp4AuditSnapshot(volumeId, revisionNumber, cp4Audit);
      next = { ...next, cp4: revisedCp4, cp4Audit };
    } else {
      // Regenerate CP4 from new upstream data
      const newCp4 = await runner.runCp4Mobilizer({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        approvedCp2: next.cp2,
        approvedCp3: next.cp3,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp4RevisionSnapshot(volumeId, revisionNumber, newCp4);
      const cp4Audit = await runner.runCp4Auditor({
        rawCp0Text,
        cp0Assessment: cp0,
        approvedCp1: next.cp1,
        approvedCp2: next.cp2,
        approvedCp3: next.cp3,
        cp4: newCp4,
        rubricCriteria: CP4_CRITERIA,
        profile,
        adjacentVolumeContext,
        revisionNumber,
      });
      saveCp4AuditSnapshot(volumeId, revisionNumber, cp4Audit);
      next = { ...next, cp4: newCp4, cp4Audit };
    }
  }

  return next;
}

// ─── Main function ────────────────────────────────────────────────────────────

export async function runFinalAuditLoop(
  options: FinalAuditLoopOptions
): Promise<FinalAuditLoopResult> {
  const {
    volumeId,
    rawCp0Text,
    cp0,
    approvedCp1,
    cp1Audit,
    approvedCp2,
    cp2Audit,
    approvedCp3,
    cp3Audit,
    approvedCp4,
    cp4Audit,
    structuralEscalation,
    adjacentVolumeContext,
    governingDirective,
    runner,
    profile = "SKELETON",
    maxRevisions = DEFAULT_RETRY_POLICY.finalAudit,
  } = options;

  // ── Guard: must be cp4_approved or final_audit ────────────────────────────
  const state = loadVolumeState(volumeId);
  const validStatuses = new Set(["cp4_approved", "final_audit"]);
  if (!validStatuses.has(state.status)) {
    throw new Error(
      `Final audit cannot run: volume "${volumeId}" has status "${state.status}". CP4 must be approved first.`
    );
  }

  updateVolumeState(volumeId, { status: "final_audit" });

  let current: ActiveCheckpoints = {
    cp1: approvedCp1,
    cp1Audit,
    cp2: approvedCp2,
    cp2Audit,
    cp3: approvedCp3,
    cp3Audit,
    cp4: approvedCp4,
    cp4Audit,
  };

  let revisionCount = 0;
  let lastFinalAudit: FinalAudit | null = null;
  let lastIntegrityResult: CrossCheckpointIntegrityResult | null = null;

  for (;;) {
    // ── A. Deterministic cross-checkpoint integrity ──────────────────────────
    const integrityResult = runCrossCheckpointIntegrity({
      cp0,
      cp1: current.cp1,
      cp2: current.cp2,
      cp2Audit: current.cp2Audit,
      cp3: current.cp3,
      cp3Audit: current.cp3Audit,
      cp4: current.cp4,
      cp4Audit: current.cp4Audit,
      structuralEscalation,
    });
    lastIntegrityResult = integrityResult;
    saveIntegritySnapshot(volumeId, revisionCount, integrityResult);

    // Contradictory boundaries require human review — cannot be routed
    if (integrityResult.requiresHumanReview) {
      updateVolumeState(volumeId, { status: "human_review_required" });
      return {
        success: false,
        finalAudit: lastFinalAudit,
        integrityResult,
        revisionCount,
        escalationReason:
          "Cross-checkpoint integrity check found contradictory adjacent-volume consequences. Human review required.",
      };
    }

    // Integrity failure → route and revise
    if (!integrityResult.passed) {
      if (revisionCount >= maxRevisions) {
        updateVolumeState(volumeId, { status: "human_review_required" });
        return {
          success: false,
          finalAudit: lastFinalAudit,
          integrityResult,
          revisionCount,
          escalationReason: `Maximum final-audit revisions (${maxRevisions}) reached with integrity failures: ${integrityResult.failures.map((f) => f.code).join(", ")}.`,
        };
      }

      revisionCount++;
      const route = routeFinalAuditRevision(null, integrityResult, []);
      saveFinalRoutingSnapshot(volumeId, revisionCount, route);

      current = await applyRoutedRevision(
        route,
        current,
        { rawCp0Text, cp0, structuralEscalation, adjacentVolumeContext, profile, revisionNumber: revisionCount, volumeId },
        runner
      );
      updateVolumeState(volumeId, {
        cp1: current.cp1,
        cp1Audit: current.cp1Audit,
        cp2: current.cp2,
        cp2Audit: current.cp2Audit,
        cp3: current.cp3,
        cp3Audit: current.cp3Audit,
        cp4: current.cp4,
        cp4Audit: current.cp4Audit,
      });
      continue;
    }

    // ── B. Final Semantic Auditor ────────────────────────────────────────────
    const rawFinalAudit = await runner.runFinalAuditor({
      rawCp0Text,
      cp0,
      approvedCp1: current.cp1,
      cp1Audit: current.cp1Audit,
      approvedCp2: current.cp2,
      cp2Audit: current.cp2Audit,
      approvedCp3: current.cp3,
      cp3Audit: current.cp3Audit,
      approvedCp4: current.cp4,
      cp4Audit: current.cp4Audit,
      integrityResult,
      structuralEscalation,
      adjacentVolumeContext,
      governingDirective,
      profile,
      revisionNumber: revisionCount,
    });

    const parseResult = FinalAuditSchema.safeParse(rawFinalAudit);
    if (!parseResult.success) {
      updateVolumeState(volumeId, { status: "failed" });
      return {
        success: false,
        finalAudit: null,
        integrityResult,
        revisionCount,
        escalationReason: `Final Auditor returned invalid schema: ${parseResult.error.message}`,
      };
    }
    lastFinalAudit = parseResult.data;
    saveFinalAuditSnapshot(volumeId, revisionCount, lastFinalAudit);
    updateVolumeState(volumeId, { finalAudit: lastFinalAudit });

    // ── C. Deterministic engine evaluation ──────────────────────────────────
    // Pass revisionCount: 0 — the loop manages its own revision budget.
    // The engine evaluates purely on score/critical thresholds here.
    const allCriteria = flattenFinalAuditCriteria(lastFinalAudit);
    const engineResult = runAudit({
      criteria: allCriteria,
      profile,
      checkpoint: "finalAudit",
      revisionCount: 0,
    });

    if (engineResult.outcome === "PASS") {
      // ── PASS ─────────────────────────────────────────────────────────────
      saveFinalApproved(volumeId, lastFinalAudit);
      updateVolumeState(volumeId, {
        status: "approved",
        finalAudit: lastFinalAudit,
      });
      return {
        success: true,
        finalAudit: lastFinalAudit,
        integrityResult,
        revisionCount,
      };
    }

    // ── D. HUMAN_REVIEW or exceeded max revisions ────────────────────────────
    if (engineResult.outcome === "HUMAN_REVIEW_REQUIRED" || revisionCount >= maxRevisions) {
      updateVolumeState(volumeId, { status: "human_review_required" });
      return {
        success: false,
        finalAudit: lastFinalAudit,
        integrityResult,
        revisionCount,
        escalationReason: `Maximum final-audit revisions (${maxRevisions}) reached. Score: ${engineResult.overallPercentage.toFixed(1)}%, ${engineResult.criticalFailures.length} critical failure(s). Human review required.`,
      };
    }

    // ── E. REVISE — route and apply ──────────────────────────────────────────
    revisionCount++;
    const route = routeFinalAuditRevision(
      lastFinalAudit,
      integrityResult,
      lastFinalAudit.finalRevisionInstructions
    );
    saveFinalRoutingSnapshot(volumeId, revisionCount, route);

    current = await applyRoutedRevision(
      route,
      current,
      { rawCp0Text, cp0, structuralEscalation, adjacentVolumeContext, profile, revisionNumber: revisionCount, volumeId },
      runner
    );
    updateVolumeState(volumeId, {
      cp1: current.cp1,
      cp1Audit: current.cp1Audit,
      cp2: current.cp2,
      cp2Audit: current.cp2Audit,
      cp3: current.cp3,
      cp3Audit: current.cp3Audit,
      cp4: current.cp4,
      cp4Audit: current.cp4Audit,
    });
  }
}
