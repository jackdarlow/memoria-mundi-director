import { CP1DiscoverySchema } from "../schemas/cp1.js";
import { CP2StressTestSchema } from "../schemas/cp2.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";

export type CompletenessInput = {
  cp1?: unknown | null;
  cp2?: unknown | null;
  cp3?: unknown | null;
  cp4?: unknown | null;
};

export type ObjectiveFailure = {
  code: string;
  message: string;
  path?: string[];
};

export type CompletenessResult = {
  objectiveFailures: ObjectiveFailure[];
  semanticAuditRequired: boolean;
  isComplete: boolean;
};

const cp1Sections = [
  "chronology",
  "geographicArchitecture",
  "statesPeoplesInstitutions",
  "individuals",
  "politicalDiplomaticHistory",
  "militaryHistory",
  "economyMaterialSystems",
  "religionIdeas",
  "literatureArtScienceTechnology",
  "averageJoe",
  "geographyEnvironment",
  "primarySourceEnvironment",
  "historiographicalProblems",
  "misconceptions",
  "mysteries",
  "deepDives",
  "flourishesMarginalia",
  "visualArchitecture",
  "globalSynchronization",
  "transition",
] as const;

const cp2Cases = ["retainCase", "expandCase", "contractCase", "splitCase", "combineCase"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function addFailure(
  failures: ObjectiveFailure[],
  code: string,
  message: string,
  path?: string[]
): void {
  failures.push({ code, message, ...(path ? { path } : {}) });
}

function arrayLength(value: unknown, key: string): number | null {
  if (!isRecord(value) || !Array.isArray(value[key])) return null;
  return value[key].length;
}

export function checkCompleteness(input: CompletenessInput): CompletenessResult {
  const objectiveFailures: ObjectiveFailure[] = [];

  if (!input.cp1) {
    addFailure(objectiveFailures, "missing_cp1", "CP1 discovery is missing.", ["cp1"]);
  } else if (isRecord(input.cp1)) {
    for (const section of cp1Sections) {
      if (!isRecord(input.cp1[section])) {
        addFailure(objectiveFailures, "missing_cp1_section", `CP1 section ${section} is missing.`, ["cp1", section]);
      }
    }

    const cp1 = input.cp1 as Partial<CP1Discovery>;
    const requiredArrays: Array<[string, unknown, string]> = [
      ["zero_chronology_events", cp1.chronology?.events, "CP1 chronology has no events."],
      ["zero_regions", cp1.geographicArchitecture?.regions, "CP1 geographic architecture has no regions."],
      ["zero_people", cp1.individuals?.people, "CP1 individuals has no people."],
      ["zero_deep_dives", cp1.deepDives?.candidates, "CP1 deep dives has no candidates."],
      ["zero_flourishes", cp1.flourishesMarginalia?.candidates, "CP1 flourishes have no candidates."],
      ["zero_visuals", cp1.visualArchitecture?.requirements, "CP1 visual architecture has no requirements."],
      ["zero_synchronization_points", cp1.globalSynchronization?.synchronizationPoints, "CP1 global synchronization has no points."],
      ["zero_historiographical_trials", cp1.historiographicalProblems?.trials, "CP1 historiographical problems has no trials."],
    ];
    for (const [code, values, message] of requiredArrays) {
      if (Array.isArray(values) && values.length === 0) addFailure(objectiveFailures, code, message);
    }

    const cp1Result = CP1DiscoverySchema.safeParse(input.cp1);
    if (!cp1Result.success) {
      addFailure(objectiveFailures, "invalid_cp1_schema", "CP1 discovery does not satisfy its schema.", ["cp1"]);
    }
  }

  if (input.cp2 !== undefined && input.cp2 !== null) {
    if (isRecord(input.cp2)) {
      for (const structuralCase of cp2Cases) {
        if (!isRecord(input.cp2[structuralCase])) {
          addFailure(objectiveFailures, "missing_cp2_structural_case", `CP2 structural case ${structuralCase} is missing.`, ["cp2", structuralCase]);
        }
      }
      if (!CP2StressTestSchema.safeParse(input.cp2).success) {
        addFailure(objectiveFailures, "invalid_cp2_schema", "CP2 stress test does not satisfy its schema.", ["cp2"]);
      }
    } else {
      addFailure(objectiveFailures, "invalid_cp2_schema", "CP2 stress test is not an object.", ["cp2"]);
    }
  }

  if (input.cp3 !== undefined && input.cp3 !== null && isRecord(input.cp3)) {
    if (arrayLength(input.cp3, "chapters") === 0) {
      addFailure(objectiveFailures, "zero_chapters", "CP3 structural freeze has no chapters.", ["cp3", "chapters"]);
    }
    const chapters = input.cp3.chapters;
    if (Array.isArray(chapters)) {
      chapters.forEach((chapter, index) => {
        if (!isRecord(chapter) || typeof chapter.purpose !== "string" || chapter.purpose.trim() === "") {
          addFailure(objectiveFailures, "empty_chapter_purpose", `CP3 chapter ${index + 1} has an empty purpose.`, ["cp3", "chapters", String(index), "purpose"]);
        }
      });
    }
  }

  if (input.cp4 !== undefined && input.cp4 !== null && isRecord(input.cp4)) {
    if (arrayLength(input.cp4, "dossiers") === 0) {
      addFailure(objectiveFailures, "zero_dossiers", "CP4 research mobilization has no dossiers.", ["cp4", "dossiers"]);
    }

    const frozenDeepDives = isRecord(input.cp3) && Array.isArray(input.cp3.deepDives) ? input.cp3.deepDives.length : 0;
    const mobilizedDeepDives = Array.isArray(input.cp4.deepDivePackets) ? input.cp4.deepDivePackets.length : 0;
    if (mobilizedDeepDives < frozenDeepDives) {
      addFailure(
        objectiveFailures,
        "insufficient_deep_dive_packets",
        `CP4 has ${mobilizedDeepDives} deep-dive packets for ${frozenDeepDives} frozen deep dives.`,
        ["cp4", "deepDivePackets"]
      );
    }

    const frozenAverageJoe = isRecord(input.cp3) && Array.isArray(input.cp3.averageJoeOpportunities) ? input.cp3.averageJoeOpportunities.length : 0;
    const mobilizedAverageJoe = Array.isArray(input.cp4.averageJoePackets) ? input.cp4.averageJoePackets.length : 0;
    if (mobilizedAverageJoe < frozenAverageJoe) {
      addFailure(
        objectiveFailures,
        "insufficient_average_joe_packets",
        `CP4 has ${mobilizedAverageJoe} Average Joe packets for ${frozenAverageJoe} frozen opportunities.`,
        ["cp4", "averageJoePackets"]
      );
    }
  }

  return {
    objectiveFailures,
    semanticAuditRequired: true,
    isComplete: objectiveFailures.length === 0,
  };
}

export const runCompletenessCheck = checkCompleteness;