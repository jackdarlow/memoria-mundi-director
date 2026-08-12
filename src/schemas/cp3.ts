import { z } from "zod";
import {
  AverageJoeOpportunitySchema,
  DeepDiveSchema,
  FlourishSchema,
  HistoricalPersonSchema,
  HistoriographicalTrialSchema,
  MisconceptionSchema,
  SynchronizationPointSchema,
  VisualRequirementSchema,
} from "./common.js";

const requiredString = z.string().min(1);
const stringArray = z.array(requiredString);

// ─── Chapter / Part schemas (unchanged) ───────────────────────────────────────

export const ChapterSchema = z.object({
  number: z.number().int().positive().describe("Chapter number within the volume."),
  part: z.number().int().positive().describe("Part number containing the chapter."),
  title: requiredString.describe("Chapter title."),
  purpose: requiredString.describe("The chapter's historical purpose."),
  chronology: requiredString.describe("Chronological scope and arc."),
  regions: stringArray.describe("Regions covered by the chapter."),
  majorPeople: stringArray.describe("Major people covered by the chapter."),
  majorEvents: stringArray.describe("Major events covered by the chapter."),
  politicalSystems: stringArray.describe("Political systems covered by the chapter."),
  militarySystems: stringArray.describe("Military systems covered by the chapter."),
  economicSystems: stringArray.describe("Economic systems covered by the chapter."),
  religiousIntellectualSystems: stringArray.describe("Religious and intellectual systems covered."),
  ordinaryLife: stringArray.describe("Ordinary-life subjects covered."),
  sourceEnvironment: requiredString.describe("Primary-source environment for the chapter."),
  historiographicalHazards: stringArray.describe("Historiographical hazards to control."),
  misconceptions: stringArray.describe("Misconceptions targeted by the chapter."),
  deepDives: stringArray.describe("Deep dives assigned to the chapter."),
  flourishes: stringArray.describe("Flourishes assigned to the chapter."),
  visuals: stringArray.describe("Visual requirements assigned to the chapter."),
  synchronizationPoints: stringArray.describe("Synchronization points assigned to the chapter."),
  transitionFunction: requiredString.describe("How the chapter transitions to the next chapter."),
});
export type Chapter = z.infer<typeof ChapterSchema>;

export const PartSchema = z.object({
  number: z.number().int().positive().describe("Part number within the volume."),
  title: requiredString.describe("Part title."),
  purpose: requiredString.describe("The part's historical purpose."),
  chapters: z.array(ChapterSchema).min(1).describe("Chapters contained in the part."),
});
export type Part = z.infer<typeof PartSchema>;

// ─── CP2 Resolution (structured) ─────────────────────────────────────────────

/**
 * Every CP2 finding with severity critical or high must have an explicit resolution.
 * Medium and low findings may or may not be resolved at the auditor's discretion.
 */
export const CP2ResolutionDecisionSchema = z.enum(["accepted", "partially_accepted", "rejected"]);
export type CP2ResolutionDecision = z.infer<typeof CP2ResolutionDecisionSchema>;

export const CP2ResolutionSchema = z.object({
  cp2FindingCategory: requiredString.describe("Category of the CP2 finding being resolved."),
  cp2Finding: requiredString.describe("Verbatim or paraphrased CP2 finding being resolved."),
  severity: z.enum(["low", "medium", "high", "critical"]).describe("Severity of the CP2 finding."),
  decision: CP2ResolutionDecisionSchema.describe("CP3 decision on this finding."),
  reasoning: requiredString.describe("Historical reasoning for the decision."),
  structuralConsequence: requiredString.describe("Structural consequence of the decision."),
  affectedChapters: z
    .array(z.number().int().positive())
    .describe("Chapter numbers affected by this resolution."),
  adjacentVolumeConsequence: requiredString.describe(
    "Consequence for adjacent volumes, or 'None' if inapplicable."
  ),
});
export type CP2Resolution = z.infer<typeof CP2ResolutionSchema>;

// ─── Structural Escalation Resolution ────────────────────────────────────────

/**
 * Required when CP2 returned a split or combine verdict.
 * CP3 must explicitly resolve every structural escalation before freezing.
 */
export const CP3SplitResultingVolumeSchema = z.object({
  identity: requiredString.describe("Stable identifier for the resulting volume."),
  proposedTitle: requiredString.describe("Proposed title for the resulting volume."),
  openingDate: requiredString.describe("Opening historical date."),
  closingDate: requiredString.describe("Closing historical date."),
  centralProblem: requiredString.describe("Central historical problem for the resulting volume."),
  materials: stringArray.describe("Materials moving from the original volume into this resulting volume."),
});
export type CP3SplitResultingVolume = z.infer<typeof CP3SplitResultingVolumeSchema>;

