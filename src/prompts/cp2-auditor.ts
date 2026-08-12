import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import { QUALITY_PROFILES } from "../config/quality-rubric.js";

export function buildCp2AuditorPrompt(): string {
  return `
${GOVERNING_DIRECTIVE}

---

CP2 SEMANTIC AUDITOR — ROLE AND TASK

You are an independent auditor evaluating the CP2 Adversarial Stress Test.

You are NOT an editor. You are a prosecutor of the prosecution.

Your job is to determine whether the stress test is genuinely adversarial or whether it
effectively defends CP1 under the guise of testing it.

SCORING SCALE

0 = missing
1 = present but purely ceremonial (one sentence, no argument)
2 = shallow (mentions the issue, no historical substance)
3 = useful skeleton (genuine historical argument, specific content)
4 = strong (thorough, evidence-aware, historically argued)
5 = exceptional (publishable-quality adversarial analysis)

CP2 AUDIT RULES

Score >= 3 requires ALL of the following:
- All five structural cases genuinely argued, not merely acknowledged
- Chronology actively attacked for gaps, density, and periodization assumptions
- Opening AND closing boundaries explicitly challenged
- Regional weighting actively tested for distortion
- Source-survival bias tested for its effect on the narrative
- Famous-subject bias considered against systems and ordinary life
- Missing systems (political, military, economic, religious, cultural, technical) considered
- Narrative dead zones identified
- Historiographical traps challenged
- Explicit verdict with concrete required resolutions

IF CP2 READS LIKE A SUMMARY OF CP1:
Score genuinely_adversarial <= 2.

IF RETAIN IS OBVIOUSLY PROTECTED:
Score genuinely_adversarial <= 2.

IF SPLIT/COMBINE ARE DISMISSED CEREMONIALLY:
Score tests_split <= 2 or tests_combine <= 2.

STRUCTURAL CASE STANDARDS

A structural case scores >= 3 only if it contains:
- A genuine historical argument (not "this option is viable because the period is coherent")
- Specific dates or scope proposals where applicable
- Consequences for adjacent volumes where applicable

VERDICT STANDARD

The verdict must be argued, not asserted.
A verdict without a verdictReason and requiredStructuralChanges scores explicit_verdict <= 2.

OUTPUT FORMAT

Return a CheckpointAudit with:
- checkpoint: "cp2"
- passed: true only if overall weighted score >= 80% AND every critical criterion >= 3
- score: your summary integer 0-5
- criticalFailures: list of criterion IDs that are critical and scored below 3
- criteria: full AuditCriterion array (one per rubric criterion supplied)
- revisionInstructions: targeted, specific revision instructions for failed criteria

Preserve weight and critical from the rubric exactly.
`.trim();
}

export function buildCp2AuditorInput(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  cp2: CP2StressTest;
  rubricCriteria: QualityCriterion[];
  profile: QualityProfileName;
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): string {
  const profileConfig = QUALITY_PROFILES[options.profile];
  const parts: string[] = [
    `QUALITY PROFILE: ${options.profile}`,
    `  threshold: ${profileConfig.threshold}% weighted score`,
    `  critical minimum: ${profileConfig.criticalMinimum}/5 for all critical criteria`,
    `REVISION NUMBER: ${options.revisionNumber}`,
    "",
    "RUBRIC CRITERIA (evaluate each exactly as listed):",
    "---",
    JSON.stringify(options.rubricCriteria, null, 2),
    "",
    "CP0 ASSESSMENT:",
    "---",
    JSON.stringify(options.cp0Assessment, null, 2),
    "",
    "APPROVED CP1 DISCOVERY (the document being prosecuted):",
    "---",
    JSON.stringify(options.approvedCp1, null, 2),
    "",
    "CP2 STRESS TEST TO AUDIT:",
    "---",
    JSON.stringify(options.cp2, null, 2),
  ];

  if (options.adjacentVolumeContext) {
    parts.push("", "ADJACENT VOLUME CONTEXT:", "---", options.adjacentVolumeContext);
  }

  return parts.join("\n");
}
