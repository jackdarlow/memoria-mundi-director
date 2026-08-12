import { z } from "zod";

const requiredString = z.string().min(1);
const stringArray = z.array(requiredString);

export const StressTestSeveritySchema = z.enum(["low", "medium", "high", "critical"]);
export type StressTestSeverity = z.infer<typeof StressTestSeveritySchema>;

export const StressTestFindingSchema = z.object({
  category: requiredString.describe("Category of the stress-test problem."),
  severity: StressTestSeveritySchema.describe("Severity of the problem."),
  finding: requiredString.describe("The concrete problem found."),
  evidence: stringArray.describe("Evidence supporting the finding."),
  requiredResolution: requiredString.describe("Resolution required before proceeding."),
});
export type StressTestFinding = z.infer<typeof StressTestFindingSchema>;

export const StructuralCaseSchema = z.object({
  viable: z.boolean().describe("Whether this structural option is viable."),
  argument: requiredString.describe("Argument for or against this option."),
  evidence: stringArray.describe("Evidence supporting the argument."),
  consequences: stringArray.describe("Consequences of choosing this option."),
});
export type StructuralCase = z.infer<typeof StructuralCaseSchema>;

const problemFields = {
  chronologyProblems: z.array(StressTestFindingSchema),
  boundaryProblems: z.array(StressTestFindingSchema),
  regionalWeightingProblems: z.array(StressTestFindingSchema),
  sourceSurvivalBias: z.array(StressTestFindingSchema),
  eurocentrismProblems: z.array(StressTestFindingSchema),
  antiEurocentricOvercorrection: z.array(StressTestFindingSchema),
  missingPoliticalHistory: z.array(StressTestFindingSchema),
  missingMilitaryHistory: z.array(StressTestFindingSchema),
  missingEconomicHistory: z.array(StressTestFindingSchema),
  missingReligiousHistory: z.array(StressTestFindingSchema),
  missingIntellectualHistory: z.array(StressTestFindingSchema),
  missingCulturalHistory: z.array(StressTestFindingSchema),
  missingTechnology: z.array(StressTestFindingSchema),
  missingAgriculture: z.array(StressTestFindingSchema),
  missingOrdinaryLife: z.array(StressTestFindingSchema),
  missingGeography: z.array(StressTestFindingSchema),
  synchronizationProblems: z.array(StressTestFindingSchema),
  duplicationProblems: z.array(StressTestFindingSchema),
  narrativeDeadZones: z.array(StressTestFindingSchema),
  fameBias: z.array(StressTestFindingSchema),
  historiographicalTraps: z.array(StressTestFindingSchema),
  periodizationProblems: z.array(StressTestFindingSchema),
};

export const CP2VerdictSchema = z.enum(["retain", "expand", "contract", "split", "combine"]);
export type CP2Verdict = z.infer<typeof CP2VerdictSchema>;

export const CP2StressTestSchema = z.object({
  retainCase: StructuralCaseSchema.describe("Case for retaining the inherited structure."),
  expandCase: StructuralCaseSchema.describe("Case for expanding the inherited structure."),
  contractCase: StructuralCaseSchema.describe("Case for contracting the inherited structure."),
  splitCase: StructuralCaseSchema.describe("Case for splitting the inherited structure."),
  combineCase: StructuralCaseSchema.describe("Case for combining the inherited structure."),
  ...problemFields,
  verdict: CP2VerdictSchema.describe("Selected structural verdict."),
  verdictReason: requiredString.describe("Reason for the selected verdict."),
  requiredStructuralChanges: stringArray.describe("Changes required by the verdict."),
});
export type CP2StressTest = z.infer<typeof CP2StressTestSchema>;