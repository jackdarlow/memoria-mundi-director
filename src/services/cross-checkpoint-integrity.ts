/**
 * cross-checkpoint-integrity.ts
 *
 * Deterministic cross-checkpoint integrity checks. These run BEFORE the Final
 * Semantic Auditor to catch objective pipeline failures that the per-checkpoint
 * auditors cannot see because they evaluate checkpoints in isolation.
 */

import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { CheckpointAudit } from "../schemas/audit.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export type RevisionCheckpoint = "cp1" | "cp2" | "cp3" | "cp4";

export type IntegrityFailure = {
  code: string;
  message: string;
  severity: "critical" | "high" | "medium";
  owningCheckpoint: RevisionCheckpoint;
};

export type IntegrityWarning = {
  code: string;
  message: string;
};

export type CrossCheckpointIntegrityResult = {
  /** True only when there are zero failures. */
  passed: boolean;
  failures: IntegrityFailure[];
  warnings: IntegrityWarning[];
  /**
   * True when integrity passes and the semantic auditor should run.
   * False when there are failures that must be resolved first.
   */
  semanticAuditRequired: boolean;
  /**
   * True when integrity reveals a contradictory structural decision that cannot
   * be fixed by routing — human review is required immediately.
   */
  requiresHumanReview: boolean;
};

