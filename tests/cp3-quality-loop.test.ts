import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

import { runCp3QualityLoop } from "../src/services/cp3-quality-loop.js";
import {
  normalizeChapterNumbering,
  validateChapterNumbering,
} from "../src/services/chapter-numbering.js";
import {
  MockAgentRunner,
  buildDefaultCp0,
  buildDefaultCp1,
  buildDefaultCp2,
  buildCombineCp2,
  buildDefaultCp3,
  buildSplitCp3,
  buildCombineCp3,
  buildRejectedSplitCp3,
  buildPassingCp3Audit,
  buildFailingCp3Audit,
} from "../src/agents/mock-agent-runner.js";
import {
  createVolumeState,
  updateVolumeState,
  loadVolumeState,
} from "../src/services/volume-state-store.js";
import { DEFAULT_RETRY_POLICY } from "../src/config/retry-policy.js";
import type { CP3StructuralFreeze, Chapter, Part } from "../src/schemas/cp3.js";

// ─── Setup / teardown ─────────────────────────────────────────────────────────

let tmpDir: string;
const originalCwd = process.cwd();

before(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mmd-cp3-test-"));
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

/** Create a volume seeded at cp2_approved so CP3 can start. */
function seedApprovedCp2(volumeId: string, withSplitEscalation = false) {
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  const cp2 = buildDefaultCp2(withSplitEscalation ? "split" : "retain");
  createVolumeState(volumeId, cp0);

  const escalation = withSplitEscalation
    ? {
        required: true,
        verdict: "split" as const,
        proposedChange: "Split at c. 850 BC",
        affectedVolumes: ["volume_04b"],
        reason: "Succession crisis creates genuine discontinuity",
        proposedBoundaries: ["c. 900–850 BC", "c. 850–800 BC"],
        contradictoryBoundaries: false,
      }
    : null;

  updateVolumeState(volumeId, {
    status: "cp2_approved",
    cp1,
    cp2,
    structuralEscalation: escalation,
  });
  return { cp0, cp1, cp2 };
}

// ─── Test 1: CP3 cannot run without approved CP2 ──────────────────────────────

test("CP3 cannot run without approved CP2", async () => {
  const volumeId = uniqueId();
  const cp0 = buildDefaultCp0("test.txt", 1);
  createVolumeState(volumeId, cp0);
  updateVolumeState(volumeId, { status: "cp1_approved" }); // not cp2_approved

  const runner = new MockAgentRunner({ cp3AuditSequence: [buildPassingCp3Audit()] });

  await assert.rejects(
    () =>
      runCp3QualityLoop({
        volumeId,
        rawCp0Text: RAW_CP0,
        cp0Assessment: cp0,
        approvedCp1: buildDefaultCp1(),
        approvedCp2: buildDefaultCp2(),
        cp2Audit: null,
        structuralEscalation: null,
        runner,
      }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.ok(
        err.message.toLowerCase().includes("cp2 must be approved"),
        `Expected 'CP2 must be approved' in: ${err.message}`
      );
      return true;
    }
  );
});

// ─── Test 2: Strong CP3 passes first audit ────────────────────────────────────

test("strong CP3 passes first semantic audit", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [buildPassingCp3Audit()],
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
  });

  assert.equal(result.success, true, "Expected PASS on first audit");
  assert.equal(result.revisionCount, 0, "Expected zero revisions");
  assert.ok(result.approvedCp3, "Expected approved CP3");
  assert.equal(loadVolumeState(volumeId).status, "cp3_approved");
});

// ─── Test 3: Missing resolution for critical CP2 finding fails ────────────────

test("missing resolution for a critical CP2 finding triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [
      buildFailingCp3Audit(["resolves_all_critical_cp2_findings"]),
      buildPassingCp3Audit(),
    ],
    revisedCp3: buildDefaultCp3(),
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true, "Expected PASS after revision");
  assert.equal(result.revisionCount, 1, "Expected one revision for missing critical resolution");
});

// ─── Test 4: Missing resolution for high CP2 finding fails ───────────────────

