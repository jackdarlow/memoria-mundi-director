import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

import { runCp4QualityLoop } from "../src/services/cp4-quality-loop.js";
import {
  MockAgentRunner,
  buildDefaultCp0,
  buildDefaultCp1,
  buildDefaultCp2,
  buildDefaultCp3,
  buildDefaultCp4,
  buildPassingCp4Audit,
  buildFailingCp4Audit,
} from "../src/agents/mock-agent-runner.js";
import {
  createVolumeState,
  updateVolumeState,
  loadVolumeState,
} from "../src/services/volume-state-store.js";
import { DEFAULT_RETRY_POLICY } from "../src/config/retry-policy.js";
import type { CP4ResearchMobilization } from "../src/schemas/cp4.js";

// ─── Setup / teardown ─────────────────────────────────────────────────────────

let tmpDir: string;
const originalCwd = process.cwd();

before(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cp4-test-"));
  process.chdir(tmpDir);
});

after(() => {
  process.chdir(originalCwd);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

let counter = 0;
function uniqueId(): string {
  return `test-vol-${++counter}`;
}

const RAW_CP0 = "Synthetic CP0 text for testing.";

function seedCp3Approved(volumeId: string) {
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  const cp2 = buildDefaultCp2();
  const cp3 = buildDefaultCp3();
  createVolumeState(volumeId, cp0);
  updateVolumeState(volumeId, {
    status: "cp3_approved",
    cp1,
    cp2,
    cp3,
  });
  return { cp0, cp1, cp2, cp3 };
}

// ─── Test 1: CP4 cannot run without approved CP3 ─────────────────────────────

test("CP4 cannot run without approved CP3", async () => {
  const volumeId = uniqueId();
  const cp0 = buildDefaultCp0("test.txt", 1);
  createVolumeState(volumeId, cp0);
  updateVolumeState(volumeId, { status: "cp2_approved" });

  const runner = new MockAgentRunner();
  await assert.rejects(
    () =>
      runCp4QualityLoop({
        volumeId,
        rawCp0Text: RAW_CP0,
        cp0Assessment: cp0,
        approvedCp1: buildDefaultCp1(),
        approvedCp2: buildDefaultCp2(),
        approvedCp3: buildDefaultCp3(),
        runner,
      }),
    /CP4 cannot run.*cp2_approved/
  );
});

// ─── Test 2: Strong CP4 passes first semantic audit ───────────────────────────

test("strong CP4 passes first semantic audit", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);
  const runner = new MockAgentRunner({
    cp4AuditSequence: [buildPassingCp4Audit()],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.ok(result.approvedCp4, "Expected approvedCp4");
  assert.equal(result.revisionCount, 0);
  assert.equal(loadVolumeState(volumeId).status, "cp4_approved");
});

// ─── Test 3: Generic dossiers trigger revision ────────────────────────────────

test("generic dossiers trigger revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);
  const cp4 = buildDefaultCp4(cp3);
  const revisedCp4 = buildDefaultCp4(cp3);

  const runner = new MockAgentRunner({
    cp4,
    revisedCp4,
    cp4AuditSequence: [
      buildFailingCp4Audit(["volume_specific_dossiers"]),
      buildPassingCp4Audit(),
    ],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 4: Missing deep-dive packet triggers completeness failure ────────────

test("missing deep-dive packet triggers completeness revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  // Build a CP4 that deliberately has no deepDivePackets
  const badCp4: CP4ResearchMobilization = {
    ...buildDefaultCp4(cp3),
    deepDivePackets: [], // cp3 has 1 deep dive — this is insufficient
  };
  const fixedCp4 = buildDefaultCp4(cp3);

  const runner = new MockAgentRunner({
    cp4: badCp4,
    revisedCp4: fixedCp4,
    cp4AuditSequence: [buildPassingCp4Audit()],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1, "Completeness failure should trigger one revision");
});

// ─── Test 5: Missing average-joe packet triggers completeness failure ──────────

test("missing average-joe packet triggers completeness revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const badCp4: CP4ResearchMobilization = {
    ...buildDefaultCp4(cp3),
    averageJoePackets: [], // cp3 has 1 average joe — this is insufficient
  };
  const fixedCp4 = buildDefaultCp4(cp3);

  const runner = new MockAgentRunner({
    cp4: badCp4,
    revisedCp4: fixedCp4,
    cp4AuditSequence: [buildPassingCp4Audit()],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1, "Completeness failure should trigger one revision");
});

// ─── Test 6: Zero dossiers fails completeness ─────────────────────────────────

test("zero dossiers fails completeness", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const badCp4: CP4ResearchMobilization = {
    ...buildDefaultCp4(cp3),
    dossiers: [],
  };
  const fixedCp4 = buildDefaultCp4(cp3);

  const runner = new MockAgentRunner({
    cp4: badCp4,
    revisedCp4: fixedCp4,
    cp4AuditSequence: [buildPassingCp4Audit()],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1, "zero dossiers should have caused one completeness-driven revision");
  // finalCompleteness is the last check (on the revised cp4 which now has dossiers) — it must be clean.
  assert.ok(result.finalCompleteness.isComplete, "revised cp4 must pass completeness");
});

// ─── Test 7: REVISE then PASS creates correct CP4 revision artifacts ──────────

test("REVISE then PASS creates correct CP4 revision artifacts", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);
  const revisedCp4 = buildDefaultCp4(cp3);

  const runner = new MockAgentRunner({
    revisedCp4,
    cp4AuditSequence: [
      buildFailingCp4Audit(["volume_specific_dossiers"]),
      buildPassingCp4Audit(),
    ],
  });

  await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  const dir = path.join("volumes", volumeId);
  assert.ok(fs.existsSync(path.join(dir, "cp4.json")), "cp4.json snapshot should exist");
  assert.ok(
    fs.existsSync(path.join(dir, "cp4-revision-01.json")),
    "cp4-revision-01.json should exist"
  );
  assert.ok(
    fs.existsSync(path.join(dir, "cp4-approved.json")),
    "cp4-approved.json should exist after PASS"
  );
  assert.ok(fs.existsSync(path.join(dir, "cp4-audit.json")), "cp4-audit.json should exist");
});

// ─── Test 8: CP4 retry maximum is 3 ───────────────────────────────────────────

test("CP4 retry maximum is 3", () => {
  assert.equal(DEFAULT_RETRY_POLICY.cp4, 3);
});

// ─── Test 9: Exceeding maximum CP4 revisions triggers human_review_required ───

test("exceeding maximum CP4 revisions triggers human_review_required", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    cp4AuditSequence: [buildFailingCp4Audit(["volume_specific_dossiers", "claim_verification_specific"])],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
    maxRevisions: 2,
  });

  assert.equal(result.success, false);
  assert.ok(result.escalationReason?.includes("Maximum CP4 revisions"));
  assert.equal(loadVolumeState(volumeId).status, "human_review_required");
});

