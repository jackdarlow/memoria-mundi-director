# Memoria Mundi Director v0.1

TypeScript/Node.js AI orchestration system for producing historical book volumes.
Runs a multi-stage pipeline (CP0 → CP1 → CP2 → CP3 → CP4 → Final Audit → `approved`)
using `@openai/agents`, Zod v4 schemas, a deterministic quality/audit engine,
and filesystem JSON state persistence.

---

## Current Status

**v0.1 — Full pipeline complete. 121/121 tests passing.**

All checkpoints implemented:

| Checkpoint | Description | Status |
|---|---|---|
| CP0 | Raw manuscript reader / volume scoping | ✅ Complete |
| CP1 | Historical discovery (sources, regions, systems, chronology) | ✅ Complete |
| CP2 | Structural stress-test / adversarial boundary review | ✅ Complete |
| CP3 | Structural freeze / chapter architecture | ✅ Complete |
| CP4 | Research mobilization (dossiers, deep-dives, visuals, chronology) | ✅ Complete |
| Final Audit | Cross-checkpoint integrity + semantic audit + engine evaluation | ✅ Complete |

### Full pipeline

```
CP0 → CP1 quality loop → CP2 quality loop → CP3 quality loop → CP4 quality loop
    → Cross-checkpoint integrity check
    → Final Semantic Auditor
    → Deterministic engine evaluation
    → PASS (status = approved) / REVISE (route → rerun) / HUMAN_REVIEW_REQUIRED
```

---

## Architecture

### Schemas (`src/schemas/`)
- `cp0.ts` — `CP0Assessment`
- `cp1.ts` — `CP1Discovery`
- `cp2.ts` — `CP2StressTest`
- `cp3.ts` — `CP3StructuralFreeze`, `StructuralEscalationResolution`
- `cp4.ts` — `CP4ResearchMobilization`
- `audit.ts` — `CheckpointAudit`, `AuditCriterion`, `FinalAudit`
- `volume-state.ts` — `VolumeState`, `VolumeStatus`

### Agents (`src/agents/`)
- `cp0-reader.ts`, `cp1-discoverer.ts`, `cp1-reviser.ts`
- `cp2-stress-tester.ts`, `cp2-reviser.ts`
- `cp3-structural-editor.ts`, `cp3-auditor.ts`, `cp3-reviser.ts`
- `cp4-mobilizer.ts`, `cp4-auditor.ts`, `cp4-reviser.ts`
- `cp1-auditor.ts`, `cp2-auditor.ts`
- `final-auditor.ts`
- `agent-runner.ts` — `AgentRunner` interface
- `real-agent-runner.ts` — live OpenAI calls
- `mock-agent-runner.ts` — deterministic fixture-based runner (zero API calls)

### Services (`src/services/`)
- `audit-engine.ts` — deterministic quality evaluation (weighted score, critical minimums)
- `completeness-checker.ts` — deep-dive and ordinary-life packet completeness
- `cross-checkpoint-integrity.ts` — 15 deterministic structural integrity checks
- `final-revision-router.ts` — maps audit failures to owning checkpoint + downstream
- `cp1-quality-loop.ts`, `cp2-quality-loop.ts`, `cp3-quality-loop.ts`, `cp4-quality-loop.ts`
- `final-audit-loop.ts` — full final audit orchestration loop
- `volume-state-store.ts` — atomic JSON filesystem persistence

### Config (`src/config/`)
- `quality-rubric.ts` — rubric definitions + criterion sets for all checkpoints
- `retry-policy.ts` — `DEFAULT_RETRY_POLICY` (per-checkpoint + finalAudit max revisions)
- `models.ts` — `historianModel` / `auditorModel`

### Director (`src/director/`)
- `run-cp0.ts` — CP0 only
- `run-cp1-quality-loop.ts` — CP0 → CP1
- `run-cp2-quality-loop.ts` — CP0 → CP2
- `run-cp3-quality-loop.ts` — CP0 → CP3
- `run-through-cp4.ts` — CP0 → CP4
- `run-through-final-audit.ts` — CP0 → approved (full pipeline)

### Prompts (`src/prompts/`)
- `cp1-discoverer.ts`, `cp1-reviser.ts`, `cp2-stress-tester.ts`, `cp2-reviser.ts`
- `cp3-structural-editor.ts`, `cp3-auditor.ts`, `cp3-reviser.ts`
- `cp4-mobilizer.ts`, `cp4-auditor.ts`, `cp4-reviser.ts`
- `cp1-auditor.ts`, `cp2-auditor.ts`
- `final-auditor.ts`

---

## Quality Profiles

| Profile | Overall Threshold | Critical Minimum | Use Case |
|---|---|---|---|
| `SKELETON` | 80% | 3 | Development / CI |
| `DEEP_DEVELOPMENT` | 92% | 4 | Pre-publication |

---

## Persistence (`volumes/<id>/`)

Each volume is persisted as a directory of atomic JSON snapshots:

| File | Contents |
|---|---|
| `state.json` | `VolumeState` (current status + latest checkpoint data) |
| `cp1.json`, `cp1-revision-NN.json` | CP1 discovery + revisions |
| `cp1-audit.json`, `cp1-audit-NN.json` | CP1 audit snapshots |
| `cp2.json`, `cp2-revision-NN.json` | CP2 stress test + revisions |
| `cp3.json`, `cp3-revision-NN.json` | CP3 structural freeze + revisions |
| `cp4.json`, `cp4-revision-NN.json` | CP4 mobilization + revisions |
| `final-integrity.json`, `final-integrity-NN.json` | Cross-checkpoint integrity results |
| `final-audit.json`, `final-audit-NN.json` | Final semantic audit snapshots |
| `final-routing-NN.json` | Revision routing decisions |
| `final-approved.json` | Final approved audit (on PASS) |

---

## Development

```bash
npm run typecheck    # tsc --noEmit
npm test             # node --import tsx --test tests/**/*.test.ts
npm run build        # tsc --build
```

### Test Coverage (121 tests)

| Test file | Tests | Focus |
|---|---|---|
| `cp0.test.ts` | 5 | CP0 reader, state init |
| `cp1-quality-loop.test.ts` | 15 | CP1 discovery, audit, revision |
| `cp2-quality-loop.test.ts` | 17 | CP2 stress test, routing |
| `cp3-quality-loop.test.ts` | 21 | CP3 structural freeze, escalation |
| `cp4-quality-loop.test.ts` | 25 | CP4 mobilization, completeness |
| `final-audit-loop.test.ts` | 19 | Final audit, integrity, routing |
| `audit-engine.test.ts` | 19 | Deterministic engine |

All tests run with `MockAgentRunner` — **zero real API calls**.