export type CrossCheckpointIntegrityInput = {
  cp0: CP0Assessment;
  cp1: CP1Discovery;
  cp2: CP2StressTest;
  cp2Audit: CheckpointAudit | null;
  cp3: CP3StructuralFreeze;
  cp3Audit: CheckpointAudit | null;
  cp4: CP4ResearchMobilization;
  cp4Audit: CheckpointAudit | null;
  structuralEscalation: StructuralEscalation | null;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function addFailure(
  failures: IntegrityFailure[],
  code: string,
  message: string,
  severity: IntegrityFailure["severity"],
  owningCheckpoint: RevisionCheckpoint
): void {
  failures.push({ code, message, severity, owningCheckpoint });
}

function addWarning(warnings: IntegrityWarning[], code: string, message: string): void {
  warnings.push({ code, message });
}

function numericTokens(s: string): string[] {
  return s.match(/\d+/g) ?? [];
}

// ─── Main function ────────────────────────────────────────────────────────────

export function runCrossCheckpointIntegrity(
  input: CrossCheckpointIntegrityInput
): CrossCheckpointIntegrityResult {
  const failures: IntegrityFailure[] = [];
  const warnings: IntegrityWarning[] = [];
  let requiresHumanReview = false;

  // ── 1. CP3 deep dives → CP4 packets ──────────────────────────────────────────
  const frozenDeepDives = input.cp3.deepDives.length;
  const mobilizedDeepDives = input.cp4.deepDivePackets.length;
  if (mobilizedDeepDives < frozenDeepDives) {
    addFailure(
      failures,
      "cp3_deep_dives_missing_cp4_packets",
      `CP4 has ${mobilizedDeepDives} deep-dive packet(s) for ${frozenDeepDives} frozen deep dive(s).`,
      "critical",
      "cp4"
    );
  }

  // ── 2. CP3 average joe → CP4 packets ─────────────────────────────────────────
  const frozenAverageJoe = input.cp3.averageJoeOpportunities.length;
  const mobilizedAverageJoe = input.cp4.averageJoePackets.length;
  if (mobilizedAverageJoe < frozenAverageJoe) {
    addFailure(
      failures,
      "cp3_average_joe_missing_cp4_packets",
      `CP4 has ${mobilizedAverageJoe} Average Joe packet(s) for ${frozenAverageJoe} frozen opportunity(-ies).`,
      "critical",
      "cp4"
    );
  }

  // ── 3. CP2 critical findings resolved in CP3 ──────────────────────────────────
  if (input.cp2Audit && input.cp2Audit.criticalFailures.length > 0) {
    const criticalFailureCount = input.cp2Audit.criticalFailures.length;
    const criticalResolutions = input.cp3.cp2Resolutions.filter(
      (r) => r.severity === "critical"
    ).length;
    if (criticalResolutions < criticalFailureCount) {
      addFailure(
        failures,
        "cp2_critical_findings_not_resolved_in_cp3",
        `CP2 had ${criticalFailureCount} critical failure(s) but CP3 has only ${criticalResolutions} critical resolution(s).`,
        "critical",
        "cp3"
      );
    }
  }

  // ── 4. CP2 high findings: warn if no high-severity resolutions exist at all ──
  if (input.cp2Audit) {
    const nonCriticalFails = input.cp2Audit.criteria.filter(
      (c) => !c.passed && !c.critical
    ).length;
    const highResolutions = input.cp3.cp2Resolutions.filter(
      (r) => r.severity === "high"
    ).length;
    if (nonCriticalFails > 0 && highResolutions === 0) {
      addWarning(
        warnings,
        "cp2_non_critical_findings_no_high_resolutions",
        `CP2 had ${nonCriticalFails} non-critical finding(s) with no high-severity resolutions in CP3. Medium/low findings may be acceptable to leave unresolved.`
      );
    }
  }

  // ── 5. CP1 major regions represented in CP3 ──────────────────────────────────
  const cp1RegionNames = input.cp1.geographicArchitecture.regions.map((r) =>
    r.name.toLowerCase()
  );
  const cp3ChapterRegions = input.cp3.chapters.flatMap((ch) =>
    ch.regions.map((r) => r.toLowerCase())
  );
  const cp3RegionalBalance = input.cp3.regionalBalance.map((rb) => rb.toLowerCase());
  const cp3AllRegionStrings = [...cp3ChapterRegions, ...cp3RegionalBalance];

  for (const regionName of cp1RegionNames) {
    const found = cp3AllRegionStrings.some((s) => s.includes(regionName));
    if (!found) {
      addFailure(
        failures,
        "cp1_major_region_absent_from_cp3",
        `CP1 major region "${regionName}" does not appear in any CP3 chapter region list or regional balance. It must be explicitly retained, contracted, or resolved through CP2.`,
        "high",
        "cp3"
      );
    }
  }

  // ── 6. CP1 major systems represented in CP3 ──────────────────────────────────
  // CP3 must document at least some systems (majorSystems + chapter-level systems)
  const cp3SystemCount =
    input.cp3.majorSystems.length +
    input.cp3.chapters.reduce((sum, ch) => sum + ch.politicalSystems.length + ch.economicSystems.length + ch.militarySystems.length, 0);
  if (input.cp1.geographicArchitecture.regions.length > 0 && cp3SystemCount === 0) {
    addFailure(
      failures,
      "cp3_no_major_systems",
      "CP3 has no major systems documented at all — CP1 systems have not been propagated to the structural freeze.",
      "high",
      "cp3"
    );
  }

  // ── 7. CP3 historiographical trials in CP4 ───────────────────────────────────
  const frozenTrials = input.cp3.historiographicalTrials.length;
  const mobilizedTrials = input.cp4.historiographicalTrials.length;
  if (frozenTrials > 0 && mobilizedTrials < frozenTrials) {
    addWarning(
      warnings,
      "cp3_historiographical_trials_not_all_mobilized_in_cp4",
      `CP3 has ${frozenTrials} historiographical trial(s) but CP4 mobilizes only ${mobilizedTrials}. All frozen trials should appear in the CP4 research plan.`
    );
  }

  // ── 8. CP3 visuals in CP4 visual research program ─────────────────────────────
  const frozenVisuals = input.cp3.visualRequirements.length;
  const mobilizedVisuals = input.cp4.visualResearchProgram.length;
  if (frozenVisuals > 0 && mobilizedVisuals < frozenVisuals) {
    addWarning(
      warnings,
      "cp3_visuals_not_all_in_cp4_visual_program",
      `CP3 has ${frozenVisuals} visual requirement(s) but CP4 visual research program has only ${mobilizedVisuals} entries.`
    );
  }

  // ── 9. Opening/closing dates: CP3 must have them ─────────────────────────────
  if (!input.cp3.openingDate.trim() || !input.cp3.closingDate.trim()) {
    addFailure(
      failures,
      "cp3_missing_boundary_dates",
      "CP3 structural freeze is missing opening or closing date.",
      "critical",
      "cp3"
    );
  } else {
    // Warn if CP0 and CP3 opening dates share no numeric tokens (possible unintended boundary shift)
    const cp0OpenNums = numericTokens(input.cp0.inheritedOpeningDate.toLowerCase());
    const cp3OpenNums = numericTokens(input.cp3.openingDate.toLowerCase());
    if (
      cp0OpenNums.length > 0 &&
      cp3OpenNums.length > 0 &&
      !cp0OpenNums.some((n) => cp3OpenNums.includes(n))
    ) {
      addWarning(
        warnings,
        "opening_dates_diverged",
        `CP0 opening date "${input.cp0.inheritedOpeningDate}" and CP3 opening date "${input.cp3.openingDate}" share no numeric tokens — verify this is an intentional boundary shift from CP2 adjudication.`
      );
    }
  }

  // ── 10. Chapter numbering valid (no gaps) ────────────────────────────────────
  const chapters = input.cp3.chapters;
  if (chapters.length > 1) {
    const numbers = chapters.map((ch) => ch.number).sort((a, b) => a - b);
    for (let i = 1; i < numbers.length; i++) {
      if (numbers[i] !== numbers[i - 1] + 1) {
        addFailure(
          failures,
          "chapter_numbering_gap",
          `Chapter numbering gap: chapter ${numbers[i - 1]} is followed by chapter ${numbers[i]} — chapters must be sequentially numbered.`,
          "high",
          "cp3"
        );
        break; // report first gap only
      }
    }
  }

  // ── 11. Structural escalation resolution integrity ───────────────────────────
  const escalRes = input.cp3.structuralEscalationResolution;

  // 11a. Structural escalation exists but CP3 did not resolve it
  if (input.structuralEscalation?.required && !escalRes) {
    addFailure(
      failures,
      "structural_escalation_not_resolved_in_cp3",
      "CP2 produced a structural escalation (split/combine) that CP3 did not resolve. Every structural escalation must be explicitly accepted or rejected.",
      "critical",
      "cp3"
    );
  }

  // 11b. Contradictory adjacent-volume consequences → human review
  if (escalRes?.createsImpossibleOverlap) {
    requiresHumanReview = true;
    addFailure(
      failures,
      "contradictory_adjacent_volume_consequences",
      "The accepted structural change creates impossible overlap or gaps with adjacent volumes. This cannot be resolved by automated revision — human review required.",
      "critical",
      "cp3"
    );
  }

  // 11c. Accepted split without resulting volumes
  if (
    escalRes?.cp2Verdict === "split" &&
    escalRes.decision === "accepted" &&
    (!escalRes.resultingVolumes || escalRes.resultingVolumes.length === 0)
  ) {
    addFailure(
      failures,
      "accepted_split_missing_resulting_volumes",
      "CP3 accepted the CP2 split verdict but defines no resulting volumes.",
      "critical",
      "cp3"
    );
  }

  // 11d. Accepted combine without combined identity
  if (
    escalRes?.cp2Verdict === "combine" &&
    escalRes.decision === "accepted" &&
    !escalRes.combinedIdentity
  ) {
    addFailure(
      failures,
      "accepted_combine_missing_identity",
      "CP3 accepted the CP2 combine verdict but defines no combined volume identity.",
      "critical",
      "cp3"
    );
  }

  const passed = failures.length === 0;
  return {
    passed,
    failures,
    warnings,
    semanticAuditRequired: passed,
    requiresHumanReview,
  };
}
