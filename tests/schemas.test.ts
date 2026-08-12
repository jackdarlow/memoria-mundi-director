import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CP1DiscoverySchema,
  CP2StressTestSchema,
  ChapterSchema,
  CP0AssessmentSchema,
  VolumeStateSchema,
  type CP1Discovery,
  type CP2StressTest,
  type VolumeState,
} from "../src/schemas/index.js";

const sectionBase = {
  summary: "Summary.",
  findings: ["Finding."],
  unresolvedQuestions: ["Question?"],
};

const emptySection = () => ({ ...sectionBase });

const validCP1 = (): CP1Discovery => ({
  chronology: { ...emptySection(), events: [], highDensityPeriods: [], thinPeriods: [], chronologyRisks: [] },
  geographicArchitecture: { ...emptySection(), regions: [], overrepresentedRegions: [], underrepresentedRegions: [], directConnections: [], simultaneityOnly: [] },
  statesPeoplesInstitutions: { ...emptySection(), states: [], peoples: [], institutions: [], powerStructures: [] },
  individuals: { ...emptySection(), people: [] },
  politicalDiplomaticHistory: { ...emptySection(), politicalDevelopments: [], diplomaticConnections: [], politicalInstitutions: [], conflicts: [] },
  militaryHistory: { ...emptySection(), conflicts: [], militarySystems: [], technologies: [], consequences: [] },
  economyMaterialSystems: { ...emptySection(), economies: [], materialSystems: [], labor: [], quantitativeQuestions: [] },
  religionIdeas: { ...emptySection(), traditions: [], concepts: [], practices: [], transformations: [] },
  literatureArtScienceTechnology: { ...emptySection(), literaryWorks: [], artForms: [], scientificDevelopments: [], technologies: [] },
  averageJoe: { ...emptySection(), opportunities: [] },
  geographyEnvironment: { ...emptySection(), landscapes: [], climatePatterns: [], environmentalChanges: [], geographicConstraints: [] },
  primarySourceEnvironment: { ...emptySection(), sourceFamilies: [], survivalPatterns: [], accessProblems: [], sourceBiases: [] },
  historiographicalProblems: { ...emptySection(), trials: [] },
  misconceptions: { ...emptySection(), register: [] },
  mysteries: { ...emptySection(), register: [] },
  deepDives: { ...emptySection(), candidates: [] },
  flourishesMarginalia: { ...emptySection(), candidates: [] },
  visualArchitecture: { ...emptySection(), requirements: [] },
  globalSynchronization: { ...emptySection(), synchronizationPoints: [] },
  transition: { ...emptySection(), openingWorld: "Opening.", transformations: [], closingWorld: "Closing.", whyNextVolumeIsDifferent: "Different." },
});

const validCP2 = (): CP2StressTest => {
  const structuralCase = { viable: true, argument: "Argument.", evidence: [], consequences: [] };
  const cases = {
    retainCase: structuralCase,
    expandCase: structuralCase,
    contractCase: structuralCase,
    splitCase: structuralCase,
    combineCase: structuralCase,
  };
  const problemFields = [
    "chronologyProblems", "boundaryProblems", "regionalWeightingProblems", "sourceSurvivalBias",
    "eurocentrismProblems", "antiEurocentricOvercorrection", "missingPoliticalHistory",
    "missingMilitaryHistory", "missingEconomicHistory", "missingReligiousHistory",
    "missingIntellectualHistory", "missingCulturalHistory", "missingTechnology",
    "missingAgriculture", "missingOrdinaryLife", "missingGeography", "synchronizationProblems",
    "duplicationProblems", "narrativeDeadZones", "fameBias", "historiographicalTraps",
    "periodizationProblems",
  ].reduce<Record<string, never[]>>((result, field) => {
    result[field] = [];
    return result;
  }, {});

  return CP2StressTestSchema.parse({
    ...cases,
    ...problemFields,
    verdict: "retain",
    verdictReason: "The inherited structure remains viable.",
    requiredStructuralChanges: [],
  });
};

const validCP0 = {
  sourceFile: "source.txt",
  inheritedVolumeNumber: 1,
  inheritedTitle: "Volume",
  inheritedSubtitle: "Subtitle",
  inheritedOpeningDate: "c. 900 BC",
  inheritedClosingDate: "c. 800 BC",
  strengths: [],
  weaknesses: [],
  boundaryProblems: [],
  regionalProblems: [],
  structuralProblems: [],
  provisionalVerdict: "Proceed.",
};

