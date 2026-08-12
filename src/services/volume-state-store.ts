import fs from "node:fs";
import path from "node:path";
import { VolumeStateSchema, type VolumeState } from "../schemas/volume-state.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CompletenessResult } from "./completeness-checker.js";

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

function atomicWrite(filePath: string, data: unknown): void {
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

/** Returns true when a state.json file exists for this volume. */
export function volumeStateExists(volumeId: string): boolean {
  return fs.existsSync(statePath(volumeId));
}

/**
 * Create the initial VolumeState with a real CP0 assessment.
 * The directory is created automatically; state.json is written only once
 * we have valid CP0 data (avoiding placeholder-with-empty-strings problems).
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
  };
  // Validate before persisting
  const validated = VolumeStateSchema.parse(state);
  atomicWrite(statePath(volumeId), validated);
  return validated;
}

/** Load and validate an existing VolumeState. Throws if absent or invalid. */
export function loadVolumeState(volumeId: string): VolumeState {
  const p = statePath(volumeId);
  if (!fs.existsSync(p)) {
    throw new Error(`Volume state not found: ${p}`);
  }
  const raw = JSON.parse(fs.readFileSync(p, "utf8"));
  return VolumeStateSchema.parse(raw);
}

/** Persist a VolumeState (validates before writing). */
export function saveVolumeState(state: VolumeState): void {
  const validated = VolumeStateSchema.parse(state);
  atomicWrite(statePath(state.volumeId), validated);
}

/** Merge partial updates into an existing VolumeState and persist. */
export function updateVolumeState(
  volumeId: string,
  updates: Partial<Omit<VolumeState, "schemaVersion" | "volumeId" | "createdAt">>
): VolumeState {
  const current = loadVolumeState(volumeId);
  const next: VolumeState = { ...current, ...updates, updatedAt: nowIso() };
  saveVolumeState(next);
  return next;
}

// ─── Checkpoint snapshot helpers ───────────────────────────────────────────────

export function saveCp0Snapshot(volumeId: string, cp0: CP0Assessment): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp0.json"), cp0);
}

export function saveCp1Snapshot(volumeId: string, cp1: CP1Discovery): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp1.json"), cp1);
}

export function saveCp1CompletenessSnapshot(
  volumeId: string,
  result: CompletenessResult
): void {
  atomicWrite(path.join(volumeDir(volumeId), "cp1-completeness.json"), result);
}
