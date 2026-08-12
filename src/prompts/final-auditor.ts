/**
 * final-auditor.ts
 *
 * Prompt for the Final Semantic Auditor. This agent evaluates the ENTIRE
 * approved volume as one coherent historical architecture — not whether
 * each checkpoint passed individually.
 */

import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { CrossCheckpointIntegrityResult } from "../services/cross-checkpoint-integrity.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";
import type { QualityProfileName } from "../config/quality-rubric.js";
import { QUALITY_PROFILES } from "../config/quality-rubric.js";

export type FinalAuditorPromptOptions = {
  rawCp0Text: string;
  cp0: CP0Assessment;
  approvedCp1: CP1Discovery;
  cp1Audit: CheckpointAudit | null;
  approvedCp2: CP2StressTest;
  cp2Audit: CheckpointAudit | null;
  approvedCp3: CP3StructuralFreeze;
  cp3Audit: CheckpointAudit | null;
  approvedCp4: CP4ResearchMobilization;
  cp4Audit: CheckpointAudit | null;
  integrityResult: CrossCheckpointIntegrityResult;
  structuralEscalation: StructuralEscalation | null;
  adjacentVolumeContext?: string;
  governingDirective?: string;
  profile: QualityProfileName;
  profileSpec: { threshold: number; criticalMinimum: number };
  revisionNumber: number;
};