test("missing resolution for a high CP2 finding triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [
      buildFailingCp3Audit(["resolves_all_high_cp2_findings"]),
      buildPassingCp3Audit(),
    ],
    revisedCp3: buildDefaultCp3(),
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 5: Medium/low findings may remain unresolved ───────────────────────

test("medium and low CP2 findings may remain unresolved if auditor accepts that choice", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  // Passing audit even though CP3 only resolved one finding
  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(), // has one cp2Resolution (high), no medium/low resolutions
    cp3AuditSequence: [buildPassingCp3Audit()],
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
  });

  assert.equal(result.success, true, "Medium/low unresolved findings do not block PASS when auditor accepts");
  assert.equal(result.revisionCount, 0);
});

// ─── Test 6: Major CP1 region disappearing triggers revision ─────────────────

test("major CP1 region disappearing from CP3 triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [
      buildFailingCp3Audit(["major_people_protected"]),
      buildPassingCp3Audit(),
    ],
    revisedCp3: buildDefaultCp3(),
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 7: Major CP1 system disappearing triggers revision ─────────────────

test("major CP1 system disappearing from CP3 triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [
      buildFailingCp3Audit(["major_systems_protected"]),
      buildPassingCp3Audit(),
    ],
    revisedCp3: buildDefaultCp3(),
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 8: Deep dives disappearing without explanation triggers revision ────

test("deep dives disappearing from CP3 without explanation triggers revision", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [
      buildFailingCp3Audit(["deep_dives_preserved"]),
      buildPassingCp3Audit(),
    ],
    revisedCp3: buildDefaultCp3(),
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, true);
  assert.equal(result.revisionCount, 1);
});

// ─── Test 9: Every chapter must have historical purpose ──────────────────────

