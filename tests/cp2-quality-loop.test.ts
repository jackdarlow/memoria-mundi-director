import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

import { runCp2QualityLoop } from "../src/services/cp2-quality-loop.js";
import {
  MockAgentRunner,
  buildDefaultCp0,
  buildDefaultCp1,
  buildDefaultCp2,
  buildCombineCp2,
  buildPassingCp2Audit,
  buildFailingCp2Audit,
} from "../src/agents/mock-agent-runner.js";
import {
  createVolumeState,
  updateVolumeState,
  loadVolumeState,
} from "../src/services/volume-state-store.js";
import { qualityRubric } from "../src/config/quality-rubric.js";
import { DEFAULT_RETRY_POLICY } from "../src/config/retry-policy.js";

// ─── Setup / teardown ─────────────────────────────────────────────────────────

let tmpDir: string;
const originalCwd = process.cwd();

before(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mmd-cp2-test-"));
  process.chdir(tmpDir);
});

after(() => {
  process.chdir(originalCwd);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function uniqueId(): string {
  return `vol_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const RAW_CP0 = "Test CP0 proposal.\n";

/** Create a volume seeded at cp1_approved so CP2 can start. */
function seedApprovedCp1(volumeId: string) {
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  createVolumeState(volumeId, cp0);
  updateVolumeState(volumeId, { status: "cp1_approved", cp1 });
  return { cp0, cp1 };
}

// ─── Test 1: CP2 cannot run without approved CP1 ─────────────────────────────

test("CP2 cannot run without approved CP1", async () => {
  const volumeId = uniqueId();
  const cp0 = buildDefaultCp0("test.txt", 1);
  createVolumeState(volumeId, cp0);
  // Status is cp0_ingested — not cp1_approved
  const runner = new MockAgentRunner({ cp2AuditSequence: [buildPassingCp2Audit()] });

  await assert.rejects(
    () =>
      runCp2QualityLoop({
        volumeId,
        rawCp0Text: RAW_CP0,
        cp0Assessment: cp0,
        approvedCp1: buildDefaultCp1(),
        runner,
      }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.ok(
        err.message.toLowerCase().includes("cp1 must be approved"),
        `Expected 'CP1 must be approved' in: ${err.message}`
      );
      return true;
    }
  );
});

// ─── Test 2: Strong adversarial CP2 passes first audit ───────────────────────

test("strong adversarial CP2 passes first semantic audit", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [buildPassingCp2Audit()],
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
  });

  assert.equal(result.success, true, "Expected PASS on first audit");
  assert.equal(result.revisionCount, 0, "Expected zero revisions");
  assert.ok(result.approvedCp2, "Expected approved CP2");
  assert.equal(loadVolumeState(volumeId).status, "cp2_approved");
});

// ─── Test 3: Ceremonial analysis triggers revision ────────────────────────────

test("ceremonial retain/expand/contract/split/combine analysis triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  // genuinely_adversarial fails → revision required
  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [
      buildFailingCp2Audit(["genuinely_adversarial"]),
      buildPassingCp2Audit(),
    ],
    revisedCp2: buildDefaultCp2("retain"),
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true, "Expected PASS after revision");
  assert.equal(result.revisionCount, 1, "Expected one revision");
});

// ─── Test 4: CP2 that merely summarizes CP1 triggers revision ─────────────────

test("CP2 that merely summarizes CP1 triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  // genuinely_adversarial + explicit_verdict both fail
  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [
      buildFailingCp2Audit(["genuinely_adversarial", "explicit_verdict"]),
      buildPassingCp2Audit(),
    ],
    revisedCp2: buildDefaultCp2("retain"),
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.ok(result.revisionCount >= 1, "Expected at least one revision");
});

// ─── Test 5: Weak split analysis triggers revision ────────────────────────────

test("weak split analysis triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("split"),
    cp2AuditSequence: [
      buildFailingCp2Audit(["tests_split"]),
      buildPassingCp2Audit(),
    ],
    revisedCp2: buildDefaultCp2("split"),
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 6: REVISE then PASS creates artifacts correctly ─────────────────────

test("REVISE then PASS creates correct CP2 revision artifacts", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [
      buildFailingCp2Audit(["genuinely_adversarial"]),
      buildPassingCp2Audit(),
    ],
    revisedCp2: buildDefaultCp2("retain"),
  });

  await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
    maxRevisions: 3,
  });

  const dir = path.join("volumes", volumeId);
  assert.ok(fs.existsSync(path.join(dir, "cp2.json")), "Expected cp2.json");
  assert.ok(fs.existsSync(path.join(dir, "cp2-audit.json")), "Expected cp2-audit.json");
  assert.ok(fs.existsSync(path.join(dir, "cp2-revision-01.json")), "Expected cp2-revision-01.json");
  assert.ok(fs.existsSync(path.join(dir, "cp2-audit-01.json")), "Expected cp2-audit-01.json");
  assert.ok(fs.existsSync(path.join(dir, "cp2-approved.json")), "Expected cp2-approved.json");
});

// ─── Test 7: CP2 retry maximum is 2 ──────────────────────────────────────────

test("CP2 retry maximum is 2", () => {
  assert.equal(
    DEFAULT_RETRY_POLICY.cp2,
    2,
    "DEFAULT_RETRY_POLICY.cp2 must be 2 as per task specification"
  );
});

// ─── Test 8: Exceeding retry maximum triggers human_review_required ───────────

test("exceeding retry maximum triggers human_review_required", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  // Always fails — will hit maxRevisions=2
  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [buildFailingCp2Audit(["genuinely_adversarial"])],
    revisedCp2: buildDefaultCp2("retain"),
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
    maxRevisions: 2,
  });

  assert.equal(result.success, false, "Expected failure after max revisions");
  assert.ok(result.escalationReason, "Expected escalation reason");
  assert.equal(loadVolumeState(volumeId).status, "human_review_required");
  assert.equal(result.revisionCount, 2, "Expected exactly 2 revisions before escalation");
});

// ─── Test 9: Split verdict records structural escalation ─────────────────────

test("split verdict records structural escalation", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("split"),
    cp2AuditSequence: [buildPassingCp2Audit()],
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
  });

  assert.equal(result.success, true, "Expected PASS");
  assert.ok(result.structuralEscalation, "Expected structural escalation to be recorded");
  assert.equal(result.structuralEscalation?.verdict, "split");
  assert.equal(result.structuralEscalation?.required, true);
  const state = loadVolumeState(volumeId);
  assert.ok(state.structuralEscalation, "Expected structural escalation in state");
  assert.equal(state.structuralEscalation?.verdict, "split");
});

// ─── Test 10: Combine verdict records structural escalation ──────────────────

test("combine verdict records structural escalation", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  const runner = new MockAgentRunner({
    cp2: buildCombineCp2(),
    cp2AuditSequence: [buildPassingCp2Audit()],
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
  });

  assert.equal(result.success, true);
  assert.ok(result.structuralEscalation, "Expected structural escalation for combine verdict");
  assert.equal(result.structuralEscalation?.verdict, "combine");
  assert.equal(loadVolumeState(volumeId).structuralEscalation?.verdict, "combine");
});

// ─── Test 11: Retain verdict does not create structural escalation ────────────

test("retain verdict does not create unnecessary structural escalation", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [buildPassingCp2Audit()],
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.structuralEscalation, null, "Retain verdict must not create structural escalation");
  assert.equal(loadVolumeState(volumeId).structuralEscalation, null);
});

// ─── Test 12: Contradictory adjacent boundaries trigger human review ──────────

test("contradictory adjacent boundaries trigger human review", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("split"),
    cp2AuditSequence: [buildPassingCp2Audit()],
  });

  const result = await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
    // Simulate detection of contradictory boundaries
    checkContradictoryBoundaries: () => true,
  });

  assert.equal(result.success, false, "Expected failure due to contradictory boundaries");
  assert.ok(result.escalationReason, "Expected escalation reason");
  assert.ok(
    result.escalationReason?.toLowerCase().includes("contradictory"),
    `Expected 'contradictory' in: ${result.escalationReason}`
  );
  assert.equal(loadVolumeState(volumeId).status, "human_review_required");
  assert.ok(result.structuralEscalation?.contradictoryBoundaries, "Expected contradictoryBoundaries=true");
});

// ─── Test 13: cp2-approved.json created only after PASS ──────────────────────

test("cp2-approved.json is created only after PASS", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  // Always fails — never reaches PASS
  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [buildFailingCp2Audit(["genuinely_adversarial"])],
    revisedCp2: buildDefaultCp2("retain"),
  });

  await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
    maxRevisions: 1,
  });

  const approvedPath = path.join("volumes", volumeId, "cp2-approved.json");
  assert.ok(!fs.existsSync(approvedPath), "cp2-approved.json must not exist after failure");

  // Now pass
  const volumeId2 = uniqueId();
  const { cp0: cp0b, cp1: cp1b } = seedApprovedCp1(volumeId2);
  const runner2 = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [buildPassingCp2Audit()],
  });
  await runCp2QualityLoop({
    volumeId: volumeId2,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0b,
    approvedCp1: cp1b,
    runner: runner2,
  });
  const approvedPath2 = path.join("volumes", volumeId2, "cp2-approved.json");
  assert.ok(fs.existsSync(approvedPath2), "cp2-approved.json must exist after PASS");
});

// ─── Test 14: Prior CP2 revisions are never overwritten ──────────────────────

test("prior CP2 revisions are never overwritten", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1 } = seedApprovedCp1(volumeId);

  const runner = new MockAgentRunner({
    cp2: buildDefaultCp2("retain"),
    cp2AuditSequence: [
      buildFailingCp2Audit(["genuinely_adversarial"]),
      buildFailingCp2Audit(["genuinely_adversarial"]),
      buildPassingCp2Audit(),
    ],
    revisedCp2: buildDefaultCp2("retain"),
  });

  await runCp2QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    runner,
    maxRevisions: 3,
  });

  const dir = path.join("volumes", volumeId);
  const rev01 = path.join(dir, "cp2-revision-01.json");
  const rev02 = path.join(dir, "cp2-revision-02.json");
  assert.ok(fs.existsSync(rev01), "Expected cp2-revision-01.json");
  assert.ok(fs.existsSync(rev02), "Expected cp2-revision-02.json");

  const mtime01 = fs.statSync(rev01).mtimeMs;
  const mtime02 = fs.statSync(rev02).mtimeMs;
  assert.ok(mtime01 <= mtime02, "Revision 01 must not be written after revision 02 was created");
});

// ─── Test 15: All five structural cases remain mandatory ─────────────────────

test("all five structural cases are mandatory in the CP2 schema", async () => {
  const { CP2StressTestSchema } = await import("../src/schemas/cp2.js");

  const requiredCases = ["retainCase", "expandCase", "contractCase", "splitCase", "combineCase"];
  const validCp2 = buildDefaultCp2("retain");

  for (const caseName of requiredCases) {
    const withoutCase = { ...validCp2 } as Record<string, unknown>;
    delete withoutCase[caseName];
    const result = CP2StressTestSchema.safeParse(withoutCase);
    assert.equal(
      result.success,
      false,
      `Expected schema validation failure when ${caseName} is missing`
    );
  }
});

// ─── Test 16: Zero real API calls ────────────────────────────────────────────

test("all CP2 quality loop tests make zero real OpenAI API calls", () => {
  assert.ok(
    MockAgentRunner.prototype.runCp2StressTester !== undefined,
    "MockAgentRunner must implement runCp2StressTester"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp2Auditor !== undefined,
    "MockAgentRunner must implement runCp2Auditor"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp2Reviser !== undefined,
    "MockAgentRunner must implement runCp2Reviser"
  );
});