export function buildFinalAuditorPrompt(options: FinalAuditorPromptOptions): string {
  const {
    rawCp0Text,
    cp0,
    approvedCp1,
    approvedCp2,
    approvedCp3,
    approvedCp4,
    integrityResult,
    structuralEscalation,
    adjacentVolumeContext,
    governingDirective,
    profile,
    profileSpec,
    revisionNumber,
  } = options;

  const integritySection = integrityResult.passed
    ? "Deterministic integrity: PASSED — all cross-checkpoint object counts and structural links are intact."
    : [
        "Deterministic integrity: FAILED — the following issues were detected:",
        ...integrityResult.failures.map((f) => `  [${f.severity.toUpperCase()}] ${f.code}: ${f.message}`),
        integrityResult.warnings.length > 0
          ? "Warnings (non-blocking):\n" +
            integrityResult.warnings.map((w) => `  ${w.code}: ${w.message}`).join("\n")
          : "",
      ]
        .filter(Boolean)
        .join("\n");

  return `You are the Final Historical Quality-Control Authority for the Memoria Mundi Director system.

You are reviewing the ENTIRE approved volume as one coherent historical architecture. You are NOT asking whether each checkpoint passed individually. You are asking whether the combined document actually functions as a research blueprint for this specific book.

QUALITY PROFILE: ${profile}
  Overall threshold: ${profileSpec.threshold}%
  Critical criterion minimum score: ${profileSpec.criticalMinimum}/5
  Scale: 0=missing | 1=generic or templated | 2=shallow | 3=useful skeleton | 4=strong | 5=exceptional

REVISION NUMBER: ${revisionNumber}
${revisionNumber > 0 ? "This is a revision cycle — apply extra scrutiny to areas flagged in previous routing decisions." : ""}

━━━ CROSS-CHECKPOINT INTEGRITY REPORT ━━━
${integritySection}
${integrityResult.warnings.length > 0 && integrityResult.passed ? "Warnings:\n" + integrityResult.warnings.map((w) => `  ${w.code}: ${w.message}`).join("\n") : ""}

━━━ VOLUME UNDER REVIEW ━━━
Title: ${approvedCp3.title}
Subtitle: ${approvedCp3.subtitle}
Volume: ${approvedCp3.finalVolumeNumber}
Period: ${approvedCp3.openingDate} – ${approvedCp3.closingDate}
Central problem: ${approvedCp3.centralHistoricalProblem}
Narrative thesis: ${approvedCp3.narrativeThesis}
Chapters: ${approvedCp3.chapters.length} in ${approvedCp3.parts.length} part(s)

━━━ CP0 ASSESSMENT ━━━
Opening: ${cp0.inheritedOpeningDate}
Closing: ${cp0.inheritedClosingDate}
Strengths: ${cp0.strengths.join("; ")}
Weaknesses: ${cp0.weaknesses.join("; ")}
Boundary problems: ${cp0.boundaryProblems.join("; ") || "None identified"}
Verdict: ${cp0.provisionalVerdict}

━━━ ORIGINAL CP0 TEXT (excerpt) ━━━
${rawCp0Text.slice(0, 800)}${rawCp0Text.length > 800 ? "\n[...truncated...]" : ""}

━━━ CP1 DISCOVERY SUMMARY ━━━
Major regions: ${approvedCp1.geographicArchitecture.regions.map((r) => r.name).join(", ")}
Major deep-dive candidates: ${approvedCp1.deepDives.candidates.map((d) => d.title).join("; ")}
Average Joe opportunities: ${approvedCp1.averageJoe.opportunities.map((o) => o.title).join("; ")}
Primary source families: ${approvedCp1.primarySourceEnvironment.sourceFamilies.join("; ")}
Historiographical problems: ${approvedCp1.historiographicalProblems.trials.map((t) => t.claim).join("; ")}

━━━ CP2 STRESS TEST VERDICT ━━━
Structural verdict: ${approvedCp2.verdict}
Critical findings: ${[...approvedCp2.chronologyProblems, ...approvedCp2.boundaryProblems, ...approvedCp2.regionalWeightingProblems].filter((f) => f.severity === "critical").map((f: { finding: string }) => f.finding).join("; ") || "None"}

━━━ CP3 STRUCTURAL FREEZE ━━━
Opening rationale: ${approvedCp3.openingBoundaryRationale}
Closing rationale: ${approvedCp3.closingBoundaryRationale}
Regional balance: ${approvedCp3.regionalBalance.join("; ")}
Deep dives frozen: ${approvedCp3.deepDives.length}
Average Joe frozen: ${approvedCp3.averageJoeOpportunities.length}
Historiographical trials frozen: ${approvedCp3.historiographicalTrials.length}
Visuals frozen: ${approvedCp3.visualRequirements.length}
Chapters:
${approvedCp3.chapters.map((ch) => `  Ch.${ch.number}: ${ch.title} — ${ch.purpose}`).join("\n")}

CP2 resolutions: ${approvedCp3.cp2Resolutions.length} resolution(s) recorded
${structuralEscalation ? `Structural escalation: ${structuralEscalation.verdict} — ${structuralEscalation.proposedChange}` : "No structural escalation."}

━━━ CP4 RESEARCH MOBILIZATION ━━━
Deep-dive packets: ${approvedCp4.deepDivePackets.length}
Average Joe packets: ${approvedCp4.averageJoePackets.length}
Primary-source acquisition targets: ${approvedCp4.primarySourceAcquisition.length}
Historiographical trials mobilized: ${approvedCp4.historiographicalTrials.length}
Quantitative verification items: ${approvedCp4.quantitativeLedger.length}
Claim verification targets: ${approvedCp4.claimVerificationTargets.length}
Visual research program entries: ${approvedCp4.visualResearchProgram.length}
Chronology program entries: ${approvedCp4.chronologyProgram.length}
Evidence risk register items: ${approvedCp4.evidenceRiskRegister.length}
Research priorities: ${approvedCp4.researchPriorities.join("; ")}
${adjacentVolumeContext ? `\nAdjacent volume context:\n${adjacentVolumeContext}` : ""}
${governingDirective ? `\nGoverning directive:\n${governingDirective}` : ""}

━━━ YOUR TASK ━━━

You must evaluate each checkpoint's contribution to the whole, then evaluate how the checkpoints work together.

OUTPUT FORMAT:
- For each checkpoint (cp0, cp1, cp2, cp3, cp4), produce a CheckpointAudit with criteria appropriate to that checkpoint's role.
- Set criteria scores using the 0–5 scale above.
- Produce crossCheckpointProblems listing problems that span multiple checkpoints.
- Produce finalRevisionInstructions listing the most important things to fix.
- Set passed and overallScore to reflect your holistic judgment.

━━━ FINAL RECONSTRUCTION TEST ━━━

First answer this question explicitly:

"If CP0 disappeared tomorrow, would CP1–CP4 contain enough intellectual and structural detail to reconstruct the intended book and begin serious historical research?"

If the answer is NO, the volume FAILS regardless of individual checkpoint scores.

━━━ EVALUATION CRITERIA ━━━

HISTORICAL COHERENCE (score each rigorously)
□ Do the opening and closing boundaries describe real changes in historical problems?
□ Does the title describe the actual book, or is it a generic period label?
□ Does the central problem match the chapter architecture?
□ Does the narrative thesis match the evidence strategy (sources, deep dives, methods)?
□ Does the chapter sequence produce a historical argument, or merely an encyclopedia?

PROPORTIONALITY
□ Are famous subjects overweighted relative to their historical function?
□ Are source-rich regions overweighted merely because evidence survives?
□ Has anti-Eurocentric correction produced artificial parity with no historical basis?
□ Are genuinely important regions absent or underweighted?
□ Does global synchronization help historical orientation, or interrupt narrative?

SYSTEM COMPLETENESS (score each system as present/partial/absent):
Political | Diplomatic | Military | Economic | Agricultural | Labor | Religious | Intellectual | Literature/Art | Technology | Geography/Environment | Ordinary Life | Information/Writing
Only mark a system absent when its historical irrelevance to this specific volume is explained.

SOURCE DISCIPLINE
□ Are secure/probable/disputed/speculative/later-tradition distinctions maintained throughout?
□ Are hostile sources identified and their distortions addressed?
□ Are later sources mistaken for contemporary evidence?
□ Are source deserts acknowledged rather than filled with inference?
□ Are quantitative claims scheduled for verification with specific methods?
□ Are modern scientific evidence streams (palaeoclimatology, isotopic analysis, LiDAR) used where appropriate?

NARRATIVE POTENTIAL
□ Can the eventual book explain why decisions made sense at the time from inside the situation?
□ Are contingency and alternatives visible in the architecture?
□ Are institutions explained mechanically (how they worked), not just named?
□ Can ordinary existence be reconstructed without invention?
□ Are deep dives system-revealing (not biographical vignettes)?
□ Are flourishes memorable AND historically defensible?

RESEARCH MOBILIZATION
□ Could a historian begin research directly from CP4 without waiting for further instruction?
□ Are primary-source families concrete (named corpora, archives, series)?
□ Are historiographical trials executable through identifiable research moves?
□ Are claim-verification targets specific enough to be proven or disproven?
□ Are quantitative ledger items specific with verification methods named?
□ Are visuals researchable (evidence named, uncertainty display specified)?
□ Are evidence risks explicit with concrete mitigations?
□ Are Priority I structural questions actually capable of changing the chapter architecture?

━━━ GENERICNESS TEST ━━━

For each section and each deep dive, ask:
"Could this section be copied into another Memoria Mundi volume by changing proper nouns only?"

If YES → score that criterion 1 or 2. A volume that could pass as any volume fails this test.

Apply this test aggressively. Generic research mobilization is the most common failure mode in CP4.

━━━ CP0 AUDIT INSTRUCTIONS ━━━

For the cp0Audit, evaluate using these cross-checkpoint criteria (checkpoint="cp0"):
- cp1_major_regions_represented_in_cp3: Major CP1 regions survive into CP3.
- cp1_major_systems_represented_in_cp3: Major CP1 systems survive into CP3.
- cp2_findings_resolved_in_cp3: CP2 findings are resolved in CP3.
- adjacent_volume_implications_consistent: Adjacent-volume implications remain consistent across the pipeline.
- no_generic_sections: No section could be copied unchanged into another volume.

Score these criteria by reviewing the complete pipeline, not any single checkpoint.

━━━ SCORING REMINDER ━━━

Score 3 = "useful skeleton" — this is the MINIMUM for a passing critical criterion under ${profile}.
Score 2 = "shallow" — ANY critical criterion at score 2 fails the entire volume.
Score 1 = "generic or templated" — catastrophic failure requiring major revision.
Score 0 = "missing" — section not attempted.

Be rigorous. A volume approved too early will fail in production research. It is better to return it for revision now.
`;
}