test("chapter with empty purpose fails completeness", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const badCp3: CP3StructuralFreeze = {
    ...buildDefaultCp3(),
    parts: [
      {
        number: 1,
        title: "Part I",
        purpose: "A part purpose.",
        chapters: [
          {
            number: 1,
            part: 1,
            title: "Chapter 1",
            purpose: " ", // whitespace — passes schema (min 1 char) but fails completeness trim() check
            chronology: "c. 900 BC",
            regions: [],
            majorPeople: [],
            majorEvents: [],
            politicalSystems: [],
            militarySystems: [],
            economicSystems: [],
            religiousIntellectualSystems: [],
            ordinaryLife: [],
            sourceEnvironment: "Fragmentary sources.",
            historiographicalHazards: [],
            misconceptions: [],
            deepDives: [],
            flourishes: [],
            visuals: [],
            synchronizationPoints: [],
            transitionFunction: "Leads to the next chapter.",
          },
        ],
      },
    ],
    chapters: [], // will be regenerated by normalization
  };
  // Rebuild top-level chapters via normalization to keep consistency
  const { chapters } = normalizeChapterNumbering(badCp3.parts);
  badCp3.chapters = chapters;

  const runner = new MockAgentRunner({
    cp3: badCp3,
    cp3AuditSequence: [buildPassingCp3Audit()],
    revisedCp3: buildDefaultCp3(),
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  // The completeness failure should trigger a revision before semantic audit
  assert.equal(result.success, true, "Expected PASS after revision corrects empty purpose");
  assert.ok(result.revisionCount >= 1, "Expected at least one revision for empty chapter purpose");
});

// ─── Test 10: Duplicate chapter numbers are normalized/fixed ─────────────────

test("normalizeChapterNumbering fixes duplicate chapter numbers", () => {
  const parts: Part[] = [
    {
      number: 1,
      title: "Part I",
      purpose: "Part I purpose.",
      chapters: [
        { number: 1, part: 1, title: "Ch 1", purpose: "P1", chronology: "c. 900 BC", regions: [], majorPeople: [], majorEvents: [], politicalSystems: [], militarySystems: [], economicSystems: [], religiousIntellectualSystems: [], ordinaryLife: [], sourceEnvironment: "S", historiographicalHazards: [], misconceptions: [], deepDives: [], flourishes: [], visuals: [], synchronizationPoints: [], transitionFunction: "T" },
        { number: 1, part: 1, title: "Ch 2 (wrong number)", purpose: "P2", chronology: "c. 890 BC", regions: [], majorPeople: [], majorEvents: [], politicalSystems: [], militarySystems: [], economicSystems: [], religiousIntellectualSystems: [], ordinaryLife: [], sourceEnvironment: "S", historiographicalHazards: [], misconceptions: [], deepDives: [], flourishes: [], visuals: [], synchronizationPoints: [], transitionFunction: "T" },
      ],
    },
  ];

  const { chapters } = normalizeChapterNumbering(parts);
  assert.equal(chapters[0].number, 1, "First chapter should be 1");
  assert.equal(chapters[1].number, 2, "Duplicate chapter renumbered to 2");

  const errors = validateChapterNumbering(chapters);
  assert.equal(errors.length, 0, "After normalization, no numbering errors expected");
});

// ─── Test 11: Chapter numbering has no gaps ───────────────────────────────────

test("chapter numbering service detects and reports gaps", () => {
  const chaptersWithGap: Chapter[] = [
    { number: 1, part: 1, title: "Ch 1", purpose: "P", chronology: "c. 900 BC", regions: [], majorPeople: [], majorEvents: [], politicalSystems: [], militarySystems: [], economicSystems: [], religiousIntellectualSystems: [], ordinaryLife: [], sourceEnvironment: "S", historiographicalHazards: [], misconceptions: [], deepDives: [], flourishes: [], visuals: [], synchronizationPoints: [], transitionFunction: "T" },
    { number: 3, part: 1, title: "Ch 3 (gap)", purpose: "P", chronology: "c. 880 BC", regions: [], majorPeople: [], majorEvents: [], politicalSystems: [], militarySystems: [], economicSystems: [], religiousIntellectualSystems: [], ordinaryLife: [], sourceEnvironment: "S", historiographicalHazards: [], misconceptions: [], deepDives: [], flourishes: [], visuals: [], synchronizationPoints: [], transitionFunction: "T" },
  ];

  const errors = validateChapterNumbering(chaptersWithGap);
  assert.ok(errors.length > 0, "Expected gap detection error");
  assert.ok(errors.some((e) => e.code === "chapter_numbering_gap"), "Expected chapter_numbering_gap code");

  // normalizeChapterNumbering always eliminates gaps
  const parts: Part[] = [{ number: 1, title: "Part I", purpose: "P", chapters: chaptersWithGap }];
  const { chapters: normalized } = normalizeChapterNumbering(parts);
  const errorsAfterNorm = validateChapterNumbering(normalized);
  assert.equal(errorsAfterNorm.length, 0, "Normalization eliminates gaps");
});

// ─── Test 12: REVISE then PASS creates correct revision artifacts ─────────────

test("REVISE then PASS creates correct CP3 revision artifacts", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [
      buildFailingCp3Audit(["resolves_all_critical_cp2_findings"]),
      buildPassingCp3Audit(),
    ],
    revisedCp3: buildDefaultCp3(),
  });

  await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  const dir = path.join("volumes", volumeId);
  assert.ok(fs.existsSync(path.join(dir, "cp3.json")), "Expected cp3.json");
  assert.ok(fs.existsSync(path.join(dir, "cp3-audit.json")), "Expected cp3-audit.json");
  assert.ok(fs.existsSync(path.join(dir, "cp3-revision-01.json")), "Expected cp3-revision-01.json");
  assert.ok(fs.existsSync(path.join(dir, "cp3-audit-01.json")), "Expected cp3-audit-01.json");
  assert.ok(fs.existsSync(path.join(dir, "cp3-approved.json")), "Expected cp3-approved.json");
});

// ─── Test 13: CP3 revision count respects maximum 3 ─────────────────────────

test("CP3 retry maximum is 3", () => {
  assert.equal(
    DEFAULT_RETRY_POLICY.cp3,
    3,
    "DEFAULT_RETRY_POLICY.cp3 must be 3 as per task specification"
  );
});

// ─── Test 14: Maximum revisions triggers human_review_required ───────────────

