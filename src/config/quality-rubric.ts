import rubricDocument from "../../project/quality-rubric.json" with { type: "json" };
import { z } from "zod";

const criterionSchema = z.object({
  id: z.string().min(1),
  section: z.string().min(1),
  description: z.string().min(1),
  weight: z.number().positive(),
  critical: z.boolean(),
});

const profileSchema = z.object({
  threshold: z.number().min(0).max(100),
  criticalMinimum: z.number().int().min(0).max(5),
});

export const QualityRubricSchema = z.object({
  version: z.string().min(1),
  scale: z.object({
    "0": z.string().min(1),
    "1": z.string().min(1),
    "2": z.string().min(1),
    "3": z.string().min(1),
    "4": z.string().min(1),
    "5": z.string().min(1),
  }),
  activeProfile: z.enum(["SKELETON", "DEEP_DEVELOPMENT"]),
  profiles: z.object({
    SKELETON: profileSchema,
    DEEP_DEVELOPMENT: profileSchema,
  }),
  criteria: z.object({
    cp1: z.array(criterionSchema).min(1),
    cp2: z.array(criterionSchema).min(1),
    cp3: z.array(criterionSchema).min(1),
    cp4: z.array(criterionSchema).min(1),
    cross_checkpoint: z.array(criterionSchema).min(1),
  }),
});

export type QualityCriterion = z.infer<typeof criterionSchema>;
export type QualityProfileName = keyof z.infer<typeof QualityRubricSchema>["profiles"];
export type QualityProfile = z.infer<typeof profileSchema>;
export type QualityRubric = z.infer<typeof QualityRubricSchema>;

export function loadQualityRubric(): QualityRubric {
  return QualityRubricSchema.parse(rubricDocument);
}

export const qualityRubric = loadQualityRubric();
export const QUALITY_PROFILES = qualityRubric.profiles;