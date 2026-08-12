import { CP0AssessmentSchema } from "../schemas/cp0.js";
import { CP1DiscoverySchema } from "../schemas/cp1.js";
import { checkCompleteness } from "../services/completeness-checker.js";
import {
  createVolumeState,
  loadVolumeState,
  saveCp0Snapshot,
  saveCp1CompletenessSnapshot,
  saveCp1Snapshot,
  updateVolumeState,
  volumeStateExists,
} from "../services/volume-state-store.js";
import type { AgentRunner } from "../agents/agent-runner.js";
import { RealAgentRunner } from "../agents/real-agent-runner.js";
import type { CompletenessResult } from "../services/completeness-checker.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";

export type RunCp0Cp1Options = {
  volumeId: string;
  sourceFile: string;
  rawCp0Text: string;
  expectedVolumeNumber?: number;
  adjacentVolumeContext?: string;
  force?: boolean;
  runner?: AgentRunner;
};

export type RunCp0Cp1Result = {
  success: boolean;
  volumeId: string;
  cp0: CP0Assessment;
  cp1: CP1Discovery | null;
  completeness: CompletenessResult | null;
  statePath: string;
  errors: string[];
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

  // First real write: state.json is only created once we have valid CP0 data
  createVolumeState(volumeId, cp0);
  saveCp0Snapshot(volumeId, cp0);

  // ── CP1 ──────────────────────────────────────────────────────────────────────
  updateVolumeState(volumeId, { status: "cp1_in_progress" });

  const cp1Raw = await runner.runCp1Discovery({
    cp0Assessment: cp0,
    rawCp0Text,
    adjacentVolumeContext,
  });

  // Schema validation — hard failure if structurally invalid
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
      completeness: null,
      statePath: stateFilePath,
      errors,
    };
  }
  const cp1 = cp1Result.data;

  // Deterministic completeness check
  const completeness = checkCompleteness({ cp1 });
  saveCp1Snapshot(volumeId, cp1);
  saveCp1CompletenessSnapshot(volumeId, completeness);

  if (completeness.objectiveFailures.length > 0) {
    // Persist CP1 but do NOT advance to cp1_audit
    completeness.objectiveFailures.forEach((f) => errors.push(f.message));
    updateVolumeState(volumeId, { status: "cp1_in_progress", cp1 });
    return {
      success: false,
      volumeId,
      cp0,
      cp1,
      completeness,
      statePath: stateFilePath,
      errors,
    };
  }

  // Structural completeness passed — ready for semantic audit (Task 5)
  updateVolumeState(volumeId, { status: "cp1_audit", cp1 });

  return {
    success: true,
    volumeId,
    cp0,
    cp1,
    completeness,
    statePath: stateFilePath,
    errors: [],
  };
}