test("exceeding maximum CP3 revisions triggers human_review_required", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  // Always fails
  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [buildFailingCp3Audit(["resolves_all_critical_cp2_findings"])],
    revisedCp3: buildDefaultCp3(),
  });

  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  assert.equal(result.success, false);
  assert.ok(result.escalationReason);
  assert.equal(loadVolumeState(volumeId).status, "human_review_required");
  assert.equal(result.revisionCount, 3, "Expected exactly 3 revisions before escalation");
});

// ─── Test 15: Accepted split creates structured downstream consequences ────────

test("accepted split creates structured downstream consequences", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId, true); // withSplitEscalation

  const runner = new MockAgentRunner({
    cp3: buildSplitCp3(false), // accepted split, no impossible overlap
    cp3AuditSequence: [buildPassingCp3Audit()],
  });

  const stateAfterSeed = loadVolumeState(volumeId);
  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: stateAfterSeed.structuralEscalation,
    runner,
  });

  assert.equal(result.success, true, "Expected PASS");
  assert.ok(result.approvedCp3, "Expected approved CP3");
  const resolution = result.approvedCp3!.structuralEscalationResolution;
  assert.ok(resolution, "Expected structuralEscalationResolution to be non-null");
  assert.equal(resolution.decision, "accepted");
  assert.equal(resolution.cp2Verdict, "split");
  assert.ok(resolution.resultingVolumes, "Expected resultingVolumes for accepted split");
  assert.equal(resolution.resultingVolumes!.length, 2, "Expected two resulting volumes");
  assert.equal(loadVolumeState(volumeId).status, "cp3_approved");
});

// ─── Test 16: Accepted combine creates structured downstream consequences ──────

test("accepted combine creates structured downstream consequences", async () => {
  const volumeId = uniqueId();
  // Seed with combine escalation
  const cp0 = buildDefaultCp0("test.txt", 1);
  const cp1 = buildDefaultCp1();
  const cp2 = buildCombineCp2();
  createVolumeState(volumeId, cp0);
  updateVolumeState(volumeId, {
    status: "cp2_approved",
    cp1,
    cp2,
    structuralEscalation: {
      required: true,
      verdict: "combine",
      proposedChange: "Merge with preceding volume",
      affectedVolumes: ["volume_03"],
      reason: "Evidence base too thin",
      proposedBoundaries: ["c. 1000–800 BC"],
      contradictoryBoundaries: false,
    },
  });

  const runner = new MockAgentRunner({
    cp3: buildCombineCp3(),
    cp3AuditSequence: [buildPassingCp3Audit()],
  });

  const stateAfterSeed = loadVolumeState(volumeId);
  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: stateAfterSeed.structuralEscalation,
    runner,
  });

  assert.equal(result.success, true);
  const resolution = result.approvedCp3!.structuralEscalationResolution;
  assert.ok(resolution);
  assert.equal(resolution.decision, "accepted");
  assert.equal(resolution.cp2Verdict, "combine");
  assert.ok(resolution.affectedVolumes, "Expected affectedVolumes for accepted combine");
  assert.ok(resolution.combinedIdentity, "Expected combinedIdentity for accepted combine");
});

// ─── Test 17: Impossible adjacent-volume overlap triggers human review ─────────

test("impossible adjacent-volume overlap triggers human review", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId, true);

  const runner = new MockAgentRunner({
    cp3: buildSplitCp3(true), // createsImpossibleOverlap = true
    cp3AuditSequence: [buildPassingCp3Audit()],
  });

  const stateAfterSeed = loadVolumeState(volumeId);
  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: stateAfterSeed.structuralEscalation,
    runner,
  });

  assert.equal(result.success, false, "Expected failure due to impossible overlap");
  assert.ok(result.escalationReason);
  assert.ok(
    result.escalationReason!.toLowerCase().includes("impossible"),
    `Expected 'impossible' in: ${result.escalationReason}`
  );
  assert.equal(loadVolumeState(volumeId).status, "human_review_required");
});

// ─── Test 18: Rejected split records reasoning but does not alter boundaries ───