const validVolumeState = (status: VolumeState["status"] = "cp0_ingested"): VolumeState => {
  const now = "2026-08-12T00:00:00.000Z";
  return {
    schemaVersion: "0.1",
    volumeId: "volume-1",
    status,
    createdAt: now,
    updatedAt: now,
    cp0: validCP0,
    cp1: null,
    cp1Audit: null,
    cp2: null,
    cp2Audit: null,
    cp3: null,
    cp3Audit: null,
    cp4: null,
    cp4Audit: null,
    finalAudit: null,
    revisionCounts: { cp1: 0, cp2: 0, cp3: 0, cp4: 0 },
    outputFiles: [],
    notionSyncStatus: null,
    zoteroSyncStatus: null,
    structuralEscalation: null,
  };
};

test("CP1 requires all twenty A-T sections, including Q flourishesMarginalia", () => {
  const missingQ = validCP1();
  delete (missingQ as Partial<CP1Discovery>).flourishesMarginalia;
  assert.equal(CP1DiscoverySchema.safeParse(missingQ).success, false);

  const missingA = validCP1();
  delete (missingA as Partial<CP1Discovery>).chronology;
  assert.equal(CP1DiscoverySchema.safeParse(missingA).success, false);
});

test("CP2 requires all five structural cases", () => {
  const missingCombine = validCP2();
  delete (missingCombine as Partial<CP2StressTest>).combineCase;
  assert.equal(CP2StressTestSchema.safeParse(missingCombine).success, false);
});

test("Chapter requires purpose and sourceEnvironment", () => {
  const chapter = {
    number: 1,
    part: 1,
    title: "Chapter",
    purpose: "Explain the period.",
    chronology: "c. 900 BC to c. 800 BC",
    regions: [],
    majorPeople: [],
    majorEvents: [],
    politicalSystems: [],
    militarySystems: [],
    economicSystems: [],
    religiousIntellectualSystems: [],
    ordinaryLife: [],
    sourceEnvironment: "Fragmentary written sources.",
    historiographicalHazards: [],
    misconceptions: [],
    deepDives: [],
    flourishes: [],
    visuals: [],
    synchronizationPoints: [],
    transitionFunction: "Prepare the next chapter.",
  };
  assert.equal(ChapterSchema.safeParse({ ...chapter, purpose: undefined }).success, false);
  assert.equal(ChapterSchema.safeParse({ ...chapter, sourceEnvironment: undefined }).success, false);
});

test("VolumeState accepts CP0 while later checkpoints are null", () => {
  assert.equal(VolumeStateSchema.safeParse(validVolumeState()).success, true);
});

test("approved VolumeState requires a passing final audit", () => {
  const approvedWithoutAudit = validVolumeState("approved");
  assert.equal(VolumeStateSchema.safeParse(approvedWithoutAudit).success, false);

  const approvedWithFailedAudit = validVolumeState("approved");
  approvedWithFailedAudit.finalAudit = {
    passed: false,
    overallScore: 2,
    cp0Audit: { checkpoint: "cp0", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp1Audit: { checkpoint: "cp1", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp2Audit: { checkpoint: "cp2", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp3Audit: { checkpoint: "cp3", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp4Audit: { checkpoint: "cp4", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    crossCheckpointProblems: [],
    finalRevisionInstructions: [],
  };
  assert.equal(VolumeStateSchema.safeParse(approvedWithFailedAudit).success, false);
});

test("human_review_required remains valid with a failed final audit", () => {
  const state = validVolumeState("human_review_required");
  state.finalAudit = {
    passed: false,
    overallScore: 2,
    cp0Audit: { checkpoint: "cp0", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp1Audit: { checkpoint: "cp1", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp2Audit: { checkpoint: "cp2", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp3Audit: { checkpoint: "cp3", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    cp4Audit: { checkpoint: "cp4", passed: false, score: 2, criticalFailures: [], criteria: [], revisionInstructions: [] },
    crossCheckpointProblems: ["Human review required."],
    finalRevisionInstructions: ["Review critical findings."],
  };
  assert.equal(VolumeStateSchema.safeParse(state).success, true);
});