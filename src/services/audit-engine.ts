import {
  QUALITY_PROFILES,
  QualityRubricSchema,
  loadQualityRubric,
  type QualityProfileName,
  type QualityRubric,
} from "../config/quality-rubric.js";
import {
  DEFAULT_RETRY_POLICY,
  RetryPolicySchema,
  type RetryPolicy,
} from "../config/retry-policy.js";
import type { AuditCriterion } from "../schemas/audit.js";
import type { ObjectiveFailure } from "./completeness-checker.js";

export type AuditOutcome = "PASS" | "REVISE" | "HUMAN_REVIEW_REQUIRED";
export type AuditCheckpoint = "cp1" | "cp2" | "cp3" | "cp4" | "finalAudit";

export type AuditRequest = {
  criteria: AuditCriterion[];
  objectiveFailures?: ObjectiveFailure[];
  profile?: QualityProfileName;
  checkpoint?: AuditCheckpoint;
  revisionCount?: number;
  retryPolicy?: Partial<RetryPolicy>;
  contradictoryStructuralDecisions?: boolean;
  unresolvedAdjacentVolumeConsequences?: boolean;
};

export type AuditResult = {
  outcome: AuditOutcome;
  profile: QualityProfileName;
  overallPercentage: number;
  criticalFailures: AuditCriterion[];
  objectiveFailures: ObjectiveFailure[];
  semanticAuditRequired: boolean;
  revisionCount: number;
  maximumRevisions: number;
};

export function loadAndValidateRubric(input: unknown = loadQualityRubric()): QualityRubric {
  return QualityRubricSchema.parse(input);
}

export function calculateWeightedScore(criteria: AuditCriterion[]): number {
  const totalWeight = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  if (totalWeight === 0) return 0;

  const weightedPoints = criteria.reduce(
    (sum, criterion) => sum + (criterion.score / 5) * criterion.weight,
    0
  );
  return Number(((weightedPoints / totalWeight) * 100).toFixed(2));
}

export function identifyCriticalFailures(
  criteria: AuditCriterion[],
  criticalMinimum = QUALITY_PROFILES.SKELETON.criticalMinimum
): AuditCriterion[] {
  return criteria.filter(
    (criterion) => criterion.critical && criterion.score < criticalMinimum
  );
}

function maximumRevisionsFor(
  checkpoint: AuditCheckpoint,
  policy: RetryPolicy
): number {
  return policy[checkpoint];
}

export function runAudit(request: AuditRequest): AuditResult {
  const profile = request.profile ?? "SKELETON";
  const profileConfig = QUALITY_PROFILES[profile];
  const policy = RetryPolicySchema.parse({
    ...DEFAULT_RETRY_POLICY,
    ...(request.retryPolicy ?? {}),
  });
  const objectiveFailures = request.objectiveFailures ?? [];
  const revisionCount = request.revisionCount ?? 0;
  const checkpoint = request.checkpoint ?? "finalAudit";
  const maximumRevisions = maximumRevisionsFor(checkpoint, policy);
  const overallPercentage = calculateWeightedScore(request.criteria);
  const criticalFailures = identifyCriticalFailures(
    request.criteria,
    profileConfig.criticalMinimum
  );
  const semanticAuditRequired = true;
  const exceededRetryLimit = revisionCount >= maximumRevisions;

  let outcome: AuditOutcome;
  if (
    request.contradictoryStructuralDecisions ||
    request.unresolvedAdjacentVolumeConsequences ||
    exceededRetryLimit
  ) {
    outcome = "HUMAN_REVIEW_REQUIRED";
  } else if (
    overallPercentage >= profileConfig.threshold &&
    criticalFailures.length === 0 &&
    objectiveFailures.length === 0
  ) {
    outcome = "PASS";
  } else {
    outcome = "REVISE";
  }

  return {
    outcome,
    profile,
    overallPercentage,
    criticalFailures,
    objectiveFailures,
    semanticAuditRequired,
    revisionCount,
    maximumRevisions,
  };
}

export const evaluateAudit = runAudit;