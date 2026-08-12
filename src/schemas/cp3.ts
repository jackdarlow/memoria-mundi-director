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
  chapters: z.array(ChapterSchema).describe("Chapters contained in the part."),
});
export type Part = z.infer<typeof PartSchema>;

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
  parts: z.array(PartSchema).describe("Frozen volume parts."),
  chapters: z.array(ChapterSchema).describe("Frozen volume chapters."),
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
  cp2Resolutions: stringArray.describe("Resolutions carried forward from CP2."),
});
export type CP3StructuralFreeze = z.infer<typeof CP3StructuralFreezeSchema>;