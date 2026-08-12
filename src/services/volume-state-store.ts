import fs from "node:fs";
import path from "node:path";
import { VolumeStateSchema, type VolumeState } from "../schemas/volume-state.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { CheckpointAudit, FinalAudit } from "../schemas/audit.js";
import type { CompletenessResult } from "./completeness-checker.js";
import type { CrossCheckpointIntegrityResult } from "./cross-checkpoint-integrity.js";
import type { FinalRevisionRoute } from "./final-revision-router.js";

const VOLUMES_DIR = "volumes";
export const SCHEMA_VERSION = "0.1";

// ─── Path helpers ──────────────────────────────────────────────────────────────

export function volumeDir(volumeId: string): string {
  return path.join(VOLUMES_DIR, volumeId);
}

export function statePath(volumeId: string): string {
  return path.join(volumeDir(volumeId), "state.json");
}

// ─── Atomic write ──────────────────────────────────────────────────────────────

export function atomicWrite(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, filePath);
}

// ─── ISO timestamp helper ──────────────────────────────────────────────────────

function nowIso(): string {
  const ts = new Date().toISOString();
  return ts.endsWith("Z") ? ts : `${ts}Z`;
}

// ─── Public API ────────────────────────────────────────────────────────────────

export function volumeStateExists(volumeId: string): boolean {
  return fs.existsSync(statePath(volumeId));
}

/**
 * Create the initial VolumeState with a real CP0 assessment.
 * Only called after CP0 agent returns valid data — never writes empty placeholders.
 */
export function createVolumeState(volumeId: string, cp0: CP0Assessment): VolumeState {
  const ts = nowIso();
  const state: VolumeState = {
    schemaVersion: SCHEMA_VERSION,
    volumeId,
    status: "cp0_ingested",
    createdAt: ts,
    updatedAt: ts,
    cp0,
    cp1: null,
    cp1Audit: null,
    cp2: null,
    cp2Audit: null,
    cp3: null,
    cp3Audit: null,
    cp4: null,
    cp4Audit: null,
    finalAudit: null,
    revisionCounts: { cp1: 0, cp2: 0, cp3: 0, cp4: 0 },
    outputFiles: [],
    notionSyncStatus: null,
    zoteroSyncStatus: null,
    structuralEscalation: null,
  };
  const validated = VolumeStateSchema.parse(state);
  atomicWrite(statePath(volumeId), validated);
  return validated;
}

export function loadVolumeState(volumeId: string): VolumeState {
  const p = statePath(volumeId);
  if (!fs.existsSync(p)) {
    throw new Error(`Volume state not found: ${p}`);
  }
  const raw = JSON.parse(fs.readFileSync(p, "utf8"));
  return VolumeStateSchema.parse(raw);
}

export function saveVolumeState(state: VolumeState): void {
  const validated = VolumeStateSchema.parse(state);
  atomicWrite(statePath(state.volumeId), validated);
}

export function updateVolumeState(
  volumeId: string,
  updates: Partial<Omit<VolumeState, "schemaVersion" | "volumeId" | "createdAt">>
): VolumeState {
  const current = loadVolumeState(volumeId);
  const next: VolumeState = { ...current, ...updates, updatedAt: nowIso() };
  saveVolumeState(next);
  return next;
}

// ─── CP1 snapshot helpers ──────────────────────────────────────────────────────

export function saveCp0Snapshot(volumeId: string, cp0: CP0Assessment): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp0.json"), cp0);
}

export function saveCp1Snapshot(volumeId: string, cp1: CP1Discovery): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp1.json"), cp1);
}

export function saveCp1CompletenessSnapshot(volumeId: string, result: CompletenessResult): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp1-completeness.json"), result);
}

export function saveCp1Approved(volumeId: string, cp1: CP1Discovery): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp1-approved.json"), cp1);
}

/** Never overwrites a prior revision. */
export function saveCp1RevisionSnapshot(volumeId: string, n: number, cp1: CP1Discovery): void {
  const name = `cp1-revision-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp)) return;
  atomicWrite(fp, cp1);
}

/** n=0 → cp1-audit.json, n>0 → cp1-audit-NN.json. Never overwrites n>0. */
export function saveCp1AuditSnapshot(volumeId: string, n: number, audit: CheckpointAudit): void {
  const name = n === 0 ? "cp1-audit.json" : `cp1-audit-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp) && n !== 0) return;
  atomicWrite(fp, audit);
}

// ─── CP2 snapshot helpers ──────────────────────────────────────────────────────