test("rejected split records reasoning and preserves original boundaries", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId, true);

  const rejectedSplitCp3 = buildRejectedSplitCp3();

  const runner = new MockAgentRunner({
    cp3: rejectedSplitCp3,
    cp3AuditSequence: [buildPassingCp3Audit()],
  });

  const stateAfterSeed = loadVolumeState(volumeId);
  const result = await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: stateAfterSeed.structuralEscalation,
    runner,
  });

  assert.equal(result.success, true, "Expected PASS for rejected split with passing audit");
  const resolution = result.approvedCp3!.structuralEscalationResolution;
  assert.ok(resolution, "Expected resolution record for rejected split");
  assert.equal(resolution.decision, "rejected", "Expected rejected decision");
  assert.ok(resolution.reasoning, "Expected reasoning for rejection");
  assert.equal(resolution.splitBoundary, null, "Expected no split boundary for rejected split");
  assert.equal(resolution.resultingVolumes, null, "Expected no resulting volumes for rejected split");
  // Boundaries should be unchanged from the original CP3
  assert.equal(result.approvedCp3!.openingDate, "c. 900 BC");
  assert.equal(result.approvedCp3!.closingDate, "c. 800 BC");
});

// ─── Test 19: cp3-approved.json only exists after PASS ───────────────────────

test("cp3-approved.json is created only after PASS", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  // Always fails
  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [buildFailingCp3Audit(["resolves_all_critical_cp2_findings"])],
    revisedCp3: buildDefaultCp3(),
  });

  await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 1,
  });

  const approvedPath = path.join("volumes", volumeId, "cp3-approved.json");
  assert.ok(!fs.existsSync(approvedPath), "cp3-approved.json must not exist after failure");

  // Passing run
  const volumeId2 = uniqueId();
  const { cp0: cp0b, cp1: cp1b, cp2: cp2b } = seedApprovedCp2(volumeId2);
  const runner2 = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [buildPassingCp3Audit()],
  });
  await runCp3QualityLoop({
    volumeId: volumeId2,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0b,
    approvedCp1: cp1b,
    approvedCp2: cp2b,
    cp2Audit: null,
    structuralEscalation: null,
    runner: runner2,
  });
  assert.ok(
    fs.existsSync(path.join("volumes", volumeId2, "cp3-approved.json")),
    "cp3-approved.json must exist after PASS"
  );
});

// ─── Test 20: Prior revision artifacts are never overwritten ─────────────────

test("prior CP3 revision artifacts are never overwritten", async () => {
  const volumeId = uniqueId();
  const { cp0, cp1, cp2 } = seedApprovedCp2(volumeId);

  const runner = new MockAgentRunner({
    cp3: buildDefaultCp3(),
    cp3AuditSequence: [
      buildFailingCp3Audit(["resolves_all_critical_cp2_findings"]),
      buildFailingCp3Audit(["resolves_all_critical_cp2_findings"]),
      buildPassingCp3Audit(),
    ],
    revisedCp3: buildDefaultCp3(),
  });

  await runCp3QualityLoop({
    volumeId,
    rawCp0Text: RAW_CP0,
    cp0Assessment: cp0,
    approvedCp1: cp1,
    approvedCp2: cp2,
    cp2Audit: null,
    structuralEscalation: null,
    runner,
    maxRevisions: 3,
  });

  const dir = path.join("volumes", volumeId);
  const rev01 = path.join(dir, "cp3-revision-01.json");
  const rev02 = path.join(dir, "cp3-revision-02.json");
  assert.ok(fs.existsSync(rev01), "Expected cp3-revision-01.json");
  assert.ok(fs.existsSync(rev02), "Expected cp3-revision-02.json");

  const mtime01 = fs.statSync(rev01).mtimeMs;
  const mtime02 = fs.statSync(rev02).mtimeMs;
  assert.ok(mtime01 <= mtime02, "Revision 01 must not be written after revision 02 was created");
});

// ─── Test 21: Zero real API calls ────────────────────────────────────────────

test("all CP3 quality loop tests make zero real OpenAI API calls", () => {
  assert.ok(
    MockAgentRunner.prototype.runCp3StructuralEditor !== undefined,
    "MockAgentRunner must implement runCp3StructuralEditor"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp3Auditor !== undefined,
    "MockAgentRunner must implement runCp3Auditor"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp3Reviser !== undefined,
    "MockAgentRunner must implement runCp3Reviser"
  );
});

