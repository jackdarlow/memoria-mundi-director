import { z } from "zod";
import {
  AverageJoeOpportunitySchema,
  DeepDiveSchema,
  FlourishSchema,
  HistoricalPersonSchema,
  HistoriographicalTrialSchema,
  MisconceptionSchema,
  MysterySchema,
  RegionSchema,
  SynchronizationPointSchema,
  VisualRequirementSchema,
  type AverageJoeOpportunity,
  type DeepDive,
  type Flourish,
  type HistoricalPerson,
  type HistoriographicalTrial,
  type Misconception,
  type Mystery,
  type Region,
  type SynchronizationPoint,
  type VisualRequirement,
} from "./common.js";

const requiredString = z.string().min(1);
const stringArray = z.array(requiredString);
const sectionBase = {
  summary: requiredString.describe("Summary of findings in this discovery section."),
  findings: stringArray.describe("Structured findings from discovery."),
  unresolvedQuestions: stringArray.describe("Questions that remain unresolved."),
};

const chronologyEventSchema = z.object({
  date: requiredString.describe("Historical date or date range."),
  event: requiredString.describe("Event occurring at this date."),
  regions: stringArray.describe("Regions involved in the event."),
  significance: requiredString.describe("Why the event matters."),
  confidence: requiredString.describe("Confidence in the event's reconstruction."),
});

export const CP1ChronologySchema = z.object({
  ...sectionBase,
  events: z.array(chronologyEventSchema).describe("Chronological event register."),
  highDensityPeriods: stringArray.describe("Periods with unusually dense historical change."),
  thinPeriods: stringArray.describe("Periods where evidence or coverage is thin."),
  chronologyRisks: stringArray.describe("Risks in the chronology or periodization."),
});
export type CP1Chronology = z.infer<typeof CP1ChronologySchema>;

export const CP1GeographicArchitectureSchema = z.object({
  ...sectionBase,
  regions: z.array(RegionSchema).describe("Regions and their architectural roles."),
  overrepresentedRegions: stringArray.describe("Regions likely to receive too much coverage."),
  underrepresentedRegions: stringArray.describe("Regions likely to receive too little coverage."),
  directConnections: stringArray.describe("Direct connections linking regions."),
  simultaneityOnly: stringArray.describe("Connections that should remain synchronistic rather than causal."),
});
export type CP1GeographicArchitecture = z.infer<typeof CP1GeographicArchitectureSchema>;

export const CP1StatesPeoplesInstitutionsSchema = z.object({
  ...sectionBase,
  states: stringArray.describe("States relevant to the volume."),
  peoples: stringArray.describe("Peoples and communities relevant to the volume."),
  institutions: stringArray.describe("Institutions that organize historical change."),
  powerStructures: stringArray.describe("Power structures that require explanation."),
});
export type CP1StatesPeoplesInstitutions = z.infer<typeof CP1StatesPeoplesInstitutionsSchema>;

export const CP1IndividualsSchema = z.object({
  ...sectionBase,
  people: z.array(HistoricalPersonSchema).describe("People considered for inclusion."),
});
export type CP1Individuals = z.infer<typeof CP1IndividualsSchema>;

export const CP1PoliticalDiplomaticHistorySchema = z.object({
  ...sectionBase,
  politicalDevelopments: stringArray.describe("Political developments to cover."),
  diplomaticConnections: stringArray.describe("Diplomatic relationships and exchanges."),
  politicalInstitutions: stringArray.describe("Political institutions and mechanisms."),
  conflicts: stringArray.describe("Political conflicts and their consequences."),
});
export type CP1PoliticalDiplomaticHistory = z.infer<typeof CP1PoliticalDiplomaticHistorySchema>;

export const CP1MilitaryHistorySchema = z.object({
  ...sectionBase,
  conflicts: stringArray.describe("Wars, conflicts, and campaigns."),
  militarySystems: stringArray.describe("Military systems, organization, and logistics."),
  technologies: stringArray.describe("Military technologies and practices."),
  consequences: stringArray.describe("Social and political consequences of military history."),
});
export type CP1MilitaryHistory = z.infer<typeof CP1MilitaryHistorySchema>;

