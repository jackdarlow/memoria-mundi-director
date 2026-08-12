import type { AgentRunner } from "./agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CheckpointAudit, AuditCriterion } from "../schemas/audit.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import { qualityRubric } from "../config/quality-rubric.js";

// ─── CP1 mock audit helpers ────────────────────────────────────────────────────

export function buildPassingCp1Audit(rubricCriteria?: QualityCriterion[]): CheckpointAudit {
  const criteria = (rubricCriteria ?? qualityRubric.criteria.cp1).map(
    (rc): AuditCriterion => ({
      id: rc.id,
      checkpoint: "cp1",
      section: rc.section,
      description: rc.description,
      score: 4,
      weight: rc.weight,
      critical: rc.critical,
      passed: true,
      problems: [],
      requiredRevision: "No revision required.",
    })
  );
  return {
    checkpoint: "cp1",
    passed: true,
    score: 4,
    criticalFailures: [],
    criteria,
    revisionInstructions: [],
  };
}

export function buildFailingCp1Audit(
  failingCriterionIds: string[],
  rubricCriteria?: QualityCriterion[]
): CheckpointAudit {
  const failSet = new Set(failingCriterionIds);
  const criteria = (rubricCriteria ?? qualityRubric.criteria.cp1).map(
    (rc): AuditCriterion => {
      const failing = failSet.has(rc.id);
      return {
        id: rc.id,
        checkpoint: "cp1",
        section: rc.section,
        description: rc.description,
        score: failing ? 2 : 4,
        weight: rc.weight,
        critical: rc.critical,
        passed: !failing,
        problems: failing ? [`Section is generic and could belong to another volume.`] : [],
        requiredRevision: failing
          ? `Revise ${rc.id} with volume-specific content.`
          : "No revision required.",
      };
    }
  );
  const criticalFailures = criteria.filter((c) => c.critical && !c.passed).map((c) => c.id);
  return {
    checkpoint: "cp1",
    passed: false,
    score: 2,
    criticalFailures,
    criteria,
    revisionInstructions: failingCriterionIds.map(
      (id) => `Revise ${id}: replace generic content with volume-specific historical substance.`
    ),
  };
}

// ─── CP2 mock audit helpers ────────────────────────────────────────────────────

export function buildPassingCp2Audit(rubricCriteria?: QualityCriterion[]): CheckpointAudit {
  const criteria = (rubricCriteria ?? qualityRubric.criteria.cp2).map(
    (rc): AuditCriterion => ({
      id: rc.id,
      checkpoint: "cp2",
      section: rc.section,
      description: rc.description,
      score: 4,
      weight: rc.weight,
      critical: rc.critical,
      passed: true,
      problems: [],
      requiredRevision: "No revision required.",
    })
  );
  return {
    checkpoint: "cp2",
    passed: true,
    score: 4,
    criticalFailures: [],
    criteria,
    revisionInstructions: [],
  };
}

export function buildFailingCp2Audit(
  failingCriterionIds: string[],
  rubricCriteria?: QualityCriterion[]
): CheckpointAudit {
  const failSet = new Set(failingCriterionIds);
  const criteria = (rubricCriteria ?? qualityRubric.criteria.cp2).map(
    (rc): AuditCriterion => {
      const failing = failSet.has(rc.id);
      return {
        id: rc.id,
        checkpoint: "cp2",
        section: rc.section,
        description: rc.description,
        score: failing ? 2 : 4,
        weight: rc.weight,
        critical: rc.critical,
        passed: !failing,
        problems: failing ? [`CP2 analysis is ceremonial rather than genuinely adversarial.`] : [],
        requiredRevision: failing
          ? `Revise ${rc.id} with substantive adversarial argument.`
          : "No revision required.",
      };
    }
  );
  const criticalFailures = criteria.filter((c) => c.critical && !c.passed).map((c) => c.id);
  return {
    checkpoint: "cp2",
    passed: false,
    score: 2,
    criticalFailures,
    criteria,
    revisionInstructions: failingCriterionIds.map(
      (id) => `Revise ${id}: strengthen the adversarial argument with specific historical evidence.`
    ),
  };
}

