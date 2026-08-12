---
name: Mock builder crossCheckpointProblems field
description: buildFailingFinalAudit must only populate crossCheckpointProblems from cp0Audit failures, not from all failing criteria.
---

## Rule
`buildFailingFinalAudit(failingIds)` must set `crossCheckpointProblems` only from criteria that failed in `cp0Audit` (the cross-checkpoint sub-audit). Criteria from `cp1Audit`–`cp4Audit` must NOT generate entries in `crossCheckpointProblems`.

## Why
`routeFinalAuditRevision` adds "cp1" to the candidate checkpoint list whenever `finalAudit.crossCheckpointProblems.length > 0`. Since cp1 is always the earliest checkpoint, any spurious entry in `crossCheckpointProblems` causes the router to always route to cp1, overriding the correct section-based routing (e.g. cp4 for a dossier failure, cp2 for a stress-test failure).

## How to apply
In `buildFailingFinalAudit`, compute `crossCheckpointProblems` as:
```typescript
const crossCheckpointProblems = cp0Audit.criteria
  .filter((c) => !c.passed)
  .map((c) => `Cross-checkpoint criterion failed: ${c.id}.`);
```
Do not map all `failingCriterionIds` into this field.
