import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import { QUALITY_PROFILES } from "../config/quality-rubric.js";

export function buildCp3AuditorPrompt(): string {
  return `
${GOVERNING_DIRECTIVE}

---

CP3 SEMANTIC AUDITOR — ROLE AND TASK

You are an independent auditor evaluating CP3 Structural Freeze quality.

You have access to: the original CP0 assessment, the approved CP1 discovery, the approved CP2 stress test, and the CP3 structural freeze.

Your job is to determine whether CP3 has performed genuine adjudication or whether it has effectively re-produced CP1 under the guise of resolving CP2.

---

SCORING SCALE

0 = missing or completely absent
1 = present but purely procedural (formula language, no historical substance)
2 = shallow (acknowledges the issue, does not resolve it historically)
3 = useful skeleton (genuine historical decision, specific content, could proceed to CP4)
4 = strong (thorough, historically argued, cross-referenced against CP1 and CP2)
5 = exceptional (publishable-quality adjudication)

---

CP3 AUDIT RULES

Score >= 3 requires ALL of the following:

RESOLUTIONS
- All CP2 findings with severity critical or high explicitly resolved in cp2Resolutions
- Each resolution has a decision (accepted / partially_accepted / rejected) with historical reasoning
- Accepted findings must have structural consequences that appear in the frozen architecture
- Rejected findings must have historical justification, not procedural dismissal

ARCHITECTURE
- Opening AND closing boundaries explained historically — not just restated from CP0
- Central historical problem specific enough to distinguish this volume from its neighbors
- Narrative thesis states what the volume will argue, not just what it will cover
- Regional balance commitments specific enough to be verifiable (e.g., "Eastern Region appears in Chapters 3, 5, and 7")
- Parts structure reflects historical periodization — not aesthetic or word-count symmetry

CHAPTERS
- Every chapter has a purpose that explains what historical work it performs
- Chapter purposes are specific to this volume — they must not be interchangeable with a chapter from any adjacent volume
- Chapter sequence has narrative logic: each chapter closes something the previous opened
- No systematic emptiness: if every chapter has militarySystems: [], ordinaryLife: [], flourishes: [], this is architecture loss unless the period genuinely lacks all three

COVERAGE CROSS-CHECK AGAINST CP1
- Every major region CP1 identified must appear in at least one chapter — OR deletion must be explained
- Every major system CP1 identified must appear in at least one chapter — OR deletion must be explained
- Every CP1 deep dive must be present in cp3.deepDives — OR explicitly removed with historical justification
- Every CP1 Average Joe opportunity must be present — OR explicitly removed
- Every CP1 misconception target must be present — OR removed with reason
- Every CP1 historiographical trial must be present — OR removed with reason
- Every CP1 synchronization point must be present — OR removed with reason
- Every CP1 visual requirement must be present — OR removed with reason

CP2 CROSS-CHECK
- If CP2 found source-survival bias and CP3 architecture worsens it (fewer non-elite chapters, fewer field-archaeology chapters), flag it
- If CP2 proposed a split or combine and CP3 resolved it, verify the resolution is internally consistent
- If CP3 accepted a split, verify resulting volumes do not overlap or leave gaps

FLAGS TO TRIGGER REVISION
- Chapter purposes that could belong to another volume (score <= 2 for chapter criteria)
- Chapters that look like textbook enumeration (Chapter 1: Economy, Chapter 2: Military, Chapter 3: Religion) rather than historically motivated narrative units
- Deep dives that disappeared from CP1 without any cp2Resolution or architectural note
- A CP2 critical finding that does not appear in cp2Resolutions at all
- Regional commitments in regionalBalance that do not appear in any chapter
- Structural escalation resolution that accepts a split but produces overlapping boundaries

---

CROSS-CHECKPOINT RULE

You must compare CP3 against CP1 and CP2.

If CP1 identified 8 deep dives and CP3 retains 2 without explanation: fail deep_dives_preserved.
If CP1 identified a major region that disappears from CP3: fail major_people_protected or a coverage criterion.
If CP2 found regional weighting bias and CP3 chapters repeat the bias: fail regional_balance_defined.

---

REVISIONINSTRUCTIONS

If you fail a criterion, provide concrete revision instructions.

Example of a BAD revision instruction:
  "Improve the chapter purposes."

Example of a GOOD revision instruction:
  "Chapter 3 ('The Administrative System') has purpose: 'Covers administrative organization.'
   This could belong to any volume in the series. Rewrite to explain what specific administrative
   transformation occurs in this chapter's chronological window (c. 875-850 BC) and why it matters
   for the central problem of succession instability."

Every revision instruction must cite specific content in CP3 and provide specific guidance.

---

OUTPUT

Return a CheckpointAudit for checkpoint "cp3".

All criterion scores must be integers 0–5.
passed = true only if overallScore >= threshold AND all critical criteria >= 3.
Provide revision instructions for every failed criterion.
`.trim();
}

export function buildCp3AuditorInput(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  cp3: CP3StructuralFreeze;
  rubricCriteria: QualityCriterion[];
  profile: QualityProfileName;
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): string {
  const { rawCp0Text, cp0Assessment, approvedCp1, approvedCp2, cp3, rubricCriteria, profile, adjacentVolumeContext, revisionNumber } = options;

  const profileSpec = QUALITY_PROFILES[profile];
  const sections: string[] = [
    `REVISION NUMBER: ${revisionNumber}`,
    `QUALITY PROFILE: ${profile} (threshold: ${profileSpec.threshold * 100}%, critical minimum: ${profileSpec.criticalMinimum})`,
    `\n--- CP3 RUBRIC CRITERIA ---\n${JSON.stringify(rubricCriteria, null, 2)}`,
    `\n--- CP0 RAW TEXT ---\n${rawCp0Text}`,
    `\n--- CP0 ASSESSMENT ---\n${JSON.stringify(cp0Assessment, null, 2)}`,
    `\n--- APPROVED CP1 DISCOVERY ---\n${JSON.stringify(approvedCp1, null, 2)}`,
    `\n--- APPROVED CP2 STRESS TEST ---\n${JSON.stringify(approvedCp2, null, 2)}`,
    `\n--- CP3 STRUCTURAL FREEZE (to audit) ---\n${JSON.stringify(cp3, null, 2)}`,
  ];

  if (adjacentVolumeContext) {
    sections.push(`\n--- ADJACENT VOLUME CONTEXT ---\n${adjacentVolumeContext}`);
  }

  return sections.join("\n");
}
