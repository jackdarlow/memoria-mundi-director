---
name: Audit engine revisionCount in final audit loop
description: Why the final-audit-loop passes revisionCount:0 to runAudit instead of the loop's actual revisionCount.
---

## Rule
Inside `runFinalAuditLoop`, always call `runAudit({ ..., revisionCount: 0 })`. Never pass the loop's own `revisionCount`.

## Why
The audit engine (`runAudit`) compares `revisionCount >= retryPolicy[checkpoint]` to trigger `HUMAN_REVIEW_REQUIRED`. With `DEFAULT_RETRY_POLICY.finalAudit = 2`, passing `revisionCount=2` causes the engine to return `HUMAN_REVIEW_REQUIRED` even when the score passes — overriding a valid PASS. The final-audit-loop manages its own revision budget through its own `revisionCount >= maxRevisions` guard; the engine should evaluate purely on score and critical-failure thresholds.

## How to apply
Any call to `runAudit` inside `final-audit-loop.ts` must use `revisionCount: 0`. The loop-level `revisionCount` variable is only used for the loop's own `>= maxRevisions` escalation check.