export function saveCp2Snapshot(volumeId: string, cp2: CP2StressTest): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp2.json"), cp2);
}

export function saveCp2CompletenessSnapshot(volumeId: string, result: CompletenessResult): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp2-completeness.json"), result);
}

export function saveCp2Approved(volumeId: string, cp2: CP2StressTest): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp2-approved.json"), cp2);
}

/** Never overwrites a prior revision. */
export function saveCp2RevisionSnapshot(volumeId: string, n: number, cp2: CP2StressTest): void {
  const name = `cp2-revision-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp)) return;
  atomicWrite(fp, cp2);
}

/** n=0 → cp2-audit.json, n>0 → cp2-audit-NN.json. Never overwrites n>0. */
export function saveCp2AuditSnapshot(volumeId: string, n: number, audit: CheckpointAudit): void {
  const name = n === 0 ? "cp2-audit.json" : `cp2-audit-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp) && n !== 0) return;
  atomicWrite(fp, audit);
}

// ─── CP3 snapshot helpers ──────────────────────────────────────────────────────

export function saveCp3Snapshot(volumeId: string, cp3: CP3StructuralFreeze): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp3.json"), cp3);
}

export function saveCp3CompletenessSnapshot(volumeId: string, result: CompletenessResult): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp3-completeness.json"), result);
}

export function saveCp3Approved(volumeId: string, cp3: CP3StructuralFreeze): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp3-approved.json"), cp3);
}

/** Never overwrites a prior revision. */
export function saveCp3RevisionSnapshot(volumeId: string, n: number, cp3: CP3StructuralFreeze): void {
  const name = `cp3-revision-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp)) return;
  atomicWrite(fp, cp3);
}

/** n=0 → cp3-audit.json, n>0 → cp3-audit-NN.json. Never overwrites n>0. */
export function saveCp3AuditSnapshot(volumeId: string, n: number, audit: CheckpointAudit): void {
  const name = n === 0 ? "cp3-audit.json" : `cp3-audit-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp) && n !== 0) return;
  atomicWrite(fp, audit);
}

// ─── CP4 snapshot helpers ──────────────────────────────────────────────────────

export function saveCp4Snapshot(volumeId: string, cp4: CP4ResearchMobilization): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp4.json"), cp4);
}

export function saveCp4CompletenessSnapshot(volumeId: string, result: CompletenessResult): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp4-completeness.json"), result);
}

export function saveCp4Approved(volumeId: string, cp4: CP4ResearchMobilization): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp4-approved.json"), cp4);
}

/** Never overwrites a prior revision. */
export function saveCp4RevisionSnapshot(volumeId: string, n: number, cp4: CP4ResearchMobilization): void {
  const name = `cp4-revision-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp)) return;
  atomicWrite(fp, cp4);
}

/** n=0 → cp4-audit.json, n>0 → cp4-audit-NN.json. Never overwrites n>0. */
export function saveCp4AuditSnapshot(volumeId: string, n: number, audit: CheckpointAudit): void {
  const name = n === 0 ? "cp4-audit.json" : `cp4-audit-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp) && n !== 0) return;
  atomicWrite(fp, audit);
}

// ─── Final Audit snapshot helpers ─────────────────────────────────────────────

/** n=0 → final-integrity.json, n>0 → final-integrity-NN.json. */
export function saveIntegritySnapshot(
  volumeId: string,
  n: number,
  result: CrossCheckpointIntegrityResult
): void {
  const name =
    n === 0 ? "final-integrity.json" : `final-integrity-${String(n).padStart(2, "0")}.json`;
  atomicWrite(path.join(volumeDir(volumeId), name), result);
}

/** n=0 → final-audit.json, n>0 → final-audit-NN.json. Never overwrites n>0. */
export function saveFinalAuditSnapshot(volumeId: string, n: number, audit: FinalAudit): void {
  const name =
    n === 0 ? "final-audit.json" : `final-audit-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp) && n !== 0) return;
  atomicWrite(fp, audit);
}

/** final-routing-NN.json (always numbered; never overwritten). */
export function saveFinalRoutingSnapshot(
  volumeId: string,
  n: number,
  route: FinalRevisionRoute
): void {
  const name = `final-routing-${String(n).padStart(2, "0")}.json`;
  const fp = path.join(volumeDir(volumeId), name);
  if (fs.existsSync(fp)) return;
  atomicWrite(fp, route);
}

/** final-approved.json — written only on PASS. */
export function saveFinalApproved(volumeId: string, audit: FinalAudit): void {
  atomicWrite(path.join(volumeDir(volumeId), "final-approved.json"), audit);
}