// ─── Test 10: cp4-approved.json is created only after PASS ───────────────────

test("cp4-approved.json is created only after PASS", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    cp4AuditSequence: [buildFailingCp4Audit(["volume_specific_dossiers"])],
  });

  // Run with 0 max revisions so it fails immediately
  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
    maxRevisions: 0,
  });

  assert.equal(result.success, false);
  const approvedPath = path.join("volumes", volumeId, "cp4-approved.json");
  assert.equal(
    fs.existsSync(approvedPath),
    false,
    "cp4-approved.json must not exist before PASS"
  );
});

// ─── Test 11: Prior CP4 revision artifacts are never overwritten ──────────────

test("prior CP4 revision artifacts are never overwritten", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  // Two revisions, second one passes
  const runner = new MockAgentRunner({
    cp4AuditSequence: [
      buildFailingCp4Audit(["volume_specific_dossiers"]),
      buildFailingCp4Audit(["claim_verification_specific"]),
      buildPassingCp4Audit(),
    ],
  });

  await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
    maxRevisions: 3,
  });

  const dir = path.join("volumes", volumeId);
  assert.ok(fs.existsSync(path.join(dir, "cp4-revision-01.json")), "revision 1 must exist");
  assert.ok(fs.existsSync(path.join(dir, "cp4-revision-02.json")), "revision 2 must exist");
});

// ─── Test 12: Failed audits are persisted before revisions ────────────────────

test("failed audits are persisted before revisions", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    cp4AuditSequence: [
      buildFailingCp4Audit(["volume_specific_dossiers"]),
      buildPassingCp4Audit(),
    ],
  });

  await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  const dir = path.join("volumes", volumeId);
  // First audit (n=0) should exist as cp4-audit.json
  assert.ok(fs.existsSync(path.join(dir, "cp4-audit.json")), "cp4-audit.json must exist");
  // Second audit (n=1) should exist as cp4-audit-01.json
  assert.ok(
    fs.existsSync(path.join(dir, "cp4-audit-01.json")),
    "cp4-audit-01.json must exist after revision"
  );
});

// ─── Test 13: Critical criterion volume_specific_dossiers triggers revision ───

test("critical criterion volume_specific_dossiers triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    revisedCp4: buildDefaultCp4(cp3),
    cp4AuditSequence: [
      buildFailingCp4Audit(["volume_specific_dossiers"]),
      buildPassingCp4Audit(),
    ],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
  const firstAudit = JSON.parse(
    fs.readFileSync(path.join("volumes", volumeId, "cp4-audit.json"), "utf8")
  );
  assert.equal(firstAudit.passed, false);
  assert.ok(
    firstAudit.criticalFailures.includes("volume_specific_dossiers"),
    "volume_specific_dossiers must be a critical failure"
  );
});

// ─── Test 14: Critical criterion primary_source_acquisition_specificity ────────

