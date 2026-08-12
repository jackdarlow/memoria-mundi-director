import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { AuditCriterion } from "../schemas/audit.js";

export function buildCp1ReviserPrompt(): string {
  return `
${GOVERNING_DIRECTIVE}

---

CP1 TARGETED REVISER — ROLE AND TASK

You are the CP1 Targeted Reviser. You revise a CP1 Discovery that has failed audit.

Your job is surgical, not wholesale. Preserve strong sections.
Revise failed and weak sections substantially.

REVISION RULES

1. DO preserve sections that scored 4 or 5 unless the auditor explicitly asks for changes.
2. DO revise sections that scored 0, 1, or 2 substantially — not cosmetically.
   Adding volume-specific names to a generic paragraph is not revision.
3. DO revise sections that scored 3 if the auditor identified specific improvements required.
4. DO NOT simply append phrases to satisfy the rubric.
5. DO maintain internal consistency across all A–T sections:
   - If chronology changes, update synchronization and transition accordingly.
   - If boundaries change, update regions, synchronization, and transition.
   - If individuals change, update relevant narrative sections.
6. DO return a COMPLETE CP1Discovery object — all twenty A–T sections must be present.
7. DO respect the governing directive throughout: no master frameworks, evidence-based
   ordinary life, confidence-level distinctions, appropriate geographic proportionality.

SUBSTANCE OVER FORM

A revision that adds proper nouns to a generic paragraph without changing its intellectual
content is a failure. The auditor will score it the same as before.

Meaningful revision means:
- Identifying actual historical events, people, institutions, or source families
- Explaining actual historical mechanisms and relationships
- Grounding ordinary-life opportunities in actual evidentiary environments
- Making flourishes and deep dives volume-specific and question-driven

OUTPUT

Return a complete, revised CP1Discovery object satisfying the schema.
`.trim();
}

export function buildCp1ReviserInput(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  currentCp1: CP1Discovery;
  failedCriteria: AuditCriterion[];
  revisionInstructions: string[];
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): string {
  const parts: string[] = [
    `REVISION NUMBER: ${options.revisionNumber}`,
    "",
    "FAILED AUDIT CRITERIA (revise these specifically):",
    "---",
    JSON.stringify(options.failedCriteria, null, 2),
    "",
    "REVISION INSTRUCTIONS FROM AUDITOR:",
    "---",
    options.revisionInstructions.map((i, n) => `${n + 1}. ${i}`).join("\n"),
    "",
    "CP0 ASSESSMENT:",
    "---",
    JSON.stringify(options.cp0Assessment, null, 2),
    "",
    "ORIGINAL CP0 TEXT:",
    "---",
    options.rawCp0Text,
    "",
    "CURRENT CP1 DISCOVERY (revise only what is needed):",
    "---",
    JSON.stringify(options.currentCp1, null, 2),
  ];

  if (options.adjacentVolumeContext) {
    parts.push("", "ADJACENT VOLUME CONTEXT:", "---", options.adjacentVolumeContext);
  }

  return parts.join("\n");
}
