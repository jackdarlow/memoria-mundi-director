import { CP0AssessmentSchema } from "../schemas/cp0.js";
import { CP1DiscoverySchema } from "../schemas/cp1.js";
import {
  createVolumeState,
  loadVolumeState,
  saveCp0Snapshot,
  saveCp1Snapshot,
  updateVolumeState,
  volumeStateExists,
} from "../services/volume-state-store.js";
import { runCp1QualityLoop } from "../services/cp1-quality-loop.js";
import { runCp2QualityLoop } from "../services/cp2-quality-loop.js";
import type { AgentRunner } from "../agents/agent-runner.js";
import { RealAgentRunner } from "../agents/real-agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";

export type RunThroughCp2Options = {
  volumeId: string;
  sourceFile: string;
  rawCp0Text: string;
  expectedVolumeNumber?: number;
  adjacentVolumeContext?: string;
  masterVolumeRegisterContext?: string;
  force?: boolean;
  runner?: AgentRunner;
  maxCp1Revisions?: number;
  maxCp2Revisions?: number;
  checkContradictoryBoundaries?: (cp2: CP2StressTest) => boolean;
};

export type RunThroughCp2Result = {
  success: boolean;
  volumeId: string;
  cp0: CP0Assessment;
  cp1: CP1Discovery | null;
  cp1Audit: CheckpointAudit | null;
  cp2: CP2StressTest | null;
  cp2Audit: CheckpointAudit | null;
  structuralEscalation: StructuralEscalation | null;
  statePath: string;
  errors: string[];
  escalationReason?: string;
};

export async function runThroughCp2(options: RunThroughCp2Options): Promise<RunThroughCp2Result> {
  const {
    volumeId,
    sourceFile,
    rawCp0Text,
    expectedVolumeNumber,
    adjacentVolumeContext,
    masterVolumeRegisterContext,
    force = false,
    runner = new RealAgentRunner(),
    maxCp1Revisions,
    maxCp2Revisions,
    checkContradictoryBoundaries,
  } = options;

  const stateFilePath = `volumes/${volumeId}/state.json`;
  const errors: string[] = [];

  // Guard: never silently overwrite an approved volume
  if (volumeStateExists(volumeId)) {
    const existing = loadVolumeState(volumeId);
    if (existing.status === "approved" && !force) {
      throw new Error(
        `Volume "${volumeId}" is already approved. Pass force: true to rerun explicitly.`
      );
    }
  }

  // ── CP0 ──────────────────────────────────────────────────────────────────────
  const cp0Raw = await runner.runCp0Reader({ rawCp0Text, sourceFile, expectedVolumeNumber });
  const cp0 = CP0AssessmentSchema.parse(cp0Raw);

  createVolumeState(volumeId, cp0);
  saveCp0Snapshot(volumeId, cp0);

  // ── CP1 Discovery ─────────────────────────────────────────────────────────────
  updateVolumeState(volumeId, { status: "cp1_in_progress" });

  const cp1Raw = await runner.runCp1Discovery({
    cp0Assessment: cp0,
    rawCp0Text,
    adjacentVolumeContext,
  });

  const cp1Result = CP1DiscoverySchema.safeParse(cp1Raw);
  if (!cp1Result.success) {
    const msg = `CP1 schema validation failed: ${cp1Result.error.message}`;
    errors.push(msg);
    updateVolumeState(volumeId, { status: "failed", cp1: null });
    return {
      success: false,
      volumeId,
      cp0,
      cp1: null,
      cp1Audit: null,
      cp2: null,
      cp2Audit: null,
      structuralEscalation: null,
      statePath: stateFilePath,
      errors,
    };
  }
  const cp1 = cp1Result.data;
  saveCp1Snapshot(volumeId, cp1);

  // ── CP1 Quality Loop ──────────────────────────────────────────────────────────
  const cp1Loop = await runCp1QualityLoop({
    volumeId,
    rawCp0Text,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    adjacentVolumeContext,
    runner,
    ...(maxCp1Revisions !== undefined ? { maxRevisions: maxCp1Revisions } : {}),
  });

  if (!cp1Loop.success) {
    cp1Loop.escalationReason && errors.push(cp1Loop.escalationReason);
    return {
      success: false,
      volumeId,
      cp0,
      cp1: cp1Loop.approvedCp1 ?? cp1,
      cp1Audit: cp1Loop.finalAudit,
      cp2: null,
      cp2Audit: null,
      structuralEscalation: null,
      statePath: stateFilePath,
      errors,
      escalationReason: cp1Loop.escalationReason,
    };
  }

  const approvedCp1 = cp1Loop.approvedCp1!;

  // ── CP2 Adversarial Stress Test + Quality Loop ────────────────────────────────
  const cp2Loop = await runCp2QualityLoop({
    volumeId,
    rawCp0Text,
    cp0Assessment: cp0,
    approvedCp1,
    adjacentVolumeContext,
    masterVolumeRegisterContext,
    runner,
    ...(maxCp2Revisions !== undefined ? { maxRevisions: maxCp2Revisions } : {}),
    ...(checkContradictoryBoundaries ? { checkContradictoryBoundaries } : {}),
  });

  if (!cp2Loop.success) {
    cp2Loop.escalationReason && errors.push(cp2Loop.escalationReason);
    return {
      success: false,
      volumeId,
      cp0,
      cp1: approvedCp1,
      cp1Audit: cp1Loop.finalAudit,
      cp2: cp2Loop.approvedCp2,
      cp2Audit: cp2Loop.finalAudit,
      structuralEscalation: cp2Loop.structuralEscalation,
      statePath: stateFilePath,
      errors,
      escalationReason: cp2Loop.escalationReason,
    };
  }

  return {
    success: true,
    volumeId,
    cp0,
    cp1: approvedCp1,
    cp1Audit: cp1Loop.finalAudit,
    cp2: cp2Loop.approvedCp2,
    cp2Audit: cp2Loop.finalAudit,
    structuralEscalation: cp2Loop.structuralEscalation,
    statePath: stateFilePath,
    errors: [],
  };
}
