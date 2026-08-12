import { z } from "zod";

const nonEmptyString = z.string().min(1);
const stringArray = z.array(nonEmptyString);

export const HistoricalConfidenceSchema = z.enum([
  "secure",
  "probable",
  "plausible_disputed",
  "speculative",
  "later_tradition",
]);
export type HistoricalConfidence = z.infer<typeof HistoricalConfidenceSchema>;

export const HistoricalClaimSchema = z.object({
  claim: nonEmptyString.describe("The historical claim being assessed."),
  confidence: HistoricalConfidenceSchema.describe("Confidence in the claim."),
  rationale: nonEmptyString.describe("Why this confidence level is appropriate."),
  evidenceNeeded: stringArray.describe("Evidence needed to verify or refine the claim."),
  sourceRisks: stringArray.describe("Known risks or limitations in the source base."),
});
export type HistoricalClaim = z.infer<typeof HistoricalClaimSchema>;

export const HistoricalPersonSchema = z.object({
  name: nonEmptyString.describe("The person's historically attested name."),
  role: nonEmptyString.describe("The person's role or social position."),
  historicalImportance: nonEmptyString.describe("Why this person matters to the volume."),
  evidenceStatus: nonEmptyString.describe("Current status of the evidence for this person."),
  chapters: stringArray.describe("Chapters in which this person appears."),
});
export type HistoricalPerson = z.infer<typeof HistoricalPersonSchema>;

export const RegionTierSchema = z.enum(["core", "secondary", "synchronization"]);
export type RegionTier = z.infer<typeof RegionTierSchema>;

export const RegionSchema = z.object({
  name: nonEmptyString.describe("The region's name."),
  tier: RegionTierSchema.describe("The region's role in the volume's architecture."),
  historicalFunction: nonEmptyString.describe("The historical function of this region."),
  sourceBias: nonEmptyString.describe("Important geographic or source-survival bias."),
  directConnections: stringArray.describe("Direct connections to other regions."),
});
export type Region = z.infer<typeof RegionSchema>;

export const DeepDiveSchema = z.object({
  title: nonEmptyString.describe("Working title for the deep dive."),
  subject: nonEmptyString.describe("Subject investigated by the deep dive."),
  historicalQuestion: nonEmptyString.describe("The historical question to answer."),
  whyItMatters: nonEmptyString.describe("Why the question matters to the volume."),
  evidenceNeeded: stringArray.describe("Evidence required for a defensible treatment."),
  sourceFamilies: stringArray.describe("Relevant families of primary and secondary sources."),
  quantitativeNeeds: stringArray.describe("Quantitative evidence or verification needed."),
  visualNeeds: stringArray.describe("Visual research or presentation needs."),
  risks: stringArray.describe("Risks to interpretation or evidence quality."),
  relatedChapters: stringArray.describe("Chapters related to this deep dive."),
});
export type DeepDive = z.infer<typeof DeepDiveSchema>;

export const AverageJoeOpportunitySchema = z.object({
  title: nonEmptyString.describe("Working title for the ordinary-life opportunity."),
  socialType: nonEmptyString.describe("The social type or community represented."),
  place: nonEmptyString.describe("The place where the opportunity is situated."),
  period: nonEmptyString.describe("The historical period, kept as a human-readable string."),
  historicalQuestions: stringArray.describe("Questions about ordinary historical experience."),
  evidenceBase: stringArray.describe("Evidence that supports the reconstruction."),
  reconstructionLimits: stringArray.describe("Limits on what can responsibly be reconstructed."),
  relatedChapters: stringArray.describe("Chapters related to this opportunity."),
});
export type AverageJoeOpportunity = z.infer<typeof AverageJoeOpportunitySchema>;

export const FlourishSchema = z.object({
  title: nonEmptyString.describe("Working title for the flourish or marginal note."),
  category: nonEmptyString.describe("Category of flourish, such as object, custom, or place."),
  description: nonEmptyString.describe("Description of the proposed flourish."),
  historicalQuestion: nonEmptyString.describe("Historical question illuminated by the flourish."),
  evidenceNeeded: stringArray.describe("Evidence needed to support the flourish."),
  defensibilityRisks: stringArray.describe("Risks that could make the flourish misleading."),
  relatedChapters: stringArray.describe("Chapters related to this flourish."),
});
export type Flourish = z.infer<typeof FlourishSchema>;

export const VisualRequirementSchema = z.object({
  title: nonEmptyString.describe("Working title for the visual requirement."),
  type: nonEmptyString.describe("Type of visual, such as map, chart, or reconstruction."),
  historicalQuestion: nonEmptyString.describe("Historical question the visual should answer."),
  evidenceRequired: stringArray.describe("Evidence required before producing the visual."),
  uncertaintyDisplay: nonEmptyString.describe("How uncertainty must be shown."),
  relatedChapters: stringArray.describe("Chapters related to this visual."),
});
export type VisualRequirement = z.infer<typeof VisualRequirementSchema>;

export const HistoriographicalTrialSchema = z.object({
  claim: nonEmptyString.describe("Claim or interpretation being tested."),
  competingInterpretations: stringArray.describe("Competing interpretations to compare."),
  evidenceNeeded: stringArray.describe("Evidence needed to adjudicate the interpretations."),
  decisionStandard: nonEmptyString.describe("Standard used to evaluate the interpretations."),
  currentAssessment: nonEmptyString.describe("Current provisional assessment."),
  relatedChapters: stringArray.describe("Chapters related to this trial."),
});
export type HistoriographicalTrial = z.infer<typeof HistoriographicalTrialSchema>;

export const MisconceptionSchema = z.object({
  misconception: nonEmptyString.describe("The misconception to address."),
  corrective: nonEmptyString.describe("The historically responsible correction."),
  evidenceNeeded: stringArray.describe("Evidence needed to support the correction."),
  relatedChapters: stringArray.describe("Chapters related to this misconception."),
});
export type Misconception = z.infer<typeof MisconceptionSchema>;

export const MysteryClassificationSchema = z.enum([
  "unknowable",
  "unresolved_researchable",
  "poor_evidence",
  "contradictory_evidence",
  "pseudo_mystery",
]);
export type MysteryClassification = z.infer<typeof MysteryClassificationSchema>;

export const MysterySchema = z.object({
  question: nonEmptyString.describe("The mystery or unresolved question."),
  classification: MysteryClassificationSchema.describe("Why the mystery remains unresolved."),
  whyUnresolved: nonEmptyString.describe("Explanation of the evidentiary problem."),
  evidenceNeeded: stringArray.describe("Evidence that could clarify the question."),
});
export type Mystery = z.infer<typeof MysterySchema>;

export const SynchronizationRelationshipSchema = z.enum([
  "direct",
  "indirect",
  "parallel",
  "simultaneity",
]);
export type SynchronizationRelationship = z.infer<
  typeof SynchronizationRelationshipSchema
>;

export const SynchronizationPointSchema = z.object({
  date: nonEmptyString.describe("Historical date or date range."),
  focalEvent: nonEmptyString.describe("The focal event for synchronization."),
  elsewhere: stringArray.describe("Events or conditions elsewhere at the same time."),
  relationship: SynchronizationRelationshipSchema.describe(
    "Relationship between the focal event and elsewhere."
  ),
  significance: nonEmptyString.describe("Why the synchronization matters."),
});
export type SynchronizationPoint = z.infer<typeof SynchronizationPointSchema>;