export const CP1EconomyMaterialSystemsSchema = z.object({
  ...sectionBase,
  economies: stringArray.describe("Economic systems and patterns."),
  materialSystems: stringArray.describe("Material systems, production, and circulation."),
  labor: stringArray.describe("Labor systems and social organization."),
  quantitativeQuestions: stringArray.describe("Economic questions needing quantitative evidence."),
});
export type CP1EconomyMaterialSystems = z.infer<typeof CP1EconomyMaterialSystemsSchema>;

export const CP1ReligionIdeasSchema = z.object({
  ...sectionBase,
  traditions: stringArray.describe("Religious traditions and institutions."),
  concepts: stringArray.describe("Ideas and intellectual concepts."),
  practices: stringArray.describe("Religious and intellectual practices."),
  transformations: stringArray.describe("Changes in religious and intellectual life."),
});
export type CP1ReligionIdeas = z.infer<typeof CP1ReligionIdeasSchema>;

export const CP1LiteratureArtScienceTechnologySchema = z.object({
  ...sectionBase,
  literaryWorks: stringArray.describe("Literary works and traditions."),
  artForms: stringArray.describe("Art forms and visual traditions."),
  scientificDevelopments: stringArray.describe("Scientific developments and knowledge systems."),
  technologies: stringArray.describe("Technologies and technical practices."),
});
export type CP1LiteratureArtScienceTechnology = z.infer<
  typeof CP1LiteratureArtScienceTechnologySchema
>;

export const CP1AverageJoeSchema = z.object({
  ...sectionBase,
  opportunities: z.array(AverageJoeOpportunitySchema).describe("Ordinary-life reconstruction opportunities."),
});
export type CP1AverageJoe = z.infer<typeof CP1AverageJoeSchema>;

export const CP1GeographyEnvironmentSchema = z.object({
  ...sectionBase,
  landscapes: stringArray.describe("Landscapes and geographic settings."),
  climatePatterns: stringArray.describe("Climate patterns and changes."),
  environmentalChanges: stringArray.describe("Environmental changes affecting societies."),
  geographicConstraints: stringArray.describe("Geographic constraints on historical possibilities."),
});
export type CP1GeographyEnvironment = z.infer<typeof CP1GeographyEnvironmentSchema>;

export const CP1PrimarySourceEnvironmentSchema = z.object({
  ...sectionBase,
  sourceFamilies: stringArray.describe("Primary-source families available for the volume."),
  survivalPatterns: stringArray.describe("Patterns in source survival and loss."),
  accessProblems: stringArray.describe("Access, language, or cataloguing problems."),
  sourceBiases: stringArray.describe("Biases built into the primary-source environment."),
});
export type CP1PrimarySourceEnvironment = z.infer<typeof CP1PrimarySourceEnvironmentSchema>;

export const CP1HistoriographicalProblemsSchema = z.object({
  ...sectionBase,
  trials: z.array(HistoriographicalTrialSchema).describe("Historiographical claims to test."),
});
export type CP1HistoriographicalProblems = z.infer<typeof CP1HistoriographicalProblemsSchema>;

export const CP1MisconceptionsSchema = z.object({
  ...sectionBase,
  register: z.array(MisconceptionSchema).describe("Misconceptions to correct."),
});
export type CP1Misconceptions = z.infer<typeof CP1MisconceptionsSchema>;

export const CP1MysteriesSchema = z.object({
  ...sectionBase,
  register: z.array(MysterySchema).describe("Mysteries and unresolved questions."),
});
export type CP1Mysteries = z.infer<typeof CP1MysteriesSchema>;

export const CP1DeepDivesSchema = z.object({
  ...sectionBase,
  candidates: z.array(DeepDiveSchema).describe("Candidate deep-dive investigations."),
});
export type CP1DeepDives = z.infer<typeof CP1DeepDivesSchema>;