export const CP3StructuralEscalationResolutionSchema = z.object({
  cp2Verdict: z.enum(["split", "combine"]).describe("The CP2 structural verdict being resolved."),
  decision: z.enum(["accepted", "rejected"]).describe("CP3 decision on the structural escalation."),
  reasoning: requiredString.describe("Historical reasoning for the decision."),

  // Split-specific (populated when decision=accepted and cp2Verdict=split)
  splitBoundary: requiredString.nullable().describe(
    "Exact boundary date/event where the split occurs, or null if not applicable."
  ),
  resultingVolumes: z.array(CP3SplitResultingVolumeSchema).nullable().describe(
    "Resulting volumes from an accepted split, or null if not applicable."
  ),

  // Combine-specific (populated when decision=accepted and cp2Verdict=combine)
  affectedVolumes: stringArray.nullable().describe(
    "Volumes affected by an accepted combine, or null if not applicable."
  ),
  combinedIdentity: requiredString.nullable().describe(
    "Identity of the combined volume, or null if not applicable."
  ),
  combinedDates: requiredString.nullable().describe(
    "Date range for the combined volume, or null if not applicable."
  ),
  combineHistoricalRationale: requiredString.nullable().describe(
    "Historical rationale for the combine decision, or null if not applicable."
  ),

  // Shared
  adjacentVolumeConsequences: stringArray.describe(
    "Consequences for adjacent volumes from the structural decision."
  ),
  masterVolumeRegisterImplications: stringArray.describe(
    "Implications for the Master Volume Register."
  ),
  createsImpossibleOverlap: z.boolean().describe(
    "True if the accepted structural change creates impossible overlap or gaps with adjacent volumes."
  ),
});
export type CP3StructuralEscalationResolution = z.infer<typeof CP3StructuralEscalationResolutionSchema>;

// ─── CP3StructuralFreeze ──────────────────────────────────────────────────────

/**
 * The frozen volume architecture produced by CP3 adjudication.
 *
 * CHAPTER REPRESENTATION:
 *   `parts` is the CANONICAL source. Each part owns its chapters.
 *   `chapters` is DERIVED — the normalizeChapterNumbering() service flattens parts
 *   into a sequentially numbered list and writes it here. Never edit `chapters` directly;
 *   always edit the part's chapters array and re-derive.
 */
export const CP3StructuralFreezeSchema = z.object({
  finalVolumeNumber: z.number().int().positive().describe("Final volume number."),
  title: requiredString.describe("Final volume title."),
  subtitle: requiredString.describe("Final volume subtitle."),
  openingDate: requiredString.describe("Opening historical date."),
  closingDate: requiredString.describe("Closing historical date."),
  centralHistoricalProblem: requiredString.describe("Central historical problem."),
  narrativeThesis: requiredString.describe("Narrative thesis."),
  openingBoundaryRationale: requiredString.describe("Rationale for the opening boundary."),
  closingBoundaryRationale: requiredString.describe("Rationale for the closing boundary."),
  regionalBalance: stringArray.describe("Regional balance commitments."),
  parts: z.array(PartSchema).min(1).describe("Frozen volume parts (canonical chapter source)."),
  chapters: z.array(ChapterSchema).describe(
    "Derived flat chapter list — always generated by normalizeChapterNumbering(). Do not edit directly."
  ),
  majorIndividuals: z.array(HistoricalPersonSchema).describe("Major individuals in the frozen structure."),
  majorEvents: stringArray.describe("Major events in the frozen structure."),
  majorSystems: stringArray.describe("Major systems in the frozen structure."),
  deepDives: z.array(DeepDiveSchema).describe("Frozen deep-dive assignments."),
  averageJoeOpportunities: z.array(AverageJoeOpportunitySchema).describe("Frozen ordinary-life opportunities."),
  misconceptionTargets: z.array(MisconceptionSchema).describe("Frozen misconception targets."),
  historiographicalTrials: z.array(HistoriographicalTrialSchema).describe("Frozen historiographical trials."),
  globalSynchronizationPoints: z.array(SynchronizationPointSchema).describe("Frozen synchronization points."),
  visualRequirements: z.array(VisualRequirementSchema).describe("Frozen visual requirements."),
  transitionToNextVolume: requiredString.describe("Transition function to the next volume."),
  cp2Resolutions: z.array(CP2ResolutionSchema).describe(
    "Structured resolutions of CP2 findings. Every critical and high finding must appear here."
  ),
  structuralEscalationResolution: CP3StructuralEscalationResolutionSchema.nullable().describe(
    "Resolution of CP2 structural escalation (split/combine). Null when CP2 verdict was retain/expand/contract."
  ),
});
export type CP3StructuralFreeze = z.infer<typeof CP3StructuralFreezeSchema>;
