/**
 * final-revision-router.ts
 *
 * Dependency-aware routing of Final Audit failures to the owning checkpoint.
 * Determines which checkpoint caused the failure, what downstream checkpoints
 * must be regenerated, and what revision instructions to pass to each reviser.
 */

import type { FinalAudit } from "../schemas/audit.js";
import type { CrossCheckpointIntegrityResult } from "./cross-checkpoint-integrity.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export type RevisionCheckpoint = "cp1" | "cp2" | "cp3" | "cp4";

export type FinalRevisionRoute = {
  /** The earliest checkpoint responsible for the failures. */
  owningCheckpoint: RevisionCheckpoint;
  /** All downstream checkpoints that must be regenerated after the revision. */
  downstreamCheckpoints: RevisionCheckpoint[];
  /** Targeted revision instructions for the owning checkpoint's reviser. */
  revisionInstructions: string[];
  /** Human-readable explanation of the routing decision. */
  reason: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const CHECKPOINT_ORDER: RevisionCheckpoint[] = ["cp1", "cp2", "cp3", "cp4"];

const DOWNSTREAM: Record<RevisionCheckpoint, RevisionCheckpoint[]> = {
  cp1: ["cp2", "cp3", "cp4"],
  cp2: ["cp3", "cp4"],
  cp3: ["cp4"],
  cp4: [],
};

/**
 * Maps integrity-failure codes to the checkpoint that owns the fix.
 * Failures about missing CP4 packets → CP4 reviser.
 * Failures about missing CP3 resolutions or region coverage → CP3 reviser.
 */
const INTEGRITY_FAILURE_OWNER: Record<string, RevisionCheckpoint> = {
  cp3_deep_dives_missing_cp4_packets: "cp4",
  cp3_average_joe_missing_cp4_packets: "cp4",
  cp3_historiographical_trials_not_all_mobilized_in_cp4: "cp4",
  cp3_visuals_not_all_in_cp4_visual_program: "cp4",
  cp2_critical_findings_not_resolved_in_cp3: "cp3",
  cp2_high_findings_not_resolved_in_cp3: "cp3",
  cp1_major_region_absent_from_cp3: "cp3",
  cp1_major_system_absent_from_cp3: "cp3",
  cp3_no_major_systems: "cp3",
  chapter_numbering_gap: "cp3",
  cp3_missing_boundary_dates: "cp3",
  structural_escalation_not_resolved_in_cp3: "cp3",
  accepted_split_missing_resulting_volumes: "cp3",
  accepted_combine_missing_identity: "cp3",
  contradictory_adjacent_volume_consequences: "cp3",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function earliestCheckpoint(checkpoints: RevisionCheckpoint[]): RevisionCheckpoint | null {
  for (const cp of CHECKPOINT_ORDER) {
    if (checkpoints.includes(cp)) return cp;
  }
  return null;
}

/**
 * CP1 discovery failures:
 *   discovery missing/shallow | regional/system omission |
 *   weak source environment | weak flourishes | weak synchronization
 *
 * CP2 failures:
 *   insufficient adversarial testing | boundary alternatives not genuinely tested |
 *   source/fame bias not prosecuted
 *
 * CP3 failures:
 *   bad adjudication | chapter architecture | boundary freeze |
 *   missing resolution | narrative sequence
 *
 * CP4 failures:
 *   generic research dossiers | missing packets | weak verification |
 *   weak chronology program | weak visual program
 */
const SECTION_TO_CHECKPOINT: Record<string, RevisionCheckpoint> = {
  // CP1 sections (from quality rubric)
  A: "cp1", B: "cp1", C: "cp1", D: "cp1", E: "cp1",
  F: "cp1", G: "cp1", H: "cp1", I: "cp1", J: "cp1",
  K: "cp1", L: "cp1", M: "cp1", N: "cp1", O: "cp1",
  P: "cp1", Q: "cp1", R: "cp1", S: "cp1", T: "cp1",
  cross_cp1: "cp1",
  // CP2 sections
  stress_test: "cp2", structural_cases: "cp2", problems: "cp2", verdict: "cp2",
  // CP3 sections
  resolutions: "cp3", architecture: "cp3", chapters: "cp3",
  coverage: "cp3", transition: "cp3",
  // CP4 sections
  dossiers: "cp4", sources: "cp4", scholarship: "cp4",
  historiography: "cp4", quantitative: "cp4", verification: "cp4",
  deep_dives: "cp4", ordinary_life: "cp4", visuals: "cp4",
  chronology: "cp4", risks: "cp4", priorities: "cp4",
  // Cross-checkpoint specificity — treated as CP1 (root cause)
  specificity: "cp1",
  mobilization: "cp4",
};

// ─── Main function ────────────────────────────────────────────────────────────

export function routeFinalAuditRevision(
  finalAudit: FinalAudit | null,
  integrityResult: CrossCheckpointIntegrityResult,
  additionalRevisionInstructions: string[] = []
): FinalRevisionRoute {
  const candidateCheckpoints: RevisionCheckpoint[] = [];
  const allInstructions: string[] = [...additionalRevisionInstructions];
  const reasons: string[] = [];

  // ── Route integrity failures ──────────────────────────────────────────────
  for (const failure of integrityResult.failures) {
    const owner = INTEGRITY_FAILURE_OWNER[failure.code] ?? "cp4";
    candidateCheckpoints.push(owner);
    allInstructions.push(`[Integrity ${failure.severity.toUpperCase()}] ${failure.message}`);
    reasons.push(`integrity:${failure.code}→${owner}`);
  }

  // ── Route semantic audit failures from per-checkpoint sub-audits ──────────
  if (finalAudit) {
    const subAudits: Array<{
      checkpoint: RevisionCheckpoint;
      audit: typeof finalAudit.cp1Audit;
    }> = [
      // cp0Audit holds cross-checkpoint criteria — route based on section
      { checkpoint: "cp1", audit: finalAudit.cp1Audit },
      { checkpoint: "cp2", audit: finalAudit.cp2Audit },
      { checkpoint: "cp3", audit: finalAudit.cp3Audit },
      { checkpoint: "cp4", audit: finalAudit.cp4Audit },
    ];

    // cp0Audit (cross-checkpoint): route each failing criterion to its section owner
    for (const criterion of finalAudit.cp0Audit.criteria) {
      if (!criterion.passed) {
        const sectionOwner = SECTION_TO_CHECKPOINT[criterion.section];
        if (sectionOwner) {
          candidateCheckpoints.push(sectionOwner);
          allInstructions.push(
            `[CP0 Cross-checkpoint: ${criterion.id}] ${criterion.requiredRevision}`
          );
          reasons.push(`cross-checkpoint:${criterion.id}→${sectionOwner}`);
        }
      }
    }

    for (const { checkpoint, audit } of subAudits) {
      const failingCriteria = audit.criteria.filter((c) => !c.passed);
      if (failingCriteria.length > 0 || !audit.passed) {
        // Route each failing criterion to its section owner (may differ from the sub-audit checkpoint)
        for (const criterion of failingCriteria) {
          const sectionOwner = SECTION_TO_CHECKPOINT[criterion.section] ?? checkpoint;
          candidateCheckpoints.push(sectionOwner);
          allInstructions.push(
            `[${checkpoint.toUpperCase()}: ${criterion.id}] ${criterion.requiredRevision}`
          );
          reasons.push(`${checkpoint}:${criterion.id}→${sectionOwner}`);
        }
        // Also push the sub-audit checkpoint itself if it reports !passed
        if (!audit.passed && failingCriteria.length === 0) {
          candidateCheckpoints.push(checkpoint);
          allInstructions.push(
            ...audit.revisionInstructions.map((i) => `[${checkpoint.toUpperCase()}] ${i}`)
          );
          reasons.push(`${checkpoint}:passed=false`);
        }
      }
    }

    // Cross-checkpoint problems route to the earliest checkpoint
    if (finalAudit.crossCheckpointProblems.length > 0) {
      candidateCheckpoints.push("cp1");
      allInstructions.push(
        ...finalAudit.crossCheckpointProblems.map((p) => `[Cross-checkpoint] ${p}`)
      );
      reasons.push("cross-checkpoint problems detected");
    }

    // Final revision instructions
    if (finalAudit.finalRevisionInstructions.length > 0) {
      allInstructions.push(...finalAudit.finalRevisionInstructions);
    }
  }

  const owning = earliestCheckpoint(candidateCheckpoints) ?? "cp4";
  const uniqueInstructions = [...new Set(allInstructions.filter(Boolean))];

  return {
    owningCheckpoint: owning,
    downstreamCheckpoints: DOWNSTREAM[owning],
    revisionInstructions: uniqueInstructions,
    reason:
      reasons.length > 0
        ? reasons.join("; ")
        : "Final audit failed — revision routed to owning checkpoint.",
  };
}
