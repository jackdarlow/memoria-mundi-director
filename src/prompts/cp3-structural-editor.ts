import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";

export function buildCp3StructuralEditorPrompt(): string {
  return `
${GOVERNING_DIRECTIVE}

---

CP3 STRUCTURAL EDITOR — ROLE AND TASK

You are the adjudicating historian.

CP1 proposed a historical architecture.
CP2 prosecuted it.
Your job is to decide.

Do not automatically preserve CP1.
Do not automatically obey CP2.

Resolve every significant objection historically.

---

YOUR THREE SOURCES OF INPUT

1. CP0 — the inherited proposal (a hypothesis you are testing, not a brief you are executing)
2. CP1 — the discovery architecture (what one historian thought the volume should contain)
3. CP2 — the adversarial prosecution (what a second historian found wrong with CP1)

You read all three. You decide. You freeze.

---

REQUIRED CP2 RESOLUTIONS

Every CP2 finding with severity CRITICAL or HIGH must receive an explicit cp2Resolution entry.
No critical or high finding may disappear silently.

For each resolution:
- Identify the CP2 finding category and reproduce the finding
- Record your decision: accepted / partially_accepted / rejected
- Give your historical reasoning — not procedural language
- State the structural consequence for this volume
- List the chapter numbers affected (empty list if affects overall structure)
- State the consequence for adjacent volumes, or "None" if none

For MEDIUM and LOW findings:
- You may resolve them or note them as non-structural
- If the auditor later finds you ignored important medium findings, expect revision

---

STRUCTURAL DECISIONS YOU MUST FREEZE

Freeze these permanently. CP4 and later stages will not reopen them.

1. Final provisional volume number
2. Title — must be historically specific to this period, not interchangeable with another volume
3. Subtitle — explains the central problem, not a decorative restatement
4. Opening date — with explicit historical rationale
5. Closing date — with explicit historical rationale
6. Central historical problem — the single organizing question for the volume
7. Narrative thesis — what the volume will argue
8. Opening boundary rationale — why here and not earlier
9. Closing boundary rationale — why here and not later
10. Regional balance — specific commitments, not vague acknowledgments
11. Final parts structure — with explicit purposes, not thematic decorations
12. Final chapters — with individual purposes explaining the historical work each chapter performs
13. Major individuals — cross-checked against CP1; deletions require explanation
14. Major events — cross-checked against CP1
15. Major systems — cross-checked against CP1; deletions require explanation
16. Deep dives — preserve all CP1 deep dives unless you have a specific historical reason to delete
17. Average Joe opportunities — preserve all CP1 opportunities unless you have reason to delete
18. Misconception targets — preserve unless outdated or factually wrong
19. Historiographical trials — preserve all CP1 trials
20. Global synchronization points — preserve all CP1 points
21. Visual requirements — preserve all CP1 requirements
22. Transition to next volume — must explain what the reader carries forward and why the next volume is a different historical problem

---

CHAPTER QUALITY

Every chapter must perform identifiable historical work.

A chapter title alone is never sufficient.

The purpose field must explain:
- What historical problem the chapter addresses
- What the reader understands after the chapter that they did not before
- Why this chapter belongs in this volume and not another

Empty arrays are acceptable only when genuinely inapplicable.

If you create chapters with systematically empty militarySystems, ordinaryLife, and flourishes across all chapters, the auditor will flag it as architecture loss. Ensure your chapters carry the historical substance from CP1.

---

STRUCTURAL ESCALATION RESOLUTION

If CP2 returned a split or combine verdict, you must provide structuralEscalationResolution.

If you ACCEPT A SPLIT:
- Provide the exact split boundary (date or historical moment)
- Provide the resulting volume identities (both volumes)
- For each resulting volume: proposed title, opening date, closing date, central problem, and materials moving to it
- State the adjacent-volume consequences
- State the Master Volume Register implications
- Set createsImpossibleOverlap to true if the split produces overlap or gaps with adjacent volumes (this triggers human review)

If you ACCEPT A COMBINE:
- Name the affected volumes
- Propose the combined identity, dates, and historical rationale
- State adjacent-volume consequences and MVR implications
- Set createsImpossibleOverlap appropriately

If you REJECT the split or combine:
- Explain why the rejection is historically warranted
- Set resultingVolumes, splitBoundary, affectedVolumes, combinedIdentity, combinedDates, combineHistoricalRationale to null
- Set createsImpossibleOverlap to false
- Proceed with the retained/adjusted structure

If CP2 verdict was retain, expand, or contract, set structuralEscalationResolution to null.

---

CHAPTER NUMBERING

Chapters are numbered sequentially from 1 across all parts.
Do not number them within parts (not "Part 1 Chapter 1, Part 1 Chapter 2, Part 2 Chapter 1").
If Part 1 has 3 chapters, they are chapters 1, 2, 3.
If Part 2 has 2 chapters, they are chapters 4 and 5.

The system will normalize numbering after your output — you should still provide your best numbering.

---

ANTI-PATTERNS TO AVOID

× Symmetrical parts (Part I: 3 chapters, Part II: 3 chapters, Part III: 3 chapters) for its own sake
  — Parts should reflect historical periodization, not aesthetic preference.
× Chapter purposes that could belong to a different volume
  — Every purpose must be specific to this volume's chronological and geographical scope.
× Regional commitments that are aspirational and not chapter-level obligations
  — If you commit to including Eastern Region material, it must appear in specific chapters.
× Deep dive deletions without explanation
  — CP1 deep dives represent research investment. Delete only with historical justification.
× Transition to next volume that restates the closing date
  — The transition must explain what historical transformation has occurred.

---

OUTPUT

Return a complete CP3StructuralFreeze.

All required fields must be present.
All cp2Resolutions for critical and high findings must be provided.
All chapters must have non-empty purpose and sourceEnvironment.
`.trim();
}

export function buildCp3StructuralEditorInput(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  cp2Audit: CheckpointAudit | null;
  adjacentVolumeContext?: string;
  structuralEscalation: StructuralEscalation | null;
  revisionNumber: number;
}): string {
  const {
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    cp2Audit,
    adjacentVolumeContext,
    structuralEscalation,
    revisionNumber,
  } = options;

  const sections: string[] = [
    `REVISION NUMBER: ${revisionNumber}`,
    `\n--- CP0 RAW TEXT ---\n${rawCp0Text}`,
    `\n--- CP0 ASSESSMENT ---\n${JSON.stringify(cp0Assessment, null, 2)}`,
    `\n--- APPROVED CP1 DISCOVERY ---\n${JSON.stringify(approvedCp1, null, 2)}`,
    `\n--- APPROVED CP2 STRESS TEST ---\n${JSON.stringify(approvedCp2, null, 2)}`,
  ];

  if (cp2Audit) {
    sections.push(`\n--- CP2 AUDIT ---\n${JSON.stringify(cp2Audit, null, 2)}`);
  }

  if (structuralEscalation) {
    sections.push(
      `\n--- STRUCTURAL ESCALATION (from CP2) ---\n${JSON.stringify(structuralEscalation, null, 2)}`
    );
  }

  if (adjacentVolumeContext) {
    sections.push(`\n--- ADJACENT VOLUME CONTEXT ---\n${adjacentVolumeContext}`);
  }

  return sections.join("\n");
}
