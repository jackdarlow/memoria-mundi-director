# memoria-mundi-director
History

## Development

```bash
npm install
npm run dev        # run src/index.ts with tsx
npm run build      # compile TypeScript to dist/
npm start          # run compiled output
npm test           # run all tests (no API key required)
npm run typecheck  # type-check without emitting
```

Run the CP0→CP1 pipeline on a real volume file:

```bash
npm run volume -- --volume volume_04 --file ./input/volume_04_cp0.txt
```

Set `OPENAI_API_KEY` in your environment or copy `.env.example` to `.env` before running the live pipeline.

## Architecture

CP3 functions as adjudication. It receives both the approved discovery architecture and the independent CP2 prosecution and must explicitly resolve every high/critical objection before freezing the volume.

CP2 is intentionally isolated from the CP1 historian and is instructed to prosecute the architecture rather than preserve it.

The Director uses independent generation and audit agents so the model that creates historical architecture is not solely responsible for judging its own work.

```
CP0 text input
      │
      ▼
 CP0 Reader (AI)                    ← reads the inherited proposal as a hypothesis
      │
      ▼
 CP0Assessment (Zod)                ← schema-validated structured output
      │
      ▼
 CP1 Discovery Historian (AI)       ← independently investigates all 20 A–T categories
      │
      ▼
 CP1Discovery (Zod)
      │
      ▼
 ┌──── CP1 Quality Loop ────────────────────────────────────────────────────┐
 │  Deterministic completeness → CP1 Semantic Auditor → Audit Engine        │
 │  PASS → cp1_approved                                                      │
 │  REVISE → CP1 Targeted Reviser → loop (max 3 revisions)                  │
 │  Max exceeded → human_review_required                                     │
 └──────────────────────────────────────────────────────────────────────────┘
      │ cp1_approved
      ▼
 CP2 Adversarial Historian (AI)     ← attacks all 28 structural dimensions;
      │                                prosecutes, does not preserve
      ▼
 CP2StressTest (Zod)
      │
      ▼
 ┌──── CP2 Quality Loop ────────────────────────────────────────────────────┐
 │  Deterministic completeness → CP2 Semantic Auditor → Audit Engine        │
 │  PASS → check verdict                                                     │
 │    retain/expand/contract → cp2_approved                                 │
 │    split/combine → record StructuralEscalation → cp2_approved            │
 │    split/combine + contradictory boundaries → human_review_required      │
 │  REVISE → CP2 Targeted Reviser → loop (max 2 revisions)                  │
 │  Max exceeded → human_review_required                                     │
 └──────────────────────────────────────────────────────────────────────────┘
      │ cp2_approved
      ▼
 CP3 Structural Editor (AI)         ← adjudicates CP1 vs CP2;
      │                                must resolve every high/critical finding
      ▼
 CP3StructuralFreeze (Zod)          ← normalized by chapter-numbering service
      │
      ▼
 ┌──── CP3 Quality Loop ────────────────────────────────────────────────────┐
 │  Structural escalation guard → chapter normalization → completeness       │
 │  → CP3 Semantic Auditor (cross-checks CP1 + CP2) → Audit Engine           │
 │  PASS → check structural escalation resolution                            │
 │    accepted split/combine + impossible overlap → human_review_required   │
 │    otherwise → cp3_approved                                               │
 │  REVISE → CP3 Targeted Reviser → normalize → loop (max 3 revisions)      │
 │  Max exceeded → human_review_required                                     │
 └──────────────────────────────────────────────────────────────────────────┘
      │ cp3_approved
      ▼
 CP4 (not yet implemented)
```

**Deterministic Director.** The Director orchestrates the pipeline with explicit state transitions, schema validation at every boundary, and deterministic quality gates before any semantic agent runs.

**Adjudication architecture.** CP3 has access to CP1, CP2, and the CP2 audit. Every CP2 finding with severity critical or high must appear in `cp2Resolutions` with a decision (accepted / partially_accepted / rejected), historical reasoning, structural consequence, affected chapters, and adjacent-volume consequence. The CP3 auditor cross-checks CP3 against CP1 to detect disappearing regions, systems, and deep dives.

**Chapter normalization.** `parts` is the canonical source. The `normalizeChapterNumbering()` service flattens parts in order and assigns sequential chapter numbers (1, 2, 3, … across all parts). The top-level `chapters` array is derived and never edited directly. Normalization runs after every CP3 generation and revision.

**Structural escalation resolution.** When CP2 returned a split or combine verdict, CP3 must provide a `structuralEscalationResolution`. If the decision is accepted and `createsImpossibleOverlap` is true, the quality loop escalates to `human_review_required` even on an otherwise passing audit.

**Canonical JSON State.** Every volume persisted to `volumes/<volumeId>/state.json` using atomic writes. Artifacts per checkpoint:

| File | Written when |
|---|---|
| `cp0.json` | CP0 ingested |
| `cp1.json` | CP1 generated |
| `cp1-completeness.json` | Each completeness check |
| `cp1-audit.json` | Initial CP1 audit |
| `cp1-revision-NN.json` / `cp1-audit-NN.json` | Each CP1 revision (never overwritten) |
| `cp1-approved.json` | CP1 PASS |
| `cp2.json` | CP2 generated |
| `cp2-completeness.json` | Each completeness check |
| `cp2-audit.json` | Initial CP2 audit |
| `cp2-revision-NN.json` / `cp2-audit-NN.json` | Each CP2 revision (never overwritten) |
| `cp2-approved.json` | CP2 PASS |
| `cp3.json` | CP3 generated (updated each normalization) |
| `cp3-completeness.json` | Each completeness check |
| `cp3-audit.json` | Initial CP3 audit |
| `cp3-revision-NN.json` / `cp3-audit-NN.json` | Each CP3 revision (never overwritten) |
| `cp3-approved.json` | CP3 PASS |

## Current Status

| Component | Status |
|---|---|
| Schemas (CP0–CP4, Audit, VolumeState) | ✅ complete |
| Quality system (rubric, audit engine, completeness checker) | ✅ complete |
| CP0 Reader | ✅ complete |
| CP1 Discovery | ✅ complete |
| CP1 Semantic Auditor | ✅ complete |
| CP1 Revision Loop | ✅ complete |
| CP2 Adversarial Stress Test | ✅ complete |
| CP2 Semantic Auditor | ✅ complete |
| CP2 Revision Loop | ✅ complete |
| CP3 Structural Freeze | ✅ complete |
| CP3 Semantic Auditor | ✅ complete |
| CP3 Revision Loop | ✅ complete |
| CP4 Research Mobilization | 🔲 not implemented |
| DOCX generation | 🔲 not implemented |
| Notion integration | 🔲 not implemented |
| Zotero integration | 🔲 not implemented |
