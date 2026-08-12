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
import type { AgentRunner } from "../agents/agent-runner.js";
import { RealAgentRunner } from "../agents/real-agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CheckpointAudit } from "../schemas/audit.js";

export type RunCp0Cp1Options = {
  volumeId: string;
  sourceFile: string;
  rawCp0Text: string;
  expectedVolumeNumber?: number;
  adjacentVolumeContext?: string;
  force?: boolean;
  runner?: AgentRunner;
  maxCp1Revisions?: number;
};

export type RunCp0Cp1Result = {
  success: boolean;
  volumeId: string;
  cp0: CP0Assessment;
  cp1: CP1Discovery | null;
  cp1Audit: CheckpointAudit | null;
  statePath: string;
  errors: string[];
  escalationReason?: string;
};

export async function runCp0Cp1(options: RunCp0Cp1Options): Promise<RunCp0Cp1Result> {
  const {
    volumeId,
    sourceFile,
    rawCp0Text,
    expectedVolumeNumber,
    adjacentVolumeContext,
    force = false,
    runner = new RealAgentRunner(),
    maxCp1Revisions,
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
      statePath: stateFilePath,
      errors,
    };
  }
  const cp1 = cp1Result.data;
  saveCp1Snapshot(volumeId, cp1);

  // ── CP1 Quality Loop (completeness + semantic audit + revision) ──────────────
  const loopResult = await runCp1QualityLoop({
    volumeId,
    rawCp0Text,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    adjacentVolumeContext,
    runner,
    ...(maxCp1Revisions !== undefined ? { maxRevisions: maxCp1Revisions } : {}),
  });

  if (!loopResult.success) {
    loopResult.escalationReason && errors.push(loopResult.escalationReason);
    return {
      success: false,
      volumeId,
      cp0,
      cp1: loopResult.approvedCp1 ?? cp1,
      cp1Audit: loopResult.finalAudit,
      statePath: stateFilePath,
      errors,
      escalationReason: loopResult.escalationReason,
    };
  }

  return {
    success: true,
    volumeId,
    cp0,
    cp1: loopResult.approvedCp1,
    cp1Audit: loopResult.finalAudit,
    statePath: stateFilePath,
    errors: [],
  };
}