test("primary_source_acquisition_specificity failure triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    revisedCp4: buildDefaultCp4(cp3),
    cp4AuditSequence: [
      buildFailingCp4Audit(["primary_source_acquisition_specificity"]),
      buildPassingCp4Audit(),
    ],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 15: Cross-checkpoint criterion cp3_deep_dives_mobilized_in_cp4 ──────

test("cp3_deep_dives_mobilized_in_cp4 failure triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    revisedCp4: buildDefaultCp4(cp3),
    cp4AuditSequence: [
      buildFailingCp4Audit(["cp3_deep_dives_mobilized_in_cp4"]),
      buildPassingCp4Audit(),
    ],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
  const firstAudit = JSON.parse(
    fs.readFileSync(path.join("volumes", volumeId, "cp4-audit.json"), "utf8")
  );
  assert.ok(
    firstAudit.criticalFailures.includes("cp3_deep_dives_mobilized_in_cp4"),
    "cp3_deep_dives_mobilized_in_cp4 is a critical cross-checkpoint criterion"
  );
});

// ─── Test 16: Cross-checkpoint criterion cp3_average_joe_mobilized_in_cp4 ─────

test("cp3_average_joe_mobilized_in_cp4 failure triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    revisedCp4: buildDefaultCp4(cp3),
    cp4AuditSequence: [
      buildFailingCp4Audit(["cp3_average_joe_mobilized_in_cp4"]),
      buildPassingCp4Audit(),
    ],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 17: Non-critical cross-checkpoint criterion triggers revision ────────

test("non-critical cross-checkpoint criterion cp3_historiographical_trials_mobilized_in_cp4 causes revision when failing", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    revisedCp4: buildDefaultCp4(cp3),
    cp4AuditSequence: [
      buildFailingCp4Audit(["cp3_historiographical_trials_mobilized_in_cp4"]),
      buildPassingCp4Audit(),
    ],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
  // Non-critical — should NOT appear in criticalFailures
  const firstAudit = JSON.parse(
    fs.readFileSync(path.join("volumes", volumeId, "cp4-audit.json"), "utf8")
  );
  assert.equal(
    firstAudit.criticalFailures.includes("cp3_historiographical_trials_mobilized_in_cp4"),
    false,
    "cp3_historiographical_trials_mobilized_in_cp4 is non-critical and should not be in criticalFailures"
  );
});

// ─── Test 18: Revision count increments correctly ─────────────────────────────

test("revision count increments correctly", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    cp4AuditSequence: [
      buildFailingCp4Audit(["volume_specific_dossiers"]),
      buildFailingCp4Audit(["claim_verification_specific"]),
      buildPassingCp4Audit(),
    ],
  });

  const result = await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 2);
  assert.equal(loadVolumeState(volumeId).revisionCounts.cp4, 2);
});

// ─── Test 19: buildDefaultCp4 produces deep-dive packets matching CP3 ─────────

test("buildDefaultCp4 produces deep-dive packets matching frozen CP3 deep dives", () => {
  const cp3 = buildDefaultCp3();
  const cp4 = buildDefaultCp4(cp3);

  assert.equal(
    cp4.deepDivePackets.length,
    cp3.deepDives.length,
    "deepDivePackets count must match frozen deep dives"
  );
  for (let i = 0; i < cp3.deepDives.length; i++) {
    assert.equal(
      cp4.deepDivePackets[i].subject,
      cp3.deepDives[i].title,
      `deepDivePackets[${i}].subject must match deepDives[${i}].title`
    );
  }
});

// ─── Test 20: buildDefaultCp4 produces average-joe packets matching CP3 ───────

test("buildDefaultCp4 produces average-joe packets matching frozen CP3 opportunities", () => {
  const cp3 = buildDefaultCp3();
  const cp4 = buildDefaultCp4(cp3);

  assert.equal(
    cp4.averageJoePackets.length,
    cp3.averageJoeOpportunities.length,
    "averageJoePackets count must match frozen Average Joe opportunities"
  );
  for (let i = 0; i < cp3.averageJoeOpportunities.length; i++) {
    assert.equal(
      cp4.averageJoePackets[i].subject,
      cp3.averageJoeOpportunities[i].title,
      `averageJoePackets[${i}].subject must match averageJoeOpportunities[${i}].title`
    );
  }
});

// ─── Test 21: Status transitions correctly through cp4_approved ───────────────

test("status transitions correctly through cp4_in_progress to cp4_approved", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3 } = seedCp3Approved(volumeId);

  const runner = new MockAgentRunner({
    cp4AuditSequence: [buildPassingCp4Audit()],
  });

  assert.equal(loadVolumeState(volumeId).status, "cp3_approved");

  await runCp4QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    approvedCp3: cp3,
    runner,
  });

  assert.equal(loadVolumeState(volumeId).status, "cp4_approved");
});

// ─── Test 22: all CP4 quality loop tests make zero real OpenAI API calls ──────

test("all CP4 quality loop tests make zero real OpenAI API calls", () => {
  assert.equal(
    process.env["OPENAI_API_KEY"],
    undefined,
    "OPENAI_API_KEY must not be set in the test environment"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp4Mobilizer !== undefined,
    "MockAgentRunner must implement runCp4Mobilizer"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp4Auditor !== undefined,
    "MockAgentRunner must implement runCp4Auditor"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp4Reviser !== undefined,
    "MockAgentRunner must implement runCp4Reviser"
  );
});