// ─── CP2 fixture builders ──────────────────────────────────────────────────────

const STRONG_STRUCTURAL_CASE = {
  viable: true,
  argument: "This option is historically defensible based on evidence of administrative reorganization around 875 BC.",
  evidence: ["Administrative tablets show a clear break in record-keeping around 875 BC."],
  consequences: ["Adjacent volume must absorb the transition period (900-875 BC)."],
};

const WEAK_STRUCTURAL_CASE = {
  viable: false,
  argument: "This option is not viable for this volume.",
  evidence: ["The current structure is coherent."],
  consequences: ["No changes required."],
};

export function buildDefaultCp2(verdict: import("../schemas/cp2.js").CP2Verdict = "retain"): CP2StressTest {
  return {
    retainCase: {
      viable: true,
      argument: "The 900–800 BC boundary marks a genuine administrative and political discontinuity attested in the inscriptional record. No internal evidence compels a different periodization.",
      evidence: ["Royal succession inscriptions from 903 BC and 797 BC mark clear administrative moments.", "No archaeological stratigraphy crosses these boundaries."],
      consequences: ["Adjacent volumes retain their current scopes."],
    },
    expandCase: {
      viable: true,
      argument: "Extending to 920 BC would capture the transitional generation that made the 900 BC polity possible, including the military campaigns attested in fragmentary annals.",
      evidence: ["Fragmentary annals reference a campaign in 915 BC that restructured the successor polity."],
      consequences: ["The preceding volume (c. 1000–920 BC) would contract. Risk: evidence is sparse for 920–900 BC."],
    },
    contractCase: {
      viable: false,
      argument: "Contracting to 870–800 BC would orphan the foundational generation and produce a volume without an opening world.",
      evidence: ["The 900–870 BC evidence is essential context for understanding the mature polity."],
      consequences: ["The preceding volume would have no logical closing world."],
    },
    splitCase: {
      viable: true,
      argument: "A split at 850 BC is defensible: the pre-850 period is one of consolidation while post-850 is one of fragmentation under succession pressure. These are genuinely different historical problems.",
      evidence: ["The 855 BC succession crisis marks a clear break in administrative continuity.", "Post-850 inscriptions reference a different political vocabulary (fragmentation, regional governors)."],
      consequences: ["Creates Volume IVa (900–850 BC) and Volume IVb (850–800 BC). Adjacent volumes unaffected; both proposed volumes have sufficient material."],
    },
    combineCase: {
      viable: false,
      argument: "Combining with the preceding volume (1000–900 BC) is not viable: the two periods represent fundamentally different state forms.",
      evidence: ["Bronze Age vs. Iron Age state organization are categorically distinct."],
      consequences: ["Would produce an incoherent volume spanning two different historical worlds."],
    },
    chronologyProblems: [
      {
        category: "Periodization",
        severity: "medium",
        finding: "The 875–850 BC thin period identified in CP1 may reflect source survival rather than historical thinning. The current structure risks treating absence of evidence as evidence of absence.",
        evidence: ["Survey archaeology in the eastern region is incomplete."],
        requiredResolution: "Distinguish attested thin periods from surveyed gaps before finalizing the chronology.",
      },
    ],
    boundaryProblems: [
      {
        category: "Opening boundary",
        severity: "high",
        finding: "The 900 BC opening boundary is asserted but not defended. CP1 does not explain why 900 BC rather than 895 BC or 910 BC.",
        evidence: ["No foundation event is attested for exactly 900 BC."],
        requiredResolution: "Identify the specific historical moment that justifies 900 BC as the opening, or revise to the nearest attested date.",
      },
    ],
    regionalWeightingProblems: [
      {
        category: "Regional bias",
        severity: "medium",
        finding: "The Core Region receives 70% of the attention despite the Eastern Region accounting for 40% of attested administrative activity.",
        evidence: ["Eastern administrative tablets outnumber Core Region tablets 3:1 in published excavations."],
        requiredResolution: "Rebalance the geographic architecture or justify the Core Region emphasis with a specific historical argument.",
      },
    ],
    sourceSurvivalBias: [
      {
        category: "Elite bias",
        severity: "high",
        finding: "CP1 systematically privileges royal and elite sources. The agricultural economy, which sustained the entire political system, is reconstructed almost entirely from palace distribution records rather than field contexts.",
        evidence: ["Only 3 of 45 attested archaeological sites are non-elite contexts."],
        requiredResolution: "Add field archaeology and paleoecological evidence to balance the elite-heavy source base.",
      },
    ],
    eurocentrismProblems: [],
    antiEurocentricOvercorrection: [],
    missingPoliticalHistory: [],
    missingMilitaryHistory: [
      {
        category: "Missing system",
        severity: "medium",
        finding: "CP1 mentions border conflicts but does not explain the military logistics system: how were armies supplied, how far could they operate, and what was the relationship between military campaigns and the agricultural calendar?",
        evidence: ["No administrative tablets recording military supply are cited in CP1."],
        requiredResolution: "Add the logistical dimension of military history to the military section.",
      },
    ],
    missingEconomicHistory: [],
    missingReligiousHistory: [],
    missingIntellectualHistory: [],
    missingCulturalHistory: [],
    missingTechnology: [],
    missingAgriculture: [],
    missingOrdinaryLife: [],
    missingGeography: [],
    synchronizationProblems: [],
    duplicationProblems: [],
    narrativeDeadZones: [],
    fameBias: [],
    historiographicalTraps: [],
    periodizationProblems: [],
    verdict,
    verdictReason:
      verdict === "retain"
        ? "The 900–800 BC structure is historically defensible and the boundaries are justified by administrative evidence. The CP1 weaknesses (boundary assertion, regional imbalance, source bias) are resolvable within the existing structure."
        : verdict === "split"
        ? "The 850 BC succession crisis marks a genuine historical discontinuity. Split into IVa (900–850 BC) and IVb (850–800 BC) is historically warranted."
        : "The current structure is appropriate for this volume.",
    requiredStructuralChanges:
      verdict === "retain"
        ? [
            "Defend the 900 BC opening boundary with a specific historical moment.",
            "Rebalance the geographic architecture toward the Eastern Region.",
            "Add field archaeology to correct the elite source-survival bias.",
          ]
        : verdict === "split"
        ? [
            "Create Volume IVa (900–850 BC) focused on consolidation.",
            "Create Volume IVb (850–800 BC) focused on fragmentation.",
            "Specify which CP1 materials belong to each split volume.",
          ]
        : ["Review the structural analysis and apply required resolutions."],
  };
}

