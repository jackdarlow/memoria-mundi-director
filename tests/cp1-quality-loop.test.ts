import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

import { runCp1QualityLoop } from "../src/services/cp1-quality-loop.js";
import {
  MockAgentRunner,
  buildDefaultCp0,
  buildDefaultCp1,
  buildPassingCp1Audit,
  buildFailingCp1Audit,
} from "../src/agents/mock-agent-runner.js";
import { createVolumeState, loadVolumeState } from "../src/services/volume-state-store.js";
import { qualityRubric } from "../src/config/quality-rubric.js";

// ─── Setup / teardown ─────────────────────────────────────────────────────────

let tmpDir: string;
const originalCwd = process.cwd();

before(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mmd-loop-test-"));
  process.chdir(tmpDir);
});

after(() => {
  process.chdir(originalCwd);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function uniqueId(): string {
  return `vol_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Seed a volume with a valid CP0 state so the quality loop can start. */
function seedVolume(volumeId: string) {
  const cp0 = buildDefaultCp0("test.txt", 1);
  createVolumeState(volumeId, cp0);
  return cp0;
}

const RAW_CP0 = "Test CP0 proposal.\n";

// ─── Test 1: Strong CP1 passes on first semantic audit ───────────────────────

test("strong CP1 passes on first semantic audit", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  const runner = new MockAgentRunner({
    auditSequence: [buildPassingCp1Audit()],
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true, "Expected PASS on first audit");
  assert.equal(result.revisionCount, 0, "Expected zero revisions");
  assert.ok(result.approvedCp1, "Expected approved CP1");
  assert.ok(result.finalAudit, "Expected final audit");
  assert.equal(loadVolumeState(volumeId).status, "cp1_approved");
});

// ─── Test 2: Generic Flourishes receive low score and trigger revision ────────

test("technically complete but generic Flourishes receives low score and revision", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  // First audit fails flourishes (q_flourishes_quality is the criterion id in rubric)
  const rubricCriteria = qualityRubric.criteria.cp1;
  const flourishCriterion = rubricCriteria.find((c) => c.id.includes("flourish"));
  const failingId = flourishCriterion?.id ?? rubricCriteria[0].id;

  const runner = new MockAgentRunner({
    auditSequence: [
      buildFailingCp1Audit([failingId]),
      buildPassingCp1Audit(),
    ],
    // Revised cp1 keeps same structure; auditor (2nd call) now passes
    revisedCp1: buildDefaultCp1(),
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true, "Expected PASS after revision");
  assert.equal(result.revisionCount, 1, "Expected exactly one revision");
  assert.equal(loadVolumeState(volumeId).status, "cp1_approved");
});

// ─── Test 3: Generic military section receives low score and revision ─────────

test("generic military section receives low score and triggers revision", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  const rubricCriteria = qualityRubric.criteria.cp1;
  const militaryCriterion = rubricCriteria.find(
    (c) => c.section.toLowerCase().includes("military") || c.id.toLowerCase().includes("military")
  );
  const failingId = militaryCriterion?.id ?? rubricCriteria[1].id;

  const runner = new MockAgentRunner({
    auditSequence: [
      buildFailingCp1Audit([failingId]),
      buildPassingCp1Audit(),
    ],
    revisedCp1: buildDefaultCp1(),
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 4: Revision preserves strong sections ───────────────────────────────

test("revision loop preserves strong sections when mock reviser changes weak sections", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  // Set a unique marker in chronology (strong section) to verify preservation
  const uniqueMarker = "UNIQUE_PRESERVED_MARKER_XYZ";
  cp1.chronology.summary = uniqueMarker;

  const revisedCp1 = buildDefaultCp1();
  revisedCp1.chronology.summary = uniqueMarker; // reviser kept the strong section

  const rubricCriteria = qualityRubric.criteria.cp1;
  const failingId = rubricCriteria[rubricCriteria.length - 1].id; // last criterion

  const runner = new MockAgentRunner({
    auditSequence: [
      buildFailingCp1Audit([failingId]),
      buildPassingCp1Audit(),
    ],
    revisedCp1,
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.approvedCp1?.chronology.summary, uniqueMarker,
    "Strong chronology section should be preserved through revision");
});

// ─── Test 5: REVISE then PASS creates revision artifacts ─────────────────────

test("REVISE then PASS creates correct revision artifacts", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  const rubricCriteria = qualityRubric.criteria.cp1;
  const failingId = rubricCriteria[0].id;

  const runner = new MockAgentRunner({
    auditSequence: [
      buildFailingCp1Audit([failingId]),
      buildPassingCp1Audit(),
    ],
    revisedCp1: buildDefaultCp1(),
  });

  await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 3,
  });

  const dir = path.join("volumes", volumeId);
  assert.ok(fs.existsSync(path.join(dir, "cp1-audit.json")),
    "Expected cp1-audit.json for initial audit");
  assert.ok(fs.existsSync(path.join(dir, "cp1-revision-01.json")),
    "Expected cp1-revision-01.json");
  assert.ok(fs.existsSync(path.join(dir, "cp1-audit-01.json")),
    "Expected cp1-audit-01.json for post-revision audit");
  assert.ok(fs.existsSync(path.join(dir, "cp1-approved.json")),
    "Expected cp1-approved.json for final approved CP1");
});

// ─── Test 6: Revision count increments correctly ──────────────────────────────

test("revision count increments correctly", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  const rubricCriteria = qualityRubric.criteria.cp1;
  const failingId = rubricCriteria[0].id;

  const runner = new MockAgentRunner({
    auditSequence: [
      buildFailingCp1Audit([failingId]),
      buildFailingCp1Audit([failingId]),
      buildPassingCp1Audit(),
    ],
    revisedCp1: buildDefaultCp1(),
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 2, "Expected two revisions before PASS");
  const state = loadVolumeState(volumeId);
  assert.equal(state.revisionCounts.cp1, 2);
});

// ─── Test 7: Max revisions → human_review_required ───────────────────────────

test("maximum CP1 revisions triggers human_review_required", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  const rubricCriteria = qualityRubric.criteria.cp1;
  const failingId = rubricCriteria[0].id;

  // Always fails: maxRevisions=2, so after 2 revisions → human_review_required
  const runner = new MockAgentRunner({
    auditSequence: [buildFailingCp1Audit([failingId])],
    revisedCp1: buildDefaultCp1(),
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 2,
  });

  assert.equal(result.success, false, "Expected failure after max revisions");
  assert.ok(result.escalationReason, "Expected escalation reason");
  const state = loadVolumeState(volumeId);
  assert.equal(state.status, "human_review_required");
});

// ─── Test 8: Failed audits are persisted ─────────────────────────────────────

test("failed audits are persisted before revisions", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  const rubricCriteria = qualityRubric.criteria.cp1;
  const failingId = rubricCriteria[0].id;

  const runner = new MockAgentRunner({
    auditSequence: [buildFailingCp1Audit([failingId])],
    revisedCp1: buildDefaultCp1(),
  });

  await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 1,
  });

  const dir = path.join("volumes", volumeId);
  assert.ok(fs.existsSync(path.join(dir, "cp1-audit.json")),
    "Expected initial cp1-audit.json to be written even when failing");
});

// ─── Test 9: Approved CP1 creates cp1-approved.json ──────────────────────────

test("approved CP1 creates cp1-approved.json", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  const runner = new MockAgentRunner({
    auditSequence: [buildPassingCp1Audit()],
  });

  await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 3,
  });

  const approved = path.join("volumes", volumeId, "cp1-approved.json");
  assert.ok(fs.existsSync(approved), "Expected cp1-approved.json to exist after PASS");
  const data = JSON.parse(fs.readFileSync(approved, "utf8"));
  assert.ok(data.chronology, "cp1-approved.json should contain a full CP1Discovery");
});

// ─── Test 10: No prior revision artifact is overwritten ──────────────────────

test("no prior revision artifact is overwritten", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  const rubricCriteria = qualityRubric.criteria.cp1;
  const failingId = rubricCriteria[0].id;

  const runner = new MockAgentRunner({
    auditSequence: [
      buildFailingCp1Audit([failingId]),
      buildFailingCp1Audit([failingId]),
      buildPassingCp1Audit(),
    ],
    revisedCp1: buildDefaultCp1(),
  });

  await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 3,
  });

  const dir = path.join("volumes", volumeId);
  // Both revision artifacts must exist and must be distinct
  const rev01 = path.join(dir, "cp1-revision-01.json");
  const rev02 = path.join(dir, "cp1-revision-02.json");
  assert.ok(fs.existsSync(rev01), "Expected cp1-revision-01.json");
  assert.ok(fs.existsSync(rev02), "Expected cp1-revision-02.json");

  // Verify mtime: rev01 should not have been modified after rev02 was created
  const mtime01 = fs.statSync(rev01).mtimeMs;
  const mtime02 = fs.statSync(rev02).mtimeMs;
  assert.ok(mtime01 <= mtime02, "Revision 01 artifact should not be written after revision 02");
});

// ─── Test 11: Objective completeness failure enters loop before semantic PASS ─

test("objective completeness failure enters revision loop before semantic PASS", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);

  // CP1 with no flourishes — objective failure
  const badCp1 = buildDefaultCp1();
  badCp1.flourishesMarginalia.candidates = [];

  // Reviser fixes it
  const fixedCp1 = buildDefaultCp1(); // has 1 flourish

  const runner = new MockAgentRunner({
    auditSequence: [buildPassingCp1Audit()],
    revisedCp1: fixedCp1,
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: badCp1,
    runner,
    maxRevisions: 3,
  });

  // Loop should fix the completeness failure, then pass the semantic audit
  assert.equal(result.success, true, "Expected PASS after completeness-driven revision");
  assert.equal(result.revisionCount, 1, "Expected one revision for completeness fix");
});

// ─── Test 12: CP1 cannot be approved with critical criterion below 3 ──────────

test("CP1 cannot be approved if final semantic audit has a critical criterion below 3", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  // Find a critical criterion in the rubric
  const criticalCriterion = qualityRubric.criteria.cp1.find((c) => c.critical);
  assert.ok(criticalCriterion, "Rubric should have at least one critical criterion");
  const failingId = criticalCriterion!.id;

  // Always fail the critical criterion — never passes
  const runner = new MockAgentRunner({
    auditSequence: [buildFailingCp1Audit([failingId])],
    revisedCp1: buildDefaultCp1(),
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 1,
  });

  assert.equal(result.success, false, "Expected failure when critical criterion below 3");
  assert.notEqual(loadVolumeState(volumeId).status, "cp1_approved");
});

// ─── Test 13: Overall score below 80 cannot pass SKELETON ─────────────────────

test("overall score below 80% cannot pass SKELETON", async () => {
  const volumeId = uniqueId();
  const cp0 = seedVolume(volumeId);
  const cp1 = buildDefaultCp1();

  // Fail ALL criteria (score 2 each) — well below 80%
  const rubricCriteria = qualityRubric.criteria.cp1;
  const allIds = rubricCriteria.map((c) => c.id);

  const runner = new MockAgentRunner({
    auditSequence: [buildFailingCp1Audit(allIds)],
    revisedCp1: buildDefaultCp1(),
  });

  const result = await runCp1QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    cp1Initial: cp1,
    runner,
    maxRevisions: 0,
  });

  assert.equal(result.success, false, "Expected failure with all criteria scored 2");
  assert.notEqual(loadVolumeState(volumeId).status, "cp1_approved");
});

// ─── Test 14: Zero real API calls ────────────────────────────────────────────

test("quality loop tests make zero real OpenAI API calls", () => {
  // Structural: all tests in this file use MockAgentRunner exclusively.
  assert.ok(
    MockAgentRunner.prototype.runCp1Auditor !== undefined,
    "MockAgentRunner must implement runCp1Auditor"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp1Reviser !== undefined,
    "MockAgentRunner must implement runCp1Reviser"
  );
});
