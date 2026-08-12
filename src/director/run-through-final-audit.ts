/**
 * run-through-final-audit.ts
 *
 * The first complete canonical single-volume pipeline:
 *   CP0 → CP1 → CP2 → CP3 → CP4 → Final Audit → APPROVED or HUMAN REVIEW
 *
 * Callers supply rawCp0Text and sourceFile; no file I/O is done here.
 * The final audit loop runs after CP4 is approved and sets status = "approved"
 * on success.
 */

import { runThroughCp4, type RunThroughCp4Options, type RunThroughCp4Result } from "./run-through-cp4.js";
import { runFinalAuditLoop } from "../services/final-audit-loop.js";
import type { AgentRunner } from "../agents/agent-runner.js";
import { RealAgentRunner } from "../agents/real-agent-runner.js";
import type { FinalAudit } from "../schemas/audit.js";
import type { CrossCheckpointIntegrityResult } from "../services/cross-checkpoint-integrity.js";
import type { QualityProfileName } from "../config/quality-rubric.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export type RunThroughFinalAuditOptions = {
  volumeId: string;
  sourceFile: string;
  rawCp0Text: string;
  expectedVolumeNumber?: number;
  adjacentVolumeContext?: string;
  masterVolumeRegisterContext?: string;
  governingDirective?: string;
  force?: boolean;
  runner?: AgentRunner;
  profile?: QualityProfileName;
  maxCp1Revisions?: number;
  maxCp2Revisions?: number;
  maxCp3Revisions?: number;
  maxCp4Revisions?: number;
  maxFinalAuditRevisions?: number;
  checkContradictoryBoundaries?: RunThroughCp4Options["checkContradictoryBoundaries"];
};

export type RunThroughFinalAuditResult = Omit<RunThroughCp4Result, "success"> & {
  success: boolean;
  finalAudit: FinalAudit | null;
  integrityResult: CrossCheckpointIntegrityResult | null;
  finalAuditRevisionCount: number;
};

// ─── Main function ────────────────────────────────────────────────────────────

export async function runThroughFinalAudit(
  options: RunThroughFinalAuditOptions
): Promise<RunThroughFinalAuditResult> {
  const {
    volumeId,
    sourceFile,
    rawCp0Text,
    expectedVolumeNumber,
    adjacentVolumeContext,
    masterVolumeRegisterContext,
    governingDirective,
    force = false,
    runner = new RealAgentRunner(),
    profile,
    maxCp1Revisions,
    maxCp2Revisions,
    maxCp3Revisions,
    maxCp4Revisions,
    maxFinalAuditRevisions,
    checkContradictoryBoundaries,
  } = options;

  // ── Step 1: Run CP0 → CP4 ─────────────────────────────────────────────────
  const cp4Result = await runThroughCp4({
    volumeId,
    sourceFile,
    rawCp0Text,
    expectedVolumeNumber,
    adjacentVolumeContext,
    masterVolumeRegisterContext,
    force,
    runner,
    maxCp1Revisions,
    maxCp2Revisions,
    maxCp3Revisions,
    maxCp4Revisions,
    checkContradictoryBoundaries,
  });

  // If CP0→CP4 did not fully succeed, return early
  if (
    !cp4Result.success ||
    !cp4Result.cp1 ||
    !cp4Result.cp2 ||
    !cp4Result.cp3 ||
    !cp4Result.cp4
  ) {
    return {
      ...cp4Result,
      finalAudit: null,
      integrityResult: null,
      finalAuditRevisionCount: 0,
    };
  }

  // ── Step 2: Run Final Audit ───────────────────────────────────────────────
  const finalAuditResult = await runFinalAuditLoop({
    volumeId,
    rawCp0Text,
    cp0: cp4Result.cp0,
    approvedCp1: cp4Result.cp1,
    cp1Audit: cp4Result.cp1Audit,
    approvedCp2: cp4Result.cp2,
    cp2Audit: cp4Result.cp2Audit,
    approvedCp3: cp4Result.cp3,
    cp3Audit: cp4Result.cp3Audit,
    approvedCp4: cp4Result.cp4,
    cp4Audit: cp4Result.cp4Audit,
    structuralEscalation: cp4Result.structuralEscalation,
    adjacentVolumeContext,
    governingDirective,
    runner,
    profile,
    ...(maxFinalAuditRevisions !== undefined ? { maxRevisions: maxFinalAuditRevisions } : {}),
  });

  if (!finalAuditResult.success) {
    finalAuditResult.escalationReason &&
      cp4Result.errors.push(finalAuditResult.escalationReason);
  }

  return {
    ...cp4Result,
    success: finalAuditResult.success,
    finalAudit: finalAuditResult.finalAudit,
    integrityResult: finalAuditResult.integrityResult,
    finalAuditRevisionCount: finalAuditResult.revisionCount,
    errors: cp4Result.errors,
    escalationReason: finalAuditResult.success
      ? undefined
      : finalAuditResult.escalationReason,
  };
}
