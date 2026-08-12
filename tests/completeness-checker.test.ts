import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkCompleteness,
  type CompletenessInput,
} from "../src/services/completeness-checker.js";
import type { CP1Discovery } from "../src/schemas/cp1.js";

const baseSection = {
  summary: "A specific summary.",
  findings: ["A specific finding."],
  unresolvedQuestions: ["A specific question."],
};

function completeCP1(): CP1Discovery {
  return {
    chronology: {
      ...baseSection,
      events: [{ date: "c. 900 BC", event: "A dated event", regions: ["Region"], significance: "It changes the volume's problem.", confidence: "probable" }],
      highDensityPeriods: ["c. 900 BC"],
      thinPeriods: ["c. 850 BC"],
      chronologyRisks: ["Sparse evidence"],
    },
    geographicArchitecture: {
      ...baseSection,
      regions: [{ name: "Region", tier: "core", historicalFunction: "A connected core", sourceBias: "Uneven survival", directConnections: ["Other region"] }],
      overrepresentedRegions: [],
      underrepresentedRegions: ["Other region"],
      directConnections: ["Trade route"],
      simultaneityOnly: [],
    },
    statesPeoplesInstitutions: { ...baseSection, states: ["State"], peoples: ["People"], institutions: ["Institution"], powerStructures: ["Central authority"] },
    individuals: {
      ...baseSection,
      people: [{ name: "Person", role: "Ruler", historicalImportance: "Reveals the political problem", evidenceStatus: "Attested", chapters: ["1"] }],
    },
    politicalDiplomaticHistory: { ...baseSection, politicalDevelopments: ["Development"], diplomaticConnections: ["Alliance"], politicalInstitutions: ["Court"], conflicts: ["Succession dispute"] },
    militaryHistory: { ...baseSection, conflicts: ["Conflict"], militarySystems: ["Army"], technologies: ["Fortification"], consequences: ["Displacement"] },
    economyMaterialSystems: { ...baseSection, economies: ["Redistribution"], materialSystems: ["Metal exchange"], labor: ["Agricultural labor"], quantitativeQuestions: ["Scale of exchange"] },
    religionIdeas: { ...baseSection, traditions: ["Tradition"], concepts: ["Legitimacy"], practices: ["Ritual"], transformations: ["Reform"] },
    literatureArtScienceTechnology: { ...baseSection, literaryWorks: ["Work"], artForms: ["Monument"], scientificDevelopments: ["Astronomy"], technologies: ["Writing"] },
    averageJoe: {
      ...baseSection,
      opportunities: [{
        title: "A household",
        socialType: "Household",
        place: "Region",
        period: "c. 900 BC",
        historicalQuestions: ["How did it work?"],
        evidenceBase: ["Domestic archaeology"],
        reconstructionLimits: ["Sparse voices"],
        relatedChapters: ["1"],
      }],
    },
    geographyEnvironment: { ...baseSection, landscapes: ["River valley"], climatePatterns: ["Seasonal flooding"], environmentalChanges: ["Irrigation"], geographicConstraints: ["Drought"] },
    primarySourceEnvironment: { ...baseSection, sourceFamilies: ["Inscriptions"], survivalPatterns: ["Elite preservation"], accessProblems: ["Fragmentary corpus"], sourceBiases: ["Court-centered"] },
    historiographicalProblems: {
      ...baseSection,
      trials: [{ claim: "Interpretation", competingInterpretations: ["A", "B"], evidenceNeeded: ["Evidence"], decisionStandard: "Contextual fit", currentAssessment: "Open", relatedChapters: ["1"] }],
    },
    misconceptions: { ...baseSection, register: [{ misconception: "Myth", corrective: "Correction", evidenceNeeded: ["Evidence"], relatedChapters: ["1"] }] },
    mysteries: { ...baseSection, register: [{ question: "What happened?", classification: "unresolved_researchable", whyUnresolved: "Missing evidence", evidenceNeeded: ["New archive"] }] },
    deepDives: {
      ...baseSection,
      candidates: [{ title: "Deep dive", subject: "Subject", historicalQuestion: "Why?", whyItMatters: "It tests the thesis", evidenceNeeded: ["Evidence"], sourceFamilies: ["Archive"], quantitativeNeeds: ["Count"], visualNeeds: ["Map"], risks: ["Bias"], relatedChapters: ["1"] }],
    },
    flourishesMarginalia: {
      ...baseSection,
      candidates: [{ title: "Object", category: "Object", description: "A material object", historicalQuestion: "What does it show?", evidenceNeeded: ["Catalogue"], defensibilityRisks: ["Overinterpretation"], relatedChapters: ["1"] }],
    },
    visualArchitecture: {
      ...baseSection,
      requirements: [{ title: "Map", type: "Map", historicalQuestion: "How did routes connect?", evidenceRequired: ["Geography"], uncertaintyDisplay: "Dashed routes", relatedChapters: ["1"] }],
    },
    globalSynchronization: {
      ...baseSection,
      synchronizationPoints: [{ date: "c. 900 BC", focalEvent: "Event", elsewhere: ["Elsewhere"], relationship: "parallel", significance: "Shows simultaneity" }],
    },
    transition: { ...baseSection, openingWorld: "Opening", transformations: ["Change"], closingWorld: "Closing", whyNextVolumeIsDifferent: "New problem" },
  };
}

