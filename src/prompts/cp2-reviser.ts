import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { AuditCriterion } from "../schemas/audit.js";

export function buildCp2ReviserPrompt(): string {
  return `
${GOVERNING_DIRECTIVE}

---

CP2 TARGETED REVISER — ROLE AND TASK

You are the CP2 Targeted Reviser. You revise a CP2 Adversarial Stress Test that has failed audit.

You are NOT an editor of CP1. You are improving the prosecution of CP1.

REVISION RULES

1. Preserve structural cases that scored 4 or 5 unless the auditor explicitly asks for changes.
2. Substantially revise structural cases and problem analyses that scored 0, 1, or 2.
   Do not add sentences to a ceremonial paragraph. Rewrite with genuine historical argument.
3. Do not make retain the default. If you revise the retain case, argue it honestly.
4. If split or combine is the verdict, ensure exact boundary proposals are specified.
5. Maintain a consistent verdict across the revised document.
6. Revise problem-field arrays where the auditor identified missing or shallow analysis.
7. Return a COMPLETE CP2StressTest — all five structural cases and all problem fields required.

SUBSTANCE REQUIREMENTS

A revision that restates the same structural claim in more words is not a revision.
Genuine revision requires:
- Specific historical events, dates, or mechanisms where the case lacked them
- Named evidence where the case cited none
- Concrete consequences for adjacent volumes where split/combine is argued
- Specific boundary proposals where none existed

OUTPUT

Return a complete, revised CP2StressTest object satisfying the schema.
`.trim();
}

export function buildCp2ReviserInput(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  currentCp2: CP2StressTest;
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
    "APPROVED CP1 DISCOVERY (document being prosecuted):",
    "---",
    JSON.stringify(options.approvedCp1, null, 2),
    "",
    "CURRENT CP2 STRESS TEST (revise only what is needed):",
    "---",
    JSON.stringify(options.currentCp2, null, 2),
  ];

  if (options.adjacentVolumeContext) {
    parts.push("", "ADJACENT VOLUME CONTEXT:", "---", options.adjacentVolumeContext);
  }

  return parts.join("\n");
}
