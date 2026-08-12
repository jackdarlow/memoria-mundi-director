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
 CP1Discovery (Zod)                 ← schema-validated structured output
      │
      ▼
 ┌──────────────── CP1 Quality Loop ────────────────────────────────────────┐
 │                                                                           │
 │  A. Deterministic completeness check                                      │
 │       FAIL → CP1 Targeted Reviser (AI) → loop again                      │
 │                                                                           │
 │  B. CP1 Semantic Auditor (AI)    ← independent prosecution; never edits  │
 │       scores every section 0–5 using the rubric                           │
 │                                                                           │
 │  C. Deterministic audit engine   ← calculates weighted score, critical    │
 │       failures, outcome: PASS / REVISE / HUMAN_REVIEW_REQUIRED           │
 │                                                                           │
 │  PASS → cp1-approved.json, status = cp1_approved                         │
 │  REVISE → cp1-revision-NN.json, cp1-audit-NN.json → loop again           │
 │  Max revisions → status = human_review_required                          │
 └───────────────────────────────────────────────────────────────────────────┘
```

**Deterministic Director.** The Director orchestrates the pipeline with explicit state
transitions, schema validation at every boundary, and deterministic quality gates. AI agents
are specialist historians or auditors, not orchestrators.

**AI Specialists.** Three agents for CP1:
- *CP1 Discovery Historian* — creates the discovery architecture
- *CP1 Semantic Auditor* — prosecutes and scores it independently against the rubric
- *CP1 Targeted Reviser* — revises only the failed/weak sections; preserves strong ones

Each uses a structured `outputType` (Zod schema). If the model produces output that fails
schema validation, the pipeline treats it as a hard failure.

**Canonical JSON State.** Every volume is persisted to `volumes/<volumeId>/state.json` using
atomic writes (write-then-rename). Snapshot artifacts alongside:
- `cp0.json` — ingested CP0 assessment
- `cp1.json` — current CP1 discovery (updated each revision)
- `cp1-completeness.json` — latest completeness result
- `cp1-audit.json` — initial semantic audit
- `cp1-revision-NN.json` / `cp1-audit-NN.json` — per-revision artifacts (never overwritten)
- `cp1-approved.json` — final passing CP1

**Quality Gates.** Three layers before approval:
1. *Schema gates*: Zod parse at every agent boundary.
2. *Deterministic completeness*: objective checks (missing sections, zero flourishes,
   insufficient packets) without LLM judgment.
3. *Semantic audit*: weighted rubric scoring (SKELETON profile: ≥ 80% overall, all
   critical criteria ≥ 3) enforced by the deterministic audit engine, not the auditor.

**Mock mode.** `MockAgentRunner` injects fixtures for CP0, CP1, audit sequences, and
revised CP1 so the full pipeline — including audit/revision loops — can be verified in
CI without any OpenAI API calls.

## Current Status

| Component | Status |
|---|---|
| Schemas (CP0–CP4, Audit, VolumeState) | ✅ complete |
| Quality system (rubric, audit engine, completeness checker) | ✅ complete |
| CP0 Reader | ✅ complete |
| CP1 Discovery Historian | ✅ complete |
| CP1 Semantic Auditor | ✅ complete |
| CP1 Revision Loop | ✅ complete |
| Volume-state persistence | ✅ complete |
| CP2 Structural Stress Test | 🔲 not implemented |
| CP3 Structural Freeze | 🔲 not implemented |
| CP4 Research Mobilization | 🔲 not implemented |
| DOCX generation | 🔲 not implemented |
| Notion integration | 🔲 not implemented |
| Zotero integration | 🔲 not implemented |