function completeCP2(): Record<string, unknown> {
  const structuralCase = { viable: true, argument: "Argument", evidence: [], consequences: [] };
  const problems = [
    "chronologyProblems", "boundaryProblems", "regionalWeightingProblems", "sourceSurvivalBias",
    "eurocentrismProblems", "antiEurocentricOvercorrection", "missingPoliticalHistory",
    "missingMilitaryHistory", "missingEconomicHistory", "missingReligiousHistory",
    "missingIntellectualHistory", "missingCulturalHistory", "missingTechnology",
    "missingAgriculture", "missingOrdinaryLife", "missingGeography", "synchronizationProblems",
    "duplicationProblems", "narrativeDeadZones", "fameBias", "historiographicalTraps",
    "periodizationProblems",
  ].reduce<Record<string, unknown>>((result, key) => {
    result[key] = [];
    return result;
  }, {});
  return {
    retainCase: structuralCase,
    expandCase: structuralCase,
    contractCase: structuralCase,
    splitCase: structuralCase,
    combineCase: structuralCase,
    ...problems,
    verdict: "retain",
    verdictReason: "Retain with revisions",
    requiredStructuralChanges: [],
  };
}

test("technically complete CP1 with no flourishes fails completeness", () => {
  const cp1 = completeCP1();
  cp1.flourishesMarginalia.candidates = [];
  const result = checkCompleteness({ cp1 });
  assert.equal(result.isComplete, false);
  assert.ok(result.objectiveFailures.some((failure) => failure.code === "zero_flourishes"));
});

test("CP1 with one valid flourish passes the objective completeness check", () => {
  const result = checkCompleteness({ cp1: completeCP1() });
  assert.equal(result.isComplete, true);
  assert.equal(result.objectiveFailures.length, 0);
  assert.equal(result.semanticAuditRequired, true);
});

test("CP4 fails when fewer deep-dive packets exist than frozen deep dives", () => {
  const input: CompletenessInput = {
    cp3: { deepDives: [{}, {}, {}], averageJoeOpportunities: [] },
    cp4: { dossiers: [{}], deepDivePackets: [{}, {}], averageJoePackets: [] },
  };
  const result = checkCompleteness(input);
  assert.ok(result.objectiveFailures.some((failure) => failure.code === "insufficient_deep_dive_packets"));
});

test("missing CP2 splitCase is caught by schema and completeness validation", () => {
  const cp2 = completeCP2();
  delete cp2.splitCase;
  const result = checkCompleteness({ cp2 });
  assert.ok(result.objectiveFailures.some((failure) => failure.code === "missing_cp2_structural_case"));
  assert.ok(result.objectiveFailures.some((failure) => failure.code === "invalid_cp2_schema"));
});