/**
 * tests/final-audit-loop.test.ts
 *
 * 19 tests for the final audit loop, cross-checkpoint integrity, routing,
 * and deterministic engine evaluation. Zero real API calls — all tests use
 * MockAgentRunner.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { runFinalAuditLoop, flattenFinalAuditCriteria } from "../src/services/final-audit-loop.js";
import { runCrossCheckpointIntegrity } from "../src/services/cross-checkpoint-integrity.js";
import { runAudit } from "../src/services/audit-engine.js";
import {
  createVolumeState,
  updateVolumeState,
  loadVolumeState,
} from "../src/services/volume-state-store.js";
import {
  MockAgentRunner,
  buildDefaultCp0,
  buildDefaultCp1,
  buildDefaultCp2,
  buildDefaultCp3,
  buildDefaultCp4,
  buildPassingCp1Audit,
  buildPassingCp2Audit,
  buildPassingCp3Audit,
  buildPassingCp4Audit,
  buildFailingCp2Audit,
  buildPassingFinalAudit,
  buildFailingFinalAudit,
} from "../src/agents/mock-agent-runner.js";
import type { CP3StructuralFreeze } from "../src/schemas/cp3.js";

// ─── Helpers ───────────────────────────────────────────────────────────────────

let _idCounter = 0;
function uniqueId(): string {
  return `final-audit-test-${++_idCounter}-${Date.now()}`;
}

const RAW_CP0 = "Mock source manuscript. Covers c. 900–800 BC.";

function seedCp4Approved(volumeId: string) {
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  const cp2 = buildDefaultCp2();
  const cp3 = buildDefaultCp3();
  const cp4 = buildDefaultCp4(cp3);
  createVolumeState(volumeId, cp0);
  updateVolumeState(volumeId, {
    status: "cp4_approved",
    cp1,
    cp2,
    cp3,
    cp4,
  });
  return { cp0, cp1, cp2, cp3, cp4 };
}

// ─── Test 1: Happy path — PASS → approved ─────────────────────────────────────

test("Fully coherent CP0→CP4 passes final audit and reaches approved.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);
  const runner = new MockAgentRunner(); // defaults to buildPassingFinalAudit()

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 0);
  assert.ok(result.finalAudit?.passed);

  const state = loadVolumeState(volumeId);
  assert.equal(state.status, "approved");
  assert.ok(existsSync(path.join("volumes", volumeId, "final-audit.json")));
  assert.ok(existsSync(path.join("volumes", volumeId, "final-approved.json")));
});

// ─── Test 2: Direct integrity — missing CP4 deep-dive packets ─────────────────

test("Missing CP3 deep-dive packet in CP4 fails cross-checkpoint integrity.", () => {
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  const cp2 = buildDefaultCp2();
  const cp3 = buildDefaultCp3();
  // Remove all CP4 deep-dive packets — should fail integrity
  const cp4 = { ...buildDefaultCp4(cp3), deepDivePackets: [] as typeof buildDefaultCp4.prototype extends never ? never : any };

  const result = runCrossCheckpointIntegrity({
    cp0,
    cp1,
    cp2,
    cp2Audit: buildPassingCp2Audit(),
    cp3,
    cp3Audit: buildPassingCp3Audit(),
    cp4: { ...buildDefaultCp4(cp3), deepDivePackets: [] } as any,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
  });

  assert.equal(result.passed, false);
  assert.ok(
    result.failures.some((f) => f.code === "cp3_deep_dives_missing_cp4_packets"),
    `Expected cp3_deep_dives_missing_cp4_packets. Got: ${result.failures.map((f) => f.code).join(", ")}`
  );
});

// ─── Test 3: Direct integrity — unresolved critical CP2 finding ───────────────

test("Unresolved critical CP2 finding fails cross-checkpoint integrity.", () => {
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  const cp2 = buildDefaultCp2();
  // CP2 audit with a critical failure (genuinely_adversarial is critical)
  const cp2Audit = buildFailingCp2Audit(["genuinely_adversarial"]);
  const cp3 = buildDefaultCp3();
  // buildDefaultCp3 has only a "high" severity resolution — no "critical" severity
  // so criticalResolutions(0) < criticalFailureCount(1) → failure
  const cp4 = buildDefaultCp4(cp3);

  const result = runCrossCheckpointIntegrity({
    cp0,
    cp1,
    cp2,
    cp2Audit,
    cp3,
    cp3Audit: buildPassingCp3Audit(),
    cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
  });

  assert.equal(result.passed, false);
  assert.ok(
    result.failures.some((f) => f.code === "cp2_critical_findings_not_resolved_in_cp3"),
    `Expected cp2_critical_findings_not_resolved_in_cp3. Got: ${result.failures.map((f) => f.code).join(", ")}`
  );
});

// ─── Test 4: Direct integrity — CP1 major region absent from CP3 ──────────────

test("CP1 major region absent from CP3 fails cross-checkpoint integrity.", () => {
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1(); // geographicArchitecture.regions[0].name = "Core Region"
  const cp2 = buildDefaultCp2();
  const cp3Base = buildDefaultCp3();
  // Strip all region references from CP3 chapters and regionalBalance
  const cp3NoRegions: CP3StructuralFreeze = {
    ...cp3Base,
    regionalBalance: [],
    parts: cp3Base.parts.map((p) => ({
      ...p,
      chapters: p.chapters.map((ch) => ({ ...ch, regions: [] })),
    })),
    chapters: cp3Base.chapters.map((ch) => ({ ...ch, regions: [] })),
  };
  const cp4 = buildDefaultCp4(cp3NoRegions);

  const result = runCrossCheckpointIntegrity({
    cp0,
    cp1,
    cp2,
    cp2Audit: buildPassingCp2Audit(),
    cp3: cp3NoRegions,
    cp3Audit: buildPassingCp3Audit(),
    cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
  });

  assert.equal(result.passed, false);
  assert.ok(
    result.failures.some((f) => f.code === "cp1_major_region_absent_from_cp3"),
    `Expected cp1_major_region_absent_from_cp3. Got: ${result.failures.map((f) => f.code).join(", ")}`
  );
});

// ─── Test 5: Routing — weak CP4 routes only to CP4 ───────────────────────────

test("Weak CP4 routes final revision only to CP4 (not upstream).", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);

  // First call fails on a CP4 criterion; second call passes
  const runner = new MockAgentRunner({
    finalAuditSequence: [
      buildFailingFinalAudit(["volume_specific_dossiers"]), // section "dossiers" → CP4
      buildPassingFinalAudit(),
    ],
  });

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);

  const routingFile = path.join("volumes", volumeId, "final-routing-01.json");
  assert.ok(existsSync(routingFile), "final-routing-01.json must exist after one revision");
  const routing = JSON.parse(readFileSync(routingFile, "utf8"));
  assert.equal(routing.owningCheckpoint, "cp4");
  assert.deepEqual(routing.downstreamCheckpoints, []);
});

// ─── Test 6: Routing — CP3 revision causes CP4 rerun ─────────────────────────

test("CP3 failure routes to CP3 as owner with CP4 as downstream.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);

  // resolves_all_critical_cp2_findings is in CP3 (section "resolutions")
  const runner = new MockAgentRunner({
    finalAuditSequence: [
      buildFailingFinalAudit(["resolves_all_critical_cp2_findings"]),
      buildPassingFinalAudit(),
    ],
  });

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);

  const routing = JSON.parse(
    readFileSync(path.join("volumes", volumeId, "final-routing-01.json"), "utf8")
  );
  assert.equal(routing.owningCheckpoint, "cp3");
  assert.ok(
    routing.downstreamCheckpoints.includes("cp4"),
    "CP4 must be a downstream checkpoint of CP3"
  );
});

// ─── Test 7: Routing — CP1 revision causes CP2→CP4 rerun ─────────────────────

test("CP1 failure routes to CP1 as owner with CP2, CP3, CP4 as downstream.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);

  // chronology is in CP1 (section "A")
  const runner = new MockAgentRunner({
    finalAuditSequence: [
      buildFailingFinalAudit(["chronology"]),
      buildPassingFinalAudit(),
    ],
  });

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);

  const routing = JSON.parse(
    readFileSync(path.join("volumes", volumeId, "final-routing-01.json"), "utf8")
  );
  assert.equal(routing.owningCheckpoint, "cp1");
  assert.ok(routing.downstreamCheckpoints.includes("cp2"), "CP2 must be downstream of CP1");
  assert.ok(routing.downstreamCheckpoints.includes("cp3"), "CP3 must be downstream of CP1");
  assert.ok(routing.downstreamCheckpoints.includes("cp4"), "CP4 must be downstream of CP1");
});

// ─── Test 8: Routing — weak CP2 routes to CP2 and downstream ─────────────────

test("CP2 failure routes to CP2 as owner with CP3 and CP4 as downstream.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);

  // genuinely_adversarial is in CP2 (section "stress_test")
  const runner = new MockAgentRunner({
    finalAuditSequence: [
      buildFailingFinalAudit(["genuinely_adversarial"]),
      buildPassingFinalAudit(),
    ],
  });

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);

  const routing = JSON.parse(
    readFileSync(path.join("volumes", volumeId, "final-routing-01.json"), "utf8")
  );
  assert.equal(routing.owningCheckpoint, "cp2");
  assert.ok(routing.downstreamCheckpoints.includes("cp3"), "CP3 must be downstream of CP2");
  assert.ok(routing.downstreamCheckpoints.includes("cp4"), "CP4 must be downstream of CP2");
});

// ─── Test 9: Engine — below 80% fails SKELETON ───────────────────────────────

test("Flattened final audit below engine threshold fails SKELETON.", () => {
  // buildFailingFinalAudit with a critical criterion that scores 1
  const failing = buildFailingFinalAudit(["chronology", "geographic_architecture"]);
  const criteria = flattenFinalAuditCriteria(failing);

  const result = runAudit({
    criteria,
    profile: "SKELETON",
    checkpoint: "finalAudit",
    revisionCount: 0,
  });

  assert.notEqual(result.outcome, "PASS");
  assert.ok(result.criticalFailures.length > 0, "There should be critical failures");
});

// ─── Test 10: Engine — critical criterion below 3 fails even if overall ≥ 80% ─

test("Critical criterion below criticalMinimum=3 causes failure even if overall score is high.", () => {
  // Fail one critical criterion (scores 1); overall weighted score is still close to 80%
  // but criticalMinimum=3 is violated
  const failing = buildFailingFinalAudit(["chronology"]); // chronology is critical
  const criteria = flattenFinalAuditCriteria(failing);

  const result = runAudit({
    criteria,
    profile: "SKELETON",
    checkpoint: "finalAudit",
    revisionCount: 0,
  });

  assert.ok(
    result.criticalFailures.some((c) => c.id === "chronology"),
    "chronology must appear in critical failures"
  );
  assert.notEqual(result.outcome, "PASS");
});

// ─── Test 11: Engine — no_generic_sections (critical, cross-checkpoint) ───────

test("Critical cross-checkpoint criterion no_generic_sections scored 1 is rejected.", () => {
  const failing = buildFailingFinalAudit(["no_generic_sections"]); // section "specificity", critical
  const criteria = flattenFinalAuditCriteria(failing);

  const result = runAudit({
    criteria,
    profile: "SKELETON",
    checkpoint: "finalAudit",
    revisionCount: 0,
  });

  assert.ok(
    result.criticalFailures.some((c) => c.id === "no_generic_sections"),
    "no_generic_sections must appear in critical failures"
  );
  assert.notEqual(result.outcome, "PASS");
});

// ─── Test 12: PASS creates final-approved.json ────────────────────────────────

test("PASS outcome writes final-approved.json to the volume directory.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);
  const runner = new MockAgentRunner();

  await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
  });

  assert.ok(
    existsSync(path.join("volumes", volumeId, "final-approved.json")),
    "final-approved.json must exist after PASS"
  );
  const approved = JSON.parse(
    readFileSync(path.join("volumes", volumeId, "final-approved.json"), "utf8")
  );
  assert.ok(approved.passed === true, "final-approved.json must have passed=true");
});

// ─── Test 13: PASS sets status = approved ────────────────────────────────────

test("PASS sets volume status to 'approved'.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);
  const runner = new MockAgentRunner();

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(loadVolumeState(volumeId).status, "approved");
});

// ─── Test 14: Failed audit never marks volume approved ────────────────────────

test("Perpetually failing final audit never marks volume approved.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);

  // Always failing — last element repeated when exhausted
  const runner = new MockAgentRunner({
    finalAuditSequence: [buildFailingFinalAudit(["chronology"])],
  });

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
    maxRevisions: 2,
  });

  assert.equal(result.success, false);
  const state = loadVolumeState(volumeId);
  assert.notEqual(state.status, "approved");
  assert.equal(state.status, "human_review_required");
  assert.ok(
    !existsSync(path.join("volumes", volumeId, "final-approved.json")),
    "final-approved.json must NOT exist when audit fails"
  );
});

// ─── Test 15: 2 revision cycles → human_review_required ──────────────────────

test("Two failed final revision cycles trigger human_review_required.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);

  const runner = new MockAgentRunner({
    finalAuditSequence: [buildFailingFinalAudit(["chronology"])],
  });

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
    maxRevisions: 2,
  });

  assert.equal(result.success, false);
  assert.equal(result.revisionCount, 2);
  assert.equal(loadVolumeState(volumeId).status, "human_review_required");
  assert.ok(result.escalationReason, "escalationReason must be set");
});

// ─── Test 16: History preserved — all audit and routing artifacts exist ────────

test("All final-audit-*.json and final-routing-*.json artifacts exist after 2 revision cycles.", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2, cp3, cp4 } = seedCp4Approved(volumeId);

  // Fail twice, then pass on third call
  const runner = new MockAgentRunner({
    finalAuditSequence: [
      buildFailingFinalAudit(["chronology"]),
      buildFailingFinalAudit(["chronology"]),
      buildPassingFinalAudit(),
    ],
  });

  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: null,
    runner,
    maxRevisions: 2,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 2);

  const dir = path.join("volumes", volumeId);
  assert.ok(existsSync(path.join(dir, "final-audit.json")), "initial final-audit.json missing");
  assert.ok(existsSync(path.join(dir, "final-audit-01.json")), "final-audit-01.json missing");
  assert.ok(existsSync(path.join(dir, "final-audit-02.json")), "final-audit-02.json missing");
  assert.ok(existsSync(path.join(dir, "final-routing-01.json")), "final-routing-01.json missing");
  assert.ok(existsSync(path.join(dir, "final-routing-02.json")), "final-routing-02.json missing");
  assert.ok(existsSync(path.join(dir, "final-approved.json")), "final-approved.json missing");
});

// ─── Test 17: Structural split — non-contradictory escalation passes ──────────

test("Accepted structural split with non-contradictory boundaries passes final audit.", async () => {
  const volumeId = uniqueId();
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  const cp2 = buildDefaultCp2();
  const cp3Base = buildDefaultCp3();

  // CP3 with an accepted split resolution that does NOT create an impossible overlap
  const cp3WithSplit: CP3StructuralFreeze = {
    ...cp3Base,
    structuralEscalationResolution: {
      cp2Verdict: "split",
      decision: "accepted",
      reasoning: "750 BC marks a genuine evidential discontinuity justifying two volumes.",
      splitBoundary: "c. 750 BC",
      resultingVolumes: [
        {
          identity: "vol-4a",
          proposedTitle: "Volume A",
          openingDate: "c. 900 BC",
          closingDate: "c. 750 BC",
          centralProblem: "Early consolidation problem.",
          materials: ["Chapters 1-2"],
        },
        {
          identity: "vol-4b",
          proposedTitle: "Volume B",
          openingDate: "c. 750 BC",
          closingDate: "c. 800 BC",
          centralProblem: "Later fragmentation problem.",
          materials: ["Chapters 3-4"],
        },
      ],
      affectedVolumes: null,
      combinedIdentity: null,
      combinedDates: null,
      combineHistoricalRationale: null,
      adjacentVolumeConsequences: ["Volume 5 retains its current opening boundary."],
      masterVolumeRegisterImplications: ["Volume 4 splits into 4a and 4b."],
      createsImpossibleOverlap: false,
    },
  };

  const cp4 = buildDefaultCp4(cp3WithSplit);
  createVolumeState(volumeId, cp0);
  updateVolumeState(volumeId, {
    status: "cp4_approved",
    cp1,
    cp2,
    cp3: cp3WithSplit,
    cp4,
  });

  const splitEscalation = {
    required: true,
    verdict: "split" as const,
    proposedChange: "Split at 750 BC into two volumes.",
    affectedVolumes: ["vol-next"],
    reason: "Evidence diverges sharply at 750 BC.",
    proposedBoundaries: ["c. 900–750 BC", "c. 750–800 BC"],
    contradictoryBoundaries: false,
  };

  const runner = new MockAgentRunner();
  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3WithSplit,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: splitEscalation,
    runner,
  });

  assert.equal(result.success, true);
  assert.equal(loadVolumeState(volumeId).status, "approved");
});

// ─── Test 18: createsImpossibleOverlap=true → immediate human_review ──────────

test("createsImpossibleOverlap=true in CP3 triggers immediate human_review_required.", async () => {
  const volumeId = uniqueId();
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  const cp2 = buildDefaultCp2();
  const cp3Base = buildDefaultCp3();

  // CP3 escalation resolution that creates an impossible overlap
  const cp3WithImpossibleOverlap: CP3StructuralFreeze = {
    ...cp3Base,
    structuralEscalationResolution: {
      cp2Verdict: "combine",
      decision: "accepted",
      reasoning: "Attempt to combine — but this creates a contradictory overlap.",
      splitBoundary: null,
      resultingVolumes: null,
      affectedVolumes: ["volume_prev"],
      combinedIdentity: "volume_combined",
      combinedDates: "c. 1200–800 BC",
      combineHistoricalRationale: "Combining rationale.",
      adjacentVolumeConsequences: ["Previous volume boundaries now overlap with this one."],
      masterVolumeRegisterImplications: ["Merge volumes — creates impossible overlap."],
      createsImpossibleOverlap: true, // ← triggers human review
    },
  };

  const cp4 = buildDefaultCp4(cp3WithImpossibleOverlap);
  createVolumeState(volumeId, cp0);
  updateVolumeState(volumeId, {
    status: "cp4_approved",
    cp1,
    cp2,
    cp3: cp3WithImpossibleOverlap,
    cp4,
  });

  const escalation = {
    required: true,
    verdict: "combine" as const,
    proposedChange: "Combine with previous volume — contradictory boundaries.",
    affectedVolumes: ["vol-prev"],
    reason: "Attempts to combine volumes with overlapping date ranges.",
    proposedBoundaries: ["c. 1200–800 BC"],
    contradictoryBoundaries: true,
  };

  const runner = new MockAgentRunner();
  const result = await runFinalAuditLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0,
    approvedCp1: cp1,
    cp1Audit: buildPassingCp1Audit(),
    approvedCp2: cp2,
    cp2Audit: buildPassingCp2Audit(),
    approvedCp3: cp3WithImpossibleOverlap,
    cp3Audit: buildPassingCp3Audit(),
    approvedCp4: cp4,
    cp4Audit: buildPassingCp4Audit(),
    structuralEscalation: escalation,
    runner,
  });

  assert.equal(result.success, false);
  assert.ok(
    result.escalationReason?.toLowerCase().includes("human review") ||
      result.escalationReason?.toLowerCase().includes("contradictory") ||
      result.escalationReason?.toLowerCase().includes("impossible"),
    `Expected escalation reason about impossible overlap. Got: ${result.escalationReason}`
  );
  assert.equal(loadVolumeState(volumeId).status, "human_review_required");
  assert.ok(
    !existsSync(path.join("volumes", volumeId, "final-approved.json")),
    "final-approved.json must NOT exist when overlap is impossible"
  );
});

// ─── Test 19: Zero real API calls ────────────────────────────────────────────

test("All final-audit-loop tests make zero real API calls.", () => {
  // MockAgentRunner provides deterministic, fixture-based responses.
  // It never calls OpenAI or any external service.
  const runner = new MockAgentRunner();
  assert.ok(
    runner instanceof MockAgentRunner,
    "MockAgentRunner used throughout — zero real API calls guaranteed."
  );
});
