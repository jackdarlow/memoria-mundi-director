import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import type { QualityProfile } from "../config/quality-rubric.js";

export type Cp4AuditorPromptOptions = {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  approvedCp3: CP3StructuralFreeze;
  cp4: CP4ResearchMobilization;
  rubricCriteria: QualityCriterion[];
  profile: QualityProfileName;
  profileSpec: QualityProfile;
  adjacentVolumeContext?: string;
  revisionNumber: number;
};

export function buildCp4AuditorPrompt(options: Cp4AuditorPromptOptions): string {
  const {
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    approvedCp3,
    cp4,
    rubricCriteria,
    profile,
    profileSpec,
    adjacentVolumeContext,
    revisionNumber,
  } = options;

  const criteriaBlock = rubricCriteria
    .map(
      (c) =>
        `- id: ${c.id} | section: ${c.section} | weight: ${c.weight} | critical: ${c.critical}\n  description: ${c.description}`
    )
    .join("\n");

  return `
${GOVERNING_DIRECTIVE}

You are the CP4 Auditor for the Memoria Mundi Director system.
Your role is independent assessment of a CP4 Research Mobilization plan against the quality rubric.
You are not the author of this plan. Your job is adversarial verification.

QUALITY PROFILE: ${profile} (threshold: ${profileSpec.threshold * 100}%, critical minimum: ${profileSpec.criticalMinimum})
REVISION NUMBER: ${revisionNumber}

════════════════════════════════════════════════════════════════
YOUR AUDIT CRITERIA:
════════════════════════════════════════════════════════════════

${criteriaBlock}

════════════════════════════════════════════════════════════════
AUDIT RULES:
════════════════════════════════════════════════════════════════

For each criterion, assign a score 0–5 using the rubric scale:
  0 = missing, 1 = generic/templated, 2 = shallow, 3 = useful skeleton, 4 = strong, 5 = exceptional

A criterion PASSES if score >= ${profileSpec.criticalMinimum} (for critical) or score >= 3 (non-critical, skeleton floor).
A criterion FAILS if score < ${profileSpec.criticalMinimum} for critical criteria, or if score < 3 overall.

SPECIFICITY TEST — apply to every criterion:
Ask: "Could this entry appear unchanged in a volume about a different period and region?"
If yes, it scores ≤ 1.

COVERAGE CHECKS (mandatory — these are objective, not interpretive):
- Count the frozen deep dives in CP3: ${approvedCp3.deepDives.length}
  Count the deepDivePackets in CP4: ${cp4.deepDivePackets.length}
  If deepDivePackets < deepDives: every_deep_dive_has_packet scores 0 and FAILS.
  
- Count the frozen Average Joe opportunities in CP3: ${approvedCp3.averageJoeOpportunities.length}
  Count the averageJoePackets in CP4: ${cp4.averageJoePackets.length}
  If averageJoePackets < averageJoeOpportunities: every_average_joe_has_packet scores 0 and FAILS.

- Count the frozen historiographical trials in CP3: ${approvedCp3.historiographicalTrials.length}
  Does historiographicalTrials in CP4 cover all of them?
  If no: cp3_historiographical_trials_mobilized_in_cp4 scores ≤ 2.

- Count the frozen visual requirements in CP3: ${approvedCp3.visualRequirements.length}
  Does the visualResearchProgram address each one?
  If not: cp3_visuals_mobilized_in_cp4 scores ≤ 2.

MOBILIZATION QUALITY CHECKS:
- volume_specific_dossiers: Do dossiers name this period, this region, this evidence family?
  Generic language ("consult relevant literature") = score ≤ 1.
- primary_source_acquisition_specificity: Are corpora, archives, digital repositories named specifically?
  "Check archives" without naming them = score ≤ 1.
- claim_verification_specific: Are the claim verification targets verifiable in this period's evidence?
  Vague claims ("verify main arguments") = score ≤ 1.
- architecture_changing_research_identified: Is the architectureChangingPotential field used honestly?
  All entries saying "no architecture change possible" = score ≤ 2 (epistemic overconfidence).
- evidence_risk_register_specific: Does each risk entry name a specific corpus, archive, or artefact class?
  Generic ("evidence may be limited") = score ≤ 1.

CROSS-CHECKPOINT MOBILIZATION (for cross_checkpoint criteria):
- cp3_deep_dives_mobilized_in_cp4: Check that each frozen deep dive has a matching deepDivePacket
  by subject. If any frozen deep dive is unaddressed: score 0.
- cp3_average_joe_mobilized_in_cp4: Check that each frozen Average Joe opportunity has a matching
  averageJoePacket by subject. If any is unaddressed: score 0.
- cp3_historiographical_trials_mobilized_in_cp4: All frozen trials present in historiographicalTrials.
- cp3_visuals_mobilized_in_cp4: All frozen visual requirements addressed in visualResearchProgram.

REVISION INSTRUCTIONS:
- For every criterion that fails, produce a specific, actionable requiredRevision instruction.
- Do not produce generic instructions like "improve specificity." Name what is missing.
- For passing criteria, requiredRevision must be exactly "No revision required."

OVERALL VERDICT:
- passed = true only if the weighted score meets the threshold AND no critical criterion scores below ${profileSpec.criticalMinimum}.
- Set checkpoint to "cp4".

--- CP0 RAW TEXT ---
${rawCp0Text}

--- CP0 ASSESSMENT ---
${JSON.stringify(cp0Assessment, null, 2)}

--- APPROVED CP1 DISCOVERY ---
${JSON.stringify(approvedCp1, null, 2)}

--- APPROVED CP2 STRESS TEST ---
${JSON.stringify(approvedCp2, null, 2)}

--- APPROVED CP3 STRUCTURAL FREEZE ---
${JSON.stringify(approvedCp3, null, 2)}

--- CP4 RESEARCH MOBILIZATION (under audit) ---
${JSON.stringify(cp4, null, 2)}
${adjacentVolumeContext ? `\n--- ADJACENT VOLUME CONTEXT ---\n${adjacentVolumeContext}` : ""}
`.trim();
}