export function buildCombineCp2(): CP2StressTest {
  return {
    ...buildDefaultCp2("retain"),
    combineCase: {
      viable: true,
      argument: "The 900–800 BC material is too thin to support a standalone volume. Combining with the preceding 1000–900 BC volume would produce a richer account of the entire Iron Age transition.",
      evidence: ["Only 3 excavated sites with clear stratified contexts exist for the 900–800 BC period."],
      consequences: ["The preceding volume (1000–900 BC) becomes a combined 1000–800 BC volume. Requires significant restructuring of the preceding volume."],
    },
    verdict: "combine",
    verdictReason: "The evidence base is too thin for a standalone volume. Combining with the preceding volume is historically warranted.",
    requiredStructuralChanges: [
      "Merge with the preceding 1000–900 BC volume to create a combined 1000–800 BC treatment.",
      "Restructure the preceding volume to accommodate the additional material.",
    ],
  };
}

// ─── MockAgentRunner ──────────────────────────────────────────────────────────

export type MockAgentRunnerOptions = {
  cp0?: CP0Assessment;
  cp1?: CP1Discovery;
  /** CP1 audit sequence (cycles through in order; last repeated when exhausted). */
  auditSequence?: CheckpointAudit[];
  /** CP1 returned by the reviser. */
  revisedCp1?: CP1Discovery;
  /** CP2 stress test override. */
  cp2?: CP2StressTest;
  /** CP2 audit sequence (cycles through in order; last repeated when exhausted). */
  cp2AuditSequence?: CheckpointAudit[];
  /** CP2 returned by the reviser. */
  revisedCp2?: CP2StressTest;
};

