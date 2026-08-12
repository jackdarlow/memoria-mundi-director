import { z } from "zod";
import { HistoriographicalTrialSchema } from "./common.js";

const requiredString = z.string().min(1);
const stringArray = z.array(requiredString);

export const ResearchPrioritySchema = z.enum(["I", "II", "III", "IV"]);
export type ResearchPriority = z.infer<typeof ResearchPrioritySchema>;

export const ResearchDossierSchema = z.object({
  id: requiredString.describe("Stable identifier for the research dossier."),
  subject: requiredString.describe("Subject of the dossier."),
  priority: ResearchPrioritySchema.describe("Research priority."),
  questionsToAnswer: stringArray.describe("Questions the dossier must answer."),
  evidenceNeeded: stringArray.describe("Evidence needed for the dossier."),
  primarySourceFamilies: stringArray.describe("Primary-source families to pursue."),
  secondaryScholarshipNeeds: stringArray.describe("Secondary scholarship needed."),
  historiographicalProblem: requiredString.describe("Historiographical problem to address."),
  quantitativeNeeds: stringArray.describe("Quantitative evidence or verification needed."),
  visualNeeds: stringArray.describe("Visual research needed."),
  relatedChapters: stringArray.describe("Related chapters."),
  architectureChangingPotential: requiredString.describe("Potential to change the volume architecture."),
});
export type ResearchDossier = z.infer<typeof ResearchDossierSchema>;

export const PrimarySourceTargetSchema = z.object({
  subject: requiredString.describe("Subject of the primary-source target."),
  authors: stringArray.describe("Relevant authors."),
  works: stringArray.describe("Relevant works."),
  archives: stringArray.describe("Relevant archives."),
  documentaryCollections: stringArray.describe("Documentary collections to search."),
  inscriptionCorpora: stringArray.describe("Inscription corpora to search."),
  archaeologicalDatasets: stringArray.describe("Archaeological datasets to search."),
  translatedEditions: stringArray.describe("Translated editions to consult."),
  digitalRepositories: stringArray.describe("Digital repositories to consult."),
  manuscriptTraditions: stringArray.describe("Manuscript traditions to consult."),
  notes: stringArray.describe("Notes about acquisition or interpretation."),
});
export type PrimarySourceTarget = z.infer<typeof PrimarySourceTargetSchema>;

export const AnticipatedEvidenceTypeSchema = z.enum([
  "contemporary_documentary",
  "contemporary_literary",
  "archaeological_estimate",
  "modern_reconstruction",
  "disputed",
  "unknown",
]);
export type AnticipatedEvidenceType = z.infer<typeof AnticipatedEvidenceTypeSchema>;

export const QuantitativeVerificationItemSchema = z.object({
  claimOrNumber: requiredString.describe("Claim or number requiring verification."),
  category: requiredString.describe("Category of quantitative claim."),
  anticipatedEvidenceType: AnticipatedEvidenceTypeSchema.describe("Expected evidence type."),
  verificationMethod: requiredString.describe("Method for verifying the claim or number."),
  relatedChapters: stringArray.describe("Related chapters."),
});
export type QuantitativeVerificationItem = z.infer<typeof QuantitativeVerificationItemSchema>;

export const EvidenceRiskSchema = z.object({
  subject: requiredString.describe("Subject exposed to evidence risk."),
  riskType: requiredString.describe("Type of evidence risk."),
  severity: requiredString.describe("Severity of the risk."),
  description: requiredString.describe("Description of the risk."),
  mitigation: requiredString.describe("Mitigation strategy."),
  relatedChapters: stringArray.describe("Related chapters."),
});
export type EvidenceRisk = z.infer<typeof EvidenceRiskSchema>;

export const CP4ResearchMobilizationSchema = z.object({
  dossiers: z.array(ResearchDossierSchema).describe("Research dossiers to mobilize."),
  primarySourceAcquisition: z.array(PrimarySourceTargetSchema).describe("Primary-source acquisition targets."),
  secondaryScholarshipMap: stringArray.describe("Map of secondary scholarship needs."),
  historiographicalTrials: z.array(HistoriographicalTrialSchema).describe("Trials requiring research."),
  quantitativeLedger: z.array(QuantitativeVerificationItemSchema).describe("Quantitative verification ledger."),
  claimVerificationTargets: stringArray.describe("Claims requiring verification."),
  deepDivePackets: z.array(ResearchDossierSchema).describe("Research packets for deep dives."),
  averageJoePackets: z.array(ResearchDossierSchema).describe("Research packets for ordinary-life opportunities."),
  visualResearchProgram: stringArray.describe("Visual research program."),
  chronologyProgram: stringArray.describe("Chronology verification program."),
  evidenceRiskRegister: z.array(EvidenceRiskSchema).describe("Evidence risk register."),
  researchPriorities: stringArray.describe("Ordered research priorities."),
});
export type CP4ResearchMobilization = z.infer<typeof CP4ResearchMobilizationSchema>;