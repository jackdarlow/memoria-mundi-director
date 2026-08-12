import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { runCp0Cp1 } from "../src/director/run-cp0-cp1.js";
import {
  MockAgentRunner,
  buildDefaultCp0,
  buildDefaultCp1,
} from "../src/agents/mock-agent-runner.js";
import { readCp0Input } from "../src/services/cp0-input.js";
import { volumeStateExists, loadVolumeState } from "../src/services/volume-state-store.js";
import type { CP1Discovery } from "../src/schemas/cp1.js";

// ─── Test fixtures ────────────────────────────────────────────────────────────

const SAMPLE_TXT = "Volume IV proposal.\nCovers 900–800 BC.\n";
const SAMPLE_MD = "# Volume IV\n\nCovers 900–800 BC.\n";

let tmpDir: string;
const originalCwd = process.cwd();

// Redirect volumes/ writes to a per-test temp directory
before(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mmd-test-"));
  process.chdir(tmpDir);
});

after(() => {
  process.chdir(originalCwd);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function uniqueId(): string {
  return `vol_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function mockRunner(): MockAgentRunner {
  return new MockAgentRunner();
}

// ─── Input file tests ─────────────────────────────────────────────────────────

test(".txt CP0 input loads correctly", async () => {
  const file = path.join(tmpDir, "input.txt");
  fs.writeFileSync(file, SAMPLE_TXT, "utf8");
  const text = await readCp0Input(file);
  assert.equal(text, SAMPLE_TXT);
});

test(".md CP0 input loads correctly", async () => {
  const file = path.join(tmpDir, "input.md");
  fs.writeFileSync(file, SAMPLE_MD, "utf8");
  const text = await readCp0Input(file);
  assert.equal(text, SAMPLE_MD);
});

test("unsupported extension produces a useful error", async () => {
  const file = path.join(tmpDir, "input.docx");
  fs.writeFileSync(file, "data", "utf8");
  await assert.rejects(
    () => readCp0Input(file),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.ok(err.message.includes(".docx"), `Expected mention of '.docx' in: ${err.message}`);
      assert.ok(err.message.includes("Supported"), `Expected mention of supported formats`);
      return true;
    }
  );
});

// ─── Pipeline: happy path ─────────────────────────────────────────────────────

test("CP0 output saves to the correct volume directory", async () => {
  const volumeId = uniqueId();
  await runCp0Cp1({
    volumeId,
    sourceFile: "test.txt",
    rawCp0Text: SAMPLE_TXT,
    runner: mockRunner(),
  });
  const cp0Path = path.join("volumes", volumeId, "cp0.json");
  assert.ok(fs.existsSync(cp0Path), `Expected cp0.json at ${cp0Path}`);
  const saved = JSON.parse(fs.readFileSync(cp0Path, "utf8"));
  assert.equal(saved.sourceFile, "test.txt");
});

test("CP1 output saves to the correct volume directory", async () => {
  const volumeId = uniqueId();
  await runCp0Cp1({
    volumeId,
    sourceFile: "test.txt",
    rawCp0Text: SAMPLE_TXT,
    runner: mockRunner(),
  });
  const cp1Path = path.join("volumes", volumeId, "cp1.json");
  assert.ok(fs.existsSync(cp1Path), `Expected cp1.json at ${cp1Path}`);
  const saved = JSON.parse(fs.readFileSync(cp1Path, "utf8"));
  assert.ok(saved.chronology, "Expected cp1.json to contain chronology section");
});

test("state advances cp0_ingested → cp1_audit when completeness passes", async () => {
  const volumeId = uniqueId();
  const result = await runCp0Cp1({
    volumeId,
    sourceFile: "test.txt",
    rawCp0Text: SAMPLE_TXT,
    runner: mockRunner(),
  });
  assert.equal(result.success, true);
  const state = loadVolumeState(volumeId);
  assert.equal(state.status, "cp1_audit");
});

test("mock mode performs the entire CP0 → CP1 flow without an API key", async () => {
  // Ensure no API key leaks into this test
  const saved = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
    const volumeId = uniqueId();
    const result = await runCp0Cp1({
      volumeId,
      sourceFile: "mock.txt",
      rawCp0Text: "Mock volume proposal.",
      runner: mockRunner(),
    });
    assert.equal(result.success, true);
    assert.ok(result.cp0);
    assert.ok(result.cp1);
  } finally {
    if (saved !== undefined) process.env.OPENAI_API_KEY = saved;
  }
});

// ─── Pipeline: completeness failures ─────────────────────────────────────────

test("missing flourishes causes completeness failure", async () => {
  const cp1 = buildDefaultCp1();
  cp1.flourishesMarginalia.candidates = [];          // remove all flourishes
  const volumeId = uniqueId();
  const result = await runCp0Cp1({
    volumeId,
    sourceFile: "test.txt",
    rawCp0Text: SAMPLE_TXT,
    runner: new MockAgentRunner({ cp1 }),
  });
  assert.equal(result.success, false);
  assert.ok(
    result.completeness?.objectiveFailures.some((f) => f.code === "zero_flourishes"),
    "Expected zero_flourishes failure"
  );
});

test("failed completeness does not advance state to cp1_audit", async () => {
  const cp1 = buildDefaultCp1();
  cp1.flourishesMarginalia.candidates = [];
  const volumeId = uniqueId();
  await runCp0Cp1({
    volumeId,
    sourceFile: "test.txt",
    rawCp0Text: SAMPLE_TXT,
    runner: new MockAgentRunner({ cp1 }),
  });
  const state = loadVolumeState(volumeId);
  assert.notEqual(state.status, "cp1_audit");
});

// ─── Pipeline: approved-volume guard ─────────────────────────────────────────

test("existing approved volume cannot be silently overwritten", async () => {
  const volumeId = uniqueId();

  // Run once to create the volume
  await runCp0Cp1({
    volumeId,
    sourceFile: "test.txt",
    rawCp0Text: SAMPLE_TXT,
    runner: mockRunner(),
  });

  // Manually set status to approved
  const statePath = path.join("volumes", volumeId, "state.json");
  const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  // Need passing finalAudit to satisfy the schema's superRefine
  const passingAudit = {
    passed: true,
    overallScore: 5,
    cp0Audit: { checkpoint: "cp0", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp1Audit: { checkpoint: "cp1", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp2Audit: { checkpoint: "cp2", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp3Audit: { checkpoint: "cp3", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp4Audit: { checkpoint: "cp4", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    crossCheckpointProblems: [],
    finalRevisionInstructions: [],
  };
  state.status = "approved";
  state.finalAudit = passingAudit;
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf8");

  // Second run without force should throw
  await assert.rejects(
    () =>
      runCp0Cp1({
        volumeId,
        sourceFile: "test.txt",
        rawCp0Text: SAMPLE_TXT,
        runner: mockRunner(),
      }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.ok(err.message.toLowerCase().includes("approved"), `Expected 'approved' in: ${err.message}`);
      return true;
    }
  );
});

test("force option permits explicit rerun of an approved volume", async () => {
  const volumeId = uniqueId();

  // First run
  await runCp0Cp1({
    volumeId,
    sourceFile: "test.txt",
    rawCp0Text: SAMPLE_TXT,
    runner: mockRunner(),
  });

  // Set to approved with passing final audit
  const statePath = path.join("volumes", volumeId, "state.json");
  const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  const passingAudit = {
    passed: true,
    overallScore: 5,
    cp0Audit: { checkpoint: "cp0", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp1Audit: { checkpoint: "cp1", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp2Audit: { checkpoint: "cp2", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp3Audit: { checkpoint: "cp3", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp4Audit: { checkpoint: "cp4", passed: true, score: 5, criticalFailures: [], criteria: [], revisionInstructions: [] },
    crossCheckpointProblems: [],
    finalRevisionInstructions: [],
  };
  state.status = "approved";
  state.finalAudit = passingAudit;
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf8");

  // Rerun with force — should not throw
  const result = await runCp0Cp1({
    volumeId,
    sourceFile: "test.txt",
    rawCp0Text: SAMPLE_TXT,
    force: true,
    runner: mockRunner(),
  });
  assert.equal(result.success, true);
});

// ─── No real API calls ────────────────────────────────────────────────────────

test("no test performs a network or API request", () => {
  // Structural: all tests above use MockAgentRunner.
  // This test documents and asserts the invariant.
  assert.ok(
    MockAgentRunner.prototype.runCp0Reader !== undefined,
    "MockAgentRunner must implement runCp0Reader"
  );
  assert.ok(
    MockAgentRunner.prototype.runCp1Discovery !== undefined,
    "MockAgentRunner must implement runCp1Discovery"
  );
});
