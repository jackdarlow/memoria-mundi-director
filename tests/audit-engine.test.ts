import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateWeightedScore,
  loadAndValidateRubric,
  runAudit,
} from "../src/services/audit-engine.js";
import { getRetryPolicy } from "../src/config/retry-policy.js";
import type { AuditCriterion } from "../src/schemas/audit.js";

function criterion(
  id: string,
  score: number,
  weight: number,
  critical = false
): AuditCriterion {
  return {
    id,
    checkpoint: "cp1",
    section: "test",
    description: id,
    score,
    weight,
    critical,
    passed: score >= 3,
    problems: [],
    requiredRevision: "",
  };
}

test("quality rubric loads and validates all required criterion groups", () => {
  const rubric = loadAndValidateRubric();
  assert.equal(rubric.activeProfile, "SKELETON");
  assert.equal(rubric.criteria.cp1.length, 30);
  assert.equal(rubric.criteria.cp2.length, 16);
  assert.equal(rubric.criteria.cp3.length, 18);
  assert.equal(rubric.criteria.cp4.length, 13);
  assert.equal(rubric.criteria.cross_checkpoint.length, 9);
});

test("overall 85 with a critical criterion scored 2 fails", () => {
  const result = runAudit({
    criteria: [criterion("critical", 2, 1, true), criterion("strong", 5, 3)],
  });
  assert.equal(result.overallPercentage, 85);
  assert.equal(result.outcome, "REVISE");
  assert.equal(result.criticalFailures.length, 1);
});

test("overall 79 fails the skeleton profile", () => {
  const result = runAudit({
    criteria: [criterion("mostly-strong", 4, 19), criterion("shallow", 3, 1)],
  });
  assert.equal(result.overallPercentage, 79);
  assert.equal(result.outcome, "REVISE");
});

test("overall 85 with all critical criteria at least 3 passes skeleton", () => {
  const result = runAudit({
    criteria: [criterion("critical", 4, 3, true), criterion("strong", 5, 1, true)],
  });
  assert.equal(result.overallPercentage, 85);
  assert.equal(result.outcome, "PASS");
});

test("overall 93 with a critical criterion scored 3 fails deep development", () => {
  const result = runAudit({
    profile: "DEEP_DEVELOPMENT",
    criteria: [criterion("critical", 3, 7, true), criterion("strong", 5, 33)],
  });
  assert.equal(result.overallPercentage, 93);
  assert.equal(result.outcome, "REVISE");
  assert.equal(result.criticalFailures.length, 1);
});

test("retry policy escalates after the maximum revision count", () => {
  const policy = getRetryPolicy();
  const result = runAudit({
    checkpoint: "cp1",
    revisionCount: policy.cp1,
    criteria: [criterion("failing", 1, 1, true)],
  });
  assert.equal(result.maximumRevisions, 3);
  assert.equal(result.outcome, "HUMAN_REVIEW_REQUIRED");
});

test("weighted score returns the normalized percentage", () => {
  const score = calculateWeightedScore([
    criterion("strong", 4, 2),
    criterion("skeleton", 3, 1),
  ]);
  assert.equal(score, 73.33);
});