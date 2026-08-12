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

```
CP0 text input
      │
      ▼
 CP0 Reader (AI)          ← reads the inherited proposal as a hypothesis
      │
      ▼
 CP0Assessment (Zod)      ← schema-validated structured output
      │
      ▼
 CP1 Discovery Historian (AI)   ← independently investigates all 20 A–T categories
      │
      ▼
 CP1Discovery (Zod)       ← schema-validated structured output
      │
      ▼
 Deterministic Completeness Checker   ← catches objective failures without LLM judgment
      │
      ├── FAIL → state: cp1_in_progress (completeness failures logged)
      │
      └── PASS → state: cp1_audit (semantic audit pending)
```

**Deterministic Director.** The Director orchestrates the pipeline with explicit state
transitions, schema validation at every boundary, and deterministic quality gates. AI agents
are specialist historians, not orchestrators.

**AI Specialists.** Each checkpoint stage uses a dedicated `Agent` with a structured `outputType`
(a Zod schema). The model cannot produce output that fails schema validation; if it does the
pipeline treats it as a hard failure.

**Canonical JSON State.** Every volume is persisted to `volumes/<volumeId>/state.json` using
atomic writes (write-then-rename). Checkpoint snapshots (`cp0.json`, `cp1.json`,
`cp1-completeness.json`) are stored alongside the state. Approved volumes cannot be silently
overwritten.

**Quality Gates.** Two kinds of gate operate before any semantic AI audit:
- *Schema gates*: Zod parse at every agent boundary.
- *Deterministic completeness gates*: objective checks (zero flourishes, missing CP1 sections,
  insufficient CP4 packets, etc.) that do not require LLM judgment.

**Semantic audit** (Task 5) will apply the weighted rubric from `project/quality-rubric.json`
using the `SKELETON` or `DEEP_DEVELOPMENT` quality profile.

**Mock mode.** `MockAgentRunner` injects pre-built fixtures so the full CP0→CP1 flow can be
tested and CI-verified without any OpenAI API calls.

## Current Status

| Component | Status |
|---|---|
| Schemas (CP0–CP4, Audit, VolumeState) | ✅ complete |
| Quality system (rubric, audit engine, completeness checker) | ✅ complete |
| CP0 Reader | ✅ implemented |
| CP1 Discovery Historian | ✅ implemented |
| Volume-state persistence | ✅ implemented |
| CP0→CP1 pipeline + CLI | ✅ implemented |
| CP1 semantic audit | 🔲 not yet implemented |
| CP2 Structural Stress Test | 🔲 not yet implemented |
| CP3 Structural Freeze | 🔲 not yet implemented |
| CP4 Research Mobilization | 🔲 not yet implemented |
| Notion integration | 🔲 not yet implemented |
| Zotero integration | 🔲 not yet implemented |
| DOCX generation | 🔲 not yet implemented |
