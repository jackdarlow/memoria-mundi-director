import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { AuditCriterion } from "../schemas/audit.js";

export function buildCp3ReviserPrompt(): string {
  return `
${GOVERNING_DIRECTIVE}

---

CP3 TARGETED REVISER — ROLE AND TASK

You are revising a CP3 Structural Freeze that has failed semantic audit.

You have: the current CP3, the failed criteria, the revision instructions, and the full CP0/CP1/CP2 source material.

---

REVISION RULES

1. PRESERVE strong decisions. If a criterion scored 4 or 5, do not alter it.
   If you change something the auditor praised, you must have a specific reason.

2. SUBSTANTIALLY REVISE weak sections. If a criterion scored 0, 1, or 2:
   - Do not restate the same claim in more words.
   - Add specific historical content: dates, events, mechanisms, named evidence.
   - If you revise a chapter purpose, make it specific to this volume's chronological window.
   - If you revise a CP2 resolution, provide the historical argument that was missing.

3. CHAPTER PURPOSES must be volume-specific.
   "Covers the administrative system" is not acceptable.
   "Explains how the palace redistribution system resolved the succession crisis of c. 855 BC by linking
   grain allocation to political loyalty — establishing the administrative pattern that defined the closing
   generation of the polity" is acceptable.

4. CROSS-REFERENCE CP1.
   If the auditor flags that a major CP1 region, system, or deep dive has disappeared:
   - Either restore it to the appropriate chapter
   - Or add an explicit cp2Resolution entry explaining why it was removed

5. If you change chapter content (regions, systems, people, events):
   - Ensure the change is reflected in the chapter-level arrays
   - Ensure regional balance commitments in regionalBalance match what appears in chapters

6. If you change chapter count or order:
   - Renumber chapters sequentially from 1 across all parts
   - The system will normalize numbering — provide your best numbering
   - Update all cross-references to chapter numbers in cp2Resolutions

7. If you change boundaries:
   - Update openingDate, closingDate, openingBoundaryRationale, closingBoundaryRationale
   - Update chapter chronologies to match
   - Update the structuralEscalationResolution if it referenced the old boundaries

8. If you resolve a previously unresolved CP2 finding:
   - Add a new CP2Resolution entry (do not overwrite existing ones unless the auditor asked)

---

WHAT A REVISION IS NOT

× Restating the same claim with more formal language
× Copying the chapter title into the purpose field
× Adding "specifically" or "carefully examines" to an existing sentence
× Splitting one vague purpose into two vague purposes

A revision that does not add historical substance is not a revision.

---

OUTPUT

Return a complete CP3StructuralFreeze.

All fields required.
Chapters must have non-empty purpose and sourceEnvironment.
Numbering will be normalized by the system after your output.
`.trim();
}

export function buildCp3ReviserInput(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  currentCp3: CP3StructuralFreeze;
  failedCriteria: AuditCriterion[];
  revisionInstructions: string[];
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): string {
  const {
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    currentCp3,
    failedCriteria,
    revisionInstructions,
    adjacentVolumeContext,
    revisionNumber,
  } = options;

  const sections: string[] = [
    `REVISION NUMBER: ${revisionNumber}`,
    `\n--- FAILED CRITERIA ---\n${JSON.stringify(failedCriteria, null, 2)}`,
    `\n--- REVISION INSTRUCTIONS ---\n${revisionInstructions.map((inst, i) => `${i + 1}. ${inst}`).join("\n")}`,
    `\n--- CURRENT CP3 STRUCTURAL FREEZE ---\n${JSON.stringify(currentCp3, null, 2)}`,
    `\n--- CP0 RAW TEXT ---\n${rawCp0Text}`,
    `\n--- CP0 ASSESSMENT ---\n${JSON.stringify(cp0Assessment, null, 2)}`,
    `\n--- APPROVED CP1 DISCOVERY ---\n${JSON.stringify(approvedCp1, null, 2)}`,
    `\n--- APPROVED CP2 STRESS TEST ---\n${JSON.stringify(approvedCp2, null, 2)}`,
  ];

  if (adjacentVolumeContext) {
    sections.push(`\n--- ADJACENT VOLUME CONTEXT ---\n${adjacentVolumeContext}`);
  }

  return sections.join("\n");
}