export class MockAgentRunner implements AgentRunner {
  private cp0Override?: CP0Assessment;
  private cp1Override?: CP1Discovery;
  private cp1AuditSequence: CheckpointAudit[];
  private cp1AuditCallCount = 0;
  private revisedCp1Override?: CP1Discovery;

  private cp2Override?: CP2StressTest;
  private cp2AuditSequence: CheckpointAudit[];
  private cp2AuditCallCount = 0;
  private revisedCp2Override?: CP2StressTest;

  constructor(options?: MockAgentRunnerOptions) {
    this.cp0Override = options?.cp0;
    this.cp1Override = options?.cp1;
    this.cp1AuditSequence = options?.auditSequence ?? [buildPassingCp1Audit()];
    this.revisedCp1Override = options?.revisedCp1;
    this.cp2Override = options?.cp2;
    this.cp2AuditSequence = options?.cp2AuditSequence ?? [buildPassingCp2Audit()];
    this.revisedCp2Override = options?.revisedCp2;
  }

  // ── CP0 ──────────────────────────────────────────────────────────────────────

  async runCp0Reader(options: {
    rawCp0Text: string;
    sourceFile: string;
    expectedVolumeNumber?: number;
  }): Promise<CP0Assessment> {
    if (this.cp0Override) return this.cp0Override;
    return buildDefaultCp0(options.sourceFile, options.expectedVolumeNumber ?? 1);
  }

  // ── CP1 ──────────────────────────────────────────────────────────────────────

  async runCp1Discovery(_options: {
    cp0Assessment: CP0Assessment;
    rawCp0Text: string;
    adjacentVolumeContext?: string;
  }): Promise<CP1Discovery> {
    if (this.cp1Override) return this.cp1Override;
    return buildDefaultCp1();
  }