export const CP1FlourishesMarginaliaSchema = z.object({
  ...sectionBase,
  candidates: z.array(FlourishSchema).describe("Candidate flourishes and marginalia."),
});
export type CP1FlourishesMarginalia = z.infer<typeof CP1FlourishesMarginaliaSchema>;

export const CP1VisualArchitectureSchema = z.object({
  ...sectionBase,
  requirements: z.array(VisualRequirementSchema).describe("Visual requirements for the volume."),
});
export type CP1VisualArchitecture = z.infer<typeof CP1VisualArchitectureSchema>;

export const CP1GlobalSynchronizationSchema = z.object({
  ...sectionBase,
  synchronizationPoints: z.array(SynchronizationPointSchema).describe("Points that synchronize events across regions."),
});
export type CP1GlobalSynchronization = z.infer<typeof CP1GlobalSynchronizationSchema>;

export const CP1TransitionSchema = z.object({
  ...sectionBase,
  openingWorld: requiredString.describe("The world inherited at the opening boundary."),
  transformations: stringArray.describe("Transformations across the volume."),
  closingWorld: requiredString.describe("The world established at the closing boundary."),
  whyNextVolumeIsDifferent: requiredString.describe("Why the next volume requires a different frame."),
});
export type CP1Transition = z.infer<typeof CP1TransitionSchema>;

export const CP1DiscoverySchema = z.object({
  chronology: CP1ChronologySchema.describe("A. Chronology."),
  geographicArchitecture: CP1GeographicArchitectureSchema.describe("B. Geographic architecture."),
  statesPeoplesInstitutions: CP1StatesPeoplesInstitutionsSchema.describe("C. States, peoples, and institutions."),
  individuals: CP1IndividualsSchema.describe("D. Individuals."),
  politicalDiplomaticHistory: CP1PoliticalDiplomaticHistorySchema.describe("E. Political and diplomatic history."),
  militaryHistory: CP1MilitaryHistorySchema.describe("F. Military history."),
  economyMaterialSystems: CP1EconomyMaterialSystemsSchema.describe("G. Economy and material systems."),
  religionIdeas: CP1ReligionIdeasSchema.describe("H. Religion and ideas."),
  literatureArtScienceTechnology: CP1LiteratureArtScienceTechnologySchema.describe("I. Literature, art, science, and technology."),
  averageJoe: CP1AverageJoeSchema.describe("J. Average Joe."),
  geographyEnvironment: CP1GeographyEnvironmentSchema.describe("K. Geography and environment."),
  primarySourceEnvironment: CP1PrimarySourceEnvironmentSchema.describe("L. Primary-source environment."),
  historiographicalProblems: CP1HistoriographicalProblemsSchema.describe("M. Historiographical problems."),
  misconceptions: CP1MisconceptionsSchema.describe("N. Misconceptions."),
  mysteries: CP1MysteriesSchema.describe("O. Mysteries."),
  deepDives: CP1DeepDivesSchema.describe("P. Deep dives."),
  flourishesMarginalia: CP1FlourishesMarginaliaSchema.describe("Q. Flourishes and marginalia."),
  visualArchitecture: CP1VisualArchitectureSchema.describe("R. Visual architecture."),
  globalSynchronization: CP1GlobalSynchronizationSchema.describe("S. Global synchronization."),
  transition: CP1TransitionSchema.describe("T. Transition."),
});
export type CP1Discovery = z.infer<typeof CP1DiscoverySchema>;

export type CP1Section =
  | CP1Chronology
  | CP1GeographicArchitecture
  | CP1StatesPeoplesInstitutions
  | CP1Individuals
  | CP1PoliticalDiplomaticHistory
  | CP1MilitaryHistory
  | CP1EconomyMaterialSystems
  | CP1ReligionIdeas
  | CP1LiteratureArtScienceTechnology
  | CP1AverageJoe
  | CP1GeographyEnvironment
  | CP1PrimarySourceEnvironment
  | CP1HistoriographicalProblems
  | CP1Misconceptions
  | CP1Mysteries
  | CP1DeepDives
  | CP1FlourishesMarginalia
  | CP1VisualArchitecture
  | CP1GlobalSynchronization
  | CP1Transition;