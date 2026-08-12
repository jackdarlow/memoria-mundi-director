import { z } from "zod";

export const CP0AssessmentSchema = z.object({
  sourceFile: z.string().min(1).describe("Source file containing the inherited volume brief."),
  inheritedVolumeNumber: z.number().int().describe("Volume number inherited from the source file."),
  inheritedTitle: z.string().min(1).describe("Inherited volume title."),
  inheritedSubtitle: z.string().min(1).describe("Inherited volume subtitle."),
  inheritedOpeningDate: z.string().min(1).describe("Inherited opening historical date."),
  inheritedClosingDate: z.string().min(1).describe("Inherited closing historical date."),
  strengths: z.array(z.string().min(1)).describe("Strengths in the inherited proposal."),
  weaknesses: z.array(z.string().min(1)).describe("Weaknesses in the inherited proposal."),
  boundaryProblems: z.array(z.string().min(1)).describe("Problems with the proposed boundaries."),
  regionalProblems: z.array(z.string().min(1)).describe("Problems with regional coverage."),
  structuralProblems: z.array(z.string().min(1)).describe("Problems with the proposed structure."),
  provisionalVerdict: z.string().min(1).describe("Provisional assessment of the inherited proposal."),
});
export type CP0Assessment = z.infer<typeof CP0AssessmentSchema>;