  async runCp1Auditor(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    cp1: CP1Discovery;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit> {
    const index = Math.min(this.cp1AuditCallCount, this.cp1AuditSequence.length - 1);
    this.cp1AuditCallCount++;
    return this.cp1AuditSequence[index];
  }

  async runCp1Reviser(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    currentCp1: CP1Discovery;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP1Discovery> {
    if (this.revisedCp1Override) return this.revisedCp1Override;
    return _options.currentCp1;
  }

  // ── CP2 ──────────────────────────────────────────────────────────────────────

  async runCp2StressTester(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    adjacentVolumeContext?: string;
    masterVolumeRegisterContext?: string;
    revisionNumber: number;
  }): Promise<CP2StressTest> {
    if (this.cp2Override) return this.cp2Override;
    return buildDefaultCp2();
  }

  async runCp2Auditor(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    cp2: CP2StressTest;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit> {
    const index = Math.min(this.cp2AuditCallCount, this.cp2AuditSequence.length - 1);
    this.cp2AuditCallCount++;
    return this.cp2AuditSequence[index];
  }

  async runCp2Reviser(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    currentCp2: CP2StressTest;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP2StressTest> {
    if (this.revisedCp2Override) return this.revisedCp2Override;
    return _options.currentCp2;
  }
}

// ─── CP0 / CP1 fixture builders ───────────────────────────────────────────────

export function buildDefaultCp0(sourceFile: string, volumeNumber: number): CP0Assessment {
  return {
    sourceFile,
    inheritedVolumeNumber: volumeNumber,
    inheritedTitle: "Mock Volume",
    inheritedSubtitle: "A mock subtitle for testing",
    inheritedOpeningDate: "c. 900 BC",
    inheritedClosingDate: "c. 800 BC",
    strengths: ["Coherent chronological arc"],
    weaknesses: ["Thin evidence for western regions"],
    boundaryProblems: [],
    regionalProblems: ["Eastern regions underrepresented"],
    structuralProblems: [],
    provisionalVerdict: "Proceed to CP1 with caution regarding regional coverage.",
  };
}

export function buildDefaultCp1(): CP1Discovery {
  const base = {
    summary: "A specific discovery summary.",
    findings: ["A specific finding."],
    unresolvedQuestions: ["A specific unresolved question."],
  };
  return {
    chronology: {
      ...base,
      events: [
        {
          date: "c. 900 BC",
          event: "Foundation of the mock polity",
          regions: ["Core Region"],
          significance: "Establishes the volume's central political problem.",
          confidence: "probable",
        },
      ],
      highDensityPeriods: ["c. 900–875 BC"],
      thinPeriods: ["c. 875–850 BC"],
      chronologyRisks: ["Sparse inscriptional evidence"],
    },
    geographicArchitecture: {
      ...base,
      regions: [
        {
          name: "Core Region",
          tier: "core",
          historicalFunction: "Primary political and economic center",
          sourceBias: "Elite-centered written sources",
          directConnections: ["Secondary Region"],
        },
      ],
      overrepresentedRegions: ["Core Region"],
      underrepresentedRegions: ["Periphery"],
      directConnections: ["Core Region — Secondary Region trade corridor"],
      simultaneityOnly: [],
    },
    statesPeoplesInstitutions: {
      ...base,
      states: ["Mock Polity"],
      peoples: ["Mock People"],
      institutions: ["Royal Court", "Temple Administration"],
      powerStructures: ["Monarchic authority mediated by priestly institution"],
    },
    individuals: {
      ...base,
      people: [
        {
          name: "Mock Ruler",
          role: "King",
          historicalImportance: "Attested foundation of the polity",
          evidenceStatus: "Named in one contemporary inscription",
          chapters: ["1"],
        },
      ],
    },
    politicalDiplomaticHistory: {
      ...base,
      politicalDevelopments: ["Consolidation of royal authority"],
      diplomaticConnections: ["Alliance with neighboring polity"],
      politicalInstitutions: ["Royal council"],
      conflicts: ["Succession dispute c. 875 BC"],
    },
    militaryHistory: {
      ...base,
      conflicts: ["Border conflict c. 880 BC"],
      militarySystems: ["Chariot-based royal army"],
      technologies: ["Iron-tipped spears"],
      consequences: ["Territorial consolidation"],
    },
    economyMaterialSystems: {
      ...base,
      economies: ["Redistributive palace economy"],
      materialSystems: ["Bronze and iron exchange"],
      labor: ["Agricultural labor organized by temple"],
      quantitativeQuestions: ["Scale of grain redistribution"],
    },
    religionIdeas: {
      ...base,
      traditions: ["Mock polytheistic tradition"],
      concepts: ["Divine kingship"],
      practices: ["Annual festival cycle"],
      transformations: ["Priestly reform c. 850 BC"],
    },
    literatureArtScienceTechnology: {
      ...base,
      literaryWorks: ["Royal annals (fragmentary)"],
      artForms: ["Monumental relief sculpture"],
      scientificDevelopments: ["Observational astronomy"],
      technologies: ["Iron smelting"],
    },
    averageJoe: {
      ...base,
      opportunities: [
        {
          title: "Temple worker household",
          socialType: "Temple-dependent laborer",
          place: "Core Region",
          period: "c. 900–850 BC",
          historicalQuestions: ["How were rations allocated?"],
          evidenceBase: ["Administrative tablets recording ration lists"],
          reconstructionLimits: ["No direct voice of workers survives"],
          relatedChapters: ["2"],
        },
      ],
    },
    geographyEnvironment: {
      ...base,
      landscapes: ["River valley with seasonal flooding"],
      climatePatterns: ["Drying trend across the volume period"],
      environmentalChanges: ["Irrigation expansion"],
      geographicConstraints: ["Desert margin limits eastward expansion"],
    },
    primarySourceEnvironment: {
      ...base,
      sourceFamilies: ["Royal inscriptions", "Administrative tablets"],
      survivalPatterns: ["Elite and palatial contexts privileged"],
      accessProblems: ["Unpublished excavation archives"],
      sourceBiases: ["Court-centered perspective; no popular voice"],
    },
    historiographicalProblems: {
      ...base,
      trials: [
        {
          claim: "The polity was expansionist by design",
          competingInterpretations: [
            "Expansion was opportunistic response to drought",
            "Expansion was ideologically driven",
          ],
          evidenceNeeded: ["Contemporary administrative records from border regions"],
          decisionStandard: "Contextual fit with economic and environmental evidence",
          currentAssessment: "Open; expansionism plausible but motive unresolved",
          relatedChapters: ["1", "3"],
        },
      ],
    },
    misconceptions: {
      ...base,
      register: [
        {
          misconception: "The polity collapsed suddenly",
          corrective: "Evidence shows gradual administrative fragmentation over fifty years",
          evidenceNeeded: ["Administrative documents from transition period"],
          relatedChapters: ["4"],
        },
      ],
    },
    mysteries: {
      ...base,
      register: [
        {
          question: "Where was the original capital located?",
          classification: "unresolved_researchable",
          whyUnresolved: "Survey archaeology incomplete in the candidate region",
          evidenceNeeded: ["Systematic survey with LiDAR"],
        },
      ],
    },
    deepDives: {
      ...base,
      candidates: [
        {
          title: "How the palace redistribution system worked",
          subject: "Palace economy",
          historicalQuestion: "How did the palace allocate grain and labor across the polity?",
          whyItMatters: "Explains the economic basis of political authority",
          evidenceNeeded: ["Complete publication of administrative tablets"],
          sourceFamilies: ["Administrative tablets", "Seal impressions"],
          quantitativeNeeds: ["Ration scale estimates"],
          visualNeeds: ["Flow diagram of redistribution circuit"],
          risks: ["Tablets may represent only peak administrative moments"],
          relatedChapters: ["2"],
        },
      ],
    },
    flourishesMarginalia: {
      ...base,
      candidates: [
        {
          title: "The iron-tipped plow",
          category: "Material object",
          description: "A specific iron-tipped plow attested in agricultural records of c. 870 BC",
          historicalQuestion: "When did iron tools enter agricultural use?",
          evidenceNeeded: ["Agricultural administrative records", "Archaeometallurgical analysis"],
          defensibilityRisks: ["Single find context; may not be representative"],
          relatedChapters: ["2"],
        },
      ],
    },
    visualArchitecture: {
      ...base,
      requirements: [
        {
          title: "Political map c. 900 BC",
          type: "Map",
          historicalQuestion: "What was the territorial extent of the polity at its peak?",
          evidenceRequired: ["Boundary inscriptions", "Archaeological surveys"],
          uncertaintyDisplay: "Dashed lines for uncertain frontiers",
          relatedChapters: ["1"],
        },
      ],
    },
    globalSynchronization: {
      ...base,
      synchronizationPoints: [
        {
          date: "c. 900 BC",
          focalEvent: "Foundation of mock polity",
          elsewhere: ["Mediterranean: early Iron Age settlement patterns", "China: Western Zhou peak"],
          relationship: "parallel",
          significance: "Iron Age transitions occurring across Eurasia without demonstrable connection",
        },
      ],
    },
    transition: {
      ...base,
      openingWorld: "A fragmented post-Bronze Age landscape with emerging Iron Age polities",
      transformations: [
        "Consolidation of territorial authority",
        "Iron adoption in agriculture and warfare",
        "Administrative elaboration",
      ],
      closingWorld: "A more integrated polity facing succession instability",
      whyNextVolumeIsDifferent:
        "The next volume inherits an established state facing external pressure rather than internal consolidation",
    },
  };
}
