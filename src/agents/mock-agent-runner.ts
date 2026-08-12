import type { AgentRunner } from "./agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { CheckpointAudit, AuditCriterion, FinalAudit } from "../schemas/audit.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import { qualityRubric } from "../config/quality-rubric.js";
import type { CrossCheckpointIntegrityResult } from "../services/cross-checkpoint-integrity.js";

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

// ─── CP3 mock audit helpers ────────────────────────────────────────────────────

export function buildPassingCp3Audit(rubricCriteria?: QualityCriterion[]): CheckpointAudit {
  const criteria = (rubricCriteria ?? qualityRubric.criteria.cp3).map(
    (rc): AuditCriterion => ({
      id: rc.id,
      checkpoint: "cp3",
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
    checkpoint: "cp3",
    passed: true,
    score: 4,
    criticalFailures: [],
    criteria,
    revisionInstructions: [],
  };
}

export function buildFailingCp3Audit(
  failingCriterionIds: string[],
  rubricCriteria?: QualityCriterion[]
): CheckpointAudit {
  const failSet = new Set(failingCriterionIds);
  const criteria = (rubricCriteria ?? qualityRubric.criteria.cp3).map(
    (rc): AuditCriterion => {
      const failing = failSet.has(rc.id);
      return {
        id: rc.id,
        checkpoint: "cp3",
        section: rc.section,
        description: rc.description,
        score: failing ? 2 : 4,
        weight: rc.weight,
        critical: rc.critical,
        passed: !failing,
        problems: failing ? [`CP3 does not adequately resolve this criterion.`] : [],
        requiredRevision: failing
          ? `Revise ${rc.id} with historically grounded adjudication.`
          : "No revision required.",
      };
    }
  );
  const criticalFailures = criteria.filter((c) => c.critical && !c.passed).map((c) => c.id);
  return {
    checkpoint: "cp3",
    passed: false,
    score: 2,
    criticalFailures,
    criteria,
    revisionInstructions: failingCriterionIds.map(
      (id) => `Revise ${id}: provide specific historical evidence for your adjudication decision.`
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
      argument: "A split at 850 BC is defensible: the pre-850 period is one of consolidation while post-850 is one of fragmentation under succession pressure.",
      evidence: ["The 855 BC succession crisis marks a clear break in administrative continuity.", "Post-850 inscriptions reference a different political vocabulary."],
      consequences: ["Creates Volume IVa (900–850 BC) and Volume IVb (850–800 BC). Adjacent volumes unaffected."],
    },
    combineCase: {
      viable: false,
      argument: "Combining with the preceding volume (1000–900 BC) is not viable: the two periods represent fundamentally different state forms.",
      evidence: ["Bronze Age vs. Iron Age state organization are categorically distinct."],
      consequences: ["Would produce an incoherent volume spanning two different historical worlds."],
    },
    chronologyProblems: [],
    boundaryProblems: [
      { category: "Opening boundary", severity: "high", finding: "The 900 BC opening boundary is asserted but not defended.", evidence: ["No foundation event is attested for exactly 900 BC."], requiredResolution: "Identify the specific historical moment that justifies 900 BC as the opening." },
    ],
    regionalWeightingProblems: [],
    sourceSurvivalBias: [],
    eurocentrismProblems: [],
    antiEurocentricOvercorrection: [],
    missingPoliticalHistory: [],
    missingMilitaryHistory: [],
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
        ? "The 900–800 BC structure is historically defensible. CP1 weaknesses are resolvable within the existing structure."
        : verdict === "split"
        ? "The 850 BC succession crisis marks a genuine historical discontinuity. Split into IVa (900–850 BC) and IVb (850–800 BC) is historically warranted."
        : "The current structure is appropriate for this volume.",
    requiredStructuralChanges:
      verdict === "retain"
        ? ["Defend the 900 BC opening boundary with a specific historical moment."]
        : verdict === "split"
        ? ["Create Volume IVa (900–850 BC).", "Create Volume IVb (850–800 BC)."]
        : ["Review the structural analysis."],
  };
}

export function buildCombineCp2(): CP2StressTest {
  return {
    ...buildDefaultCp2("retain"),
    combineCase: {
      viable: true,
      argument: "The 900–800 BC material is too thin to support a standalone volume.",
      evidence: ["Only 3 excavated sites with clear stratified contexts exist for the 900–800 BC period."],
      consequences: ["The preceding volume (1000–900 BC) becomes a combined 1000–800 BC volume."],
    },
    verdict: "combine",
    verdictReason: "The evidence base is too thin for a standalone volume.",
    requiredStructuralChanges: ["Merge with the preceding 1000–900 BC volume."],
  };
}

// ─── CP3 fixture builders ──────────────────────────────────────────────────────

function makeChapter(number: number, partNumber: number, titleSuffix: string): import("../schemas/cp3.js").Chapter {
  return {
    number,
    part: partNumber,
    title: `Chapter ${number}: ${titleSuffix}`,
    purpose: `This chapter explains the historical transformation of the mock polity during the ${titleSuffix.toLowerCase()} phase (c. ${870 + number * 10}–${880 + number * 10} BC), specifically how administrative reorganization resolved the succession pressure that opened the chapter. The reader will understand why this period produced a different kind of political authority from what preceded it.`,
    chronology: `c. ${870 + number * 10}–${880 + number * 10} BC`,
    regions: ["Core Region", "Eastern Region"],
    majorPeople: ["Mock Ruler", "Temple Administrator"],
    majorEvents: [`Administrative reform of ${875 + number} BC`],
    politicalSystems: ["Palace redistribution system"],
    militarySystems: ["Royal chariot corps"],
    economicSystems: ["Temple grain redistribution"],
    religiousIntellectualSystems: ["Royal cult"],
    ordinaryLife: ["Agricultural workers in the Core Region"],
    sourceEnvironment: `Administrative tablets and royal inscriptions from c. ${870 + number * 10} BC. Fragmentary; elite-centered.`,
    historiographicalHazards: ["Teleological reading of administrative complexity"],
    misconceptions: ["That administrative reform was ideologically driven rather than pragmatic"],
    deepDives: ["Palace redistribution system"],
    flourishes: ["The iron-tipped plow"],
    visuals: ["Political map c. 900 BC"],
    synchronizationPoints: ["c. 900 BC: Iron Age transitions across Eurasia"],
    transitionFunction: `This chapter closes with the establishment of the ${titleSuffix.toLowerCase()} pattern, which the next chapter inherits as a baseline for the subsequent transformation.`,
  };
}

export function buildDefaultCp3(): CP3StructuralFreeze {
  const part1Chapters = [makeChapter(1, 1, "Foundation"), makeChapter(2, 1, "Consolidation")];
  const part2Chapters = [makeChapter(3, 2, "Fragmentation"), makeChapter(4, 2, "Dissolution")];

  return {
    finalVolumeNumber: 4,
    title: "The Mock Polity: Consolidation and Fragmentation",
    subtitle: "How administrative reorganization sustained and then undermined territorial authority, c. 900–800 BC",
    openingDate: "c. 900 BC",
    closingDate: "c. 800 BC",
    centralHistoricalProblem: "How did a polity established through administrative innovation in c. 900 BC sustain territorial authority for a century before fragmentation made it impossible to maintain?",
    narrativeThesis: "The Mock Polity's century of coherence rested on a palace redistribution system that created the political loyalty it required — and the succession pressures that eventually destroyed it.",
    openingBoundaryRationale: "The c. 900 BC boundary is justified by the royal succession inscriptions that mark the first attested administrative reorganization of the mock polity. No earlier date has equivalent documentary weight.",
    closingBoundaryRationale: "The c. 800 BC boundary coincides with the fragmentation of the palace redistribution system into regional sub-systems, attested in administrative tablets from at least three regions independently.",
    regionalBalance: [
      "Core Region appears in every chapter as the political and administrative center.",
      "Eastern Region appears in Chapters 2 and 3 as the primary agricultural producer.",
      "Periphery appears in Chapter 4 as the fragmentation zone.",
    ],
    parts: [
      {
        number: 1,
        title: "Part I: Administrative Consolidation (c. 900–850 BC)",
        purpose: "Traces the emergence of the palace redistribution system and its role in creating political loyalty across the expanding polity during the first half of the volume period.",
        chapters: part1Chapters,
      },
      {
        number: 2,
        title: "Part II: Succession Crisis and Fragmentation (c. 850–800 BC)",
        purpose: "Analyzes how succession pressure after c. 855 BC eroded the administrative foundation and produced the fragmented landscape that closes the volume.",
        chapters: part2Chapters,
      },
    ],
    chapters: [...part1Chapters, ...part2Chapters],
    majorIndividuals: [
      {
        name: "Mock Ruler",
        role: "King",
        historicalImportance: "Attested founder of the administrative system that defines the volume's opening world.",
        evidenceStatus: "Named in one contemporary inscription from c. 903 BC.",
        chapters: ["1", "2"],
      },
    ],
    majorEvents: [
      "Administrative reorganization c. 900 BC",
      "Succession crisis c. 855 BC",
      "Fragmentation of the redistribution system c. 800 BC",
    ],
    majorSystems: [
      "Palace redistribution system",
      "Royal chariot corps",
      "Temple grain management",
    ],
    deepDives: [
      {
        title: "How the palace redistribution system worked",
        subject: "Palace economy",
        historicalQuestion: "How did the palace allocate grain and labor across the polity?",
        whyItMatters: "Explains the economic basis of political authority.",
        evidenceNeeded: ["Complete publication of administrative tablets"],
        sourceFamilies: ["Administrative tablets", "Seal impressions"],
        quantitativeNeeds: ["Ration scale estimates"],
        visualNeeds: ["Flow diagram of redistribution circuit"],
        risks: ["Tablets may represent only peak administrative moments"],
        relatedChapters: ["2"],
      },
    ],
    averageJoeOpportunities: [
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
    misconceptionTargets: [
      {
        misconception: "The polity collapsed suddenly",
        corrective: "Evidence shows gradual administrative fragmentation over fifty years.",
        evidenceNeeded: ["Administrative documents from transition period"],
        relatedChapters: ["4"],
      },
    ],
    historiographicalTrials: [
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
    globalSynchronizationPoints: [
      {
        date: "c. 900 BC",
        focalEvent: "Foundation of mock polity",
        elsewhere: ["Mediterranean: early Iron Age settlement patterns", "China: Western Zhou peak"],
        relationship: "parallel",
        significance: "Iron Age transitions occurring across Eurasia without demonstrable connection.",
      },
    ],
    visualRequirements: [
      {
        title: "Political map c. 900 BC",
        type: "Map",
        historicalQuestion: "What was the territorial extent of the polity at its peak?",
        evidenceRequired: ["Boundary inscriptions", "Archaeological surveys"],
        uncertaintyDisplay: "Dashed lines for uncertain frontiers",
        relatedChapters: ["1"],
      },
    ],
    transitionToNextVolume: "The next volume inherits a fragmented landscape where regional sub-systems have replaced the palace redistribution network. This is a categorically different historical problem: not how authority is sustained but how it is reconstructed under external pressure.",
    cp2Resolutions: [
      {
        cp2FindingCategory: "Opening boundary",
        cp2Finding: "The 900 BC opening boundary is asserted but not defended. CP1 does not explain why 900 BC rather than 895 BC or 910 BC.",
        severity: "high",
        decision: "partially_accepted",
        reasoning: "The CP2 prosecution correctly identifies the weakness. The 900 BC boundary reflects the date of the first attested royal succession inscription (Tablet MMR-003), which marks the beginning of the administrative system that defines this volume. This is now stated in openingBoundaryRationale.",
        structuralConsequence: "Opening boundary confirmed at c. 900 BC with explicit justification. No chapter restructuring required.",
        affectedChapters: [1],
        adjacentVolumeConsequence: "The preceding volume's closing world now ends at the same administrative moment. No overlap.",
      },
    ],
    structuralEscalationResolution: null,
  };
}

export function buildSplitCp3(createsImpossibleOverlap = false): CP3StructuralFreeze {
  const base = buildDefaultCp3();
  return {
    ...base,
    structuralEscalationResolution: {
      cp2Verdict: "split",
      decision: "accepted",
      reasoning: "The 850 BC succession crisis creates a genuine historical discontinuity. Part I (consolidation) and Part II (fragmentation) are sufficiently distinct to warrant separate volumes. The evidence base supports both.",
      splitBoundary: "c. 850 BC",
      resultingVolumes: [
        {
          identity: "volume_04a",
          proposedTitle: "The Mock Polity: Administrative Consolidation",
          openingDate: "c. 900 BC",
          closingDate: "c. 850 BC",
          centralProblem: "How did administrative innovation create territorial authority?",
          materials: ["Part I chapters (1-2)", "Palace redistribution material", "Foundation inscriptions"],
        },
        {
          identity: "volume_04b",
          proposedTitle: "The Mock Polity: Succession and Fragmentation",
          openingDate: "c. 850 BC",
          closingDate: "c. 800 BC",
          centralProblem: "How did succession pressure erode the administrative foundation?",
          materials: ["Part II chapters (3-4)", "Fragmentation period material", "Post-crisis inscriptions"],
        },
      ],
      affectedVolumes: null,
      combinedIdentity: null,
      combinedDates: null,
      combineHistoricalRationale: null,
      adjacentVolumeConsequences: [
        "The preceding volume (Vol. 3) retains its current closing boundary at c. 900 BC.",
        "The following volume (Vol. 5) retains its current opening boundary at c. 800 BC.",
      ],
      masterVolumeRegisterImplications: [
        "Volume 4 splits into Volume 4a and Volume 4b.",
        "All subsequent volume numbers remain unchanged.",
      ],
      createsImpossibleOverlap,
    },
  };
}

export function buildCombineCp3(): CP3StructuralFreeze {
  const base = buildDefaultCp3();
  return {
    ...base,
    structuralEscalationResolution: {
      cp2Verdict: "combine",
      decision: "accepted",
      reasoning: "The evidence base for the 900–800 BC period is insufficient for a standalone volume. Combining with the preceding 1000–900 BC volume produces a richer account of the entire Iron Age transition.",
      splitBoundary: null,
      resultingVolumes: null,
      affectedVolumes: ["volume_03", "volume_04"],
      combinedIdentity: "volume_03_04_combined",
      combinedDates: "c. 1000–800 BC",
      combineHistoricalRationale: "Both periods share the same administrative tradition and the later period is intelligible only against the earlier background. A combined volume avoids the artificial periodization imposed by insufficient evidence.",
      adjacentVolumeConsequences: [
        "Volume 3 is absorbed. Volume 2's closing boundary is unaffected.",
        "The following volume (Vol. 5) retains its current opening boundary.",
      ],
      masterVolumeRegisterImplications: [
        "Volumes 3 and 4 merge into a single combined volume (1000–800 BC).",
        "Subsequent volume numbers shift down by one.",
      ],
      createsImpossibleOverlap: false,
    },
  };
}

export function buildRejectedSplitCp3(): CP3StructuralFreeze {
  const base = buildDefaultCp3();
  return {
    ...base,
    // Boundaries unchanged from the original — split rejected, retain structure
    structuralEscalationResolution: {
      cp2Verdict: "split",
      decision: "rejected",
      reasoning: "The 850 BC succession crisis, while historically significant, does not create a sufficient evidential gap to justify two separate volumes. Both periods share the same palace redistribution system and are best understood together. Splitting would produce a 50-year volume (IVb) with insufficient evidence to sustain a standalone narrative.",
      splitBoundary: null,
      resultingVolumes: null,
      affectedVolumes: null,
      combinedIdentity: null,
      combinedDates: null,
      combineHistoricalRationale: null,
      adjacentVolumeConsequences: ["No change to adjacent volumes."],
      masterVolumeRegisterImplications: ["Volume structure unchanged."],
      createsImpossibleOverlap: false,
    },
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
  /** CP3 structural freeze override. */
  cp3?: CP3StructuralFreeze;
  /** CP3 audit sequence (cycles through in order; last repeated when exhausted). */
  cp3AuditSequence?: CheckpointAudit[];
  /** CP3 returned by the reviser. */
  revisedCp3?: CP3StructuralFreeze;
  /** CP4 research mobilization override. */
  cp4?: CP4ResearchMobilization;
  /** CP4 audit sequence (cycles through in order; last repeated when exhausted). */
  cp4AuditSequence?: CheckpointAudit[];
  /** CP4 returned by the reviser. */
  revisedCp4?: CP4ResearchMobilization;
  /** Final audit override (returned for every call regardless of sequence). */
  finalAudit?: FinalAudit;
  /** Final audit sequence (cycles through; last repeated when exhausted). */
  finalAuditSequence?: FinalAudit[];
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

  private cp3Override?: CP3StructuralFreeze;
  private cp3AuditSequence: CheckpointAudit[];
  private cp3AuditCallCount = 0;
  private revisedCp3Override?: CP3StructuralFreeze;

  private cp4Override?: CP4ResearchMobilization;
  private cp4AuditSequence: CheckpointAudit[];
  private cp4AuditCallCount = 0;
  private revisedCp4Override?: CP4ResearchMobilization;

  private finalAuditOverride?: FinalAudit;
  private finalAuditSeqArr: FinalAudit[];
  private finalAuditCallCount = 0;

  constructor(options?: MockAgentRunnerOptions) {
    this.cp0Override = options?.cp0;
    this.cp1Override = options?.cp1;
    this.cp1AuditSequence = options?.auditSequence ?? [buildPassingCp1Audit()];
    this.revisedCp1Override = options?.revisedCp1;
    this.cp2Override = options?.cp2;
    this.cp2AuditSequence = options?.cp2AuditSequence ?? [buildPassingCp2Audit()];
    this.revisedCp2Override = options?.revisedCp2;
    this.cp3Override = options?.cp3;
    this.cp3AuditSequence = options?.cp3AuditSequence ?? [buildPassingCp3Audit()];
    this.revisedCp3Override = options?.revisedCp3;
    this.cp4Override = options?.cp4;
    this.cp4AuditSequence = options?.cp4AuditSequence ?? [buildPassingCp4Audit()];
    this.revisedCp4Override = options?.revisedCp4;
    this.finalAuditOverride = options?.finalAudit;
    this.finalAuditSeqArr = options?.finalAuditSequence ?? [buildPassingFinalAudit()];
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

  // ── CP3 ──────────────────────────────────────────────────────────────────────

  async runCp3StructuralEditor(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    cp2Audit: CheckpointAudit | null;
    adjacentVolumeContext?: string;
    structuralEscalation: StructuralEscalation | null;
    revisionNumber: number;
  }): Promise<CP3StructuralFreeze> {
    if (this.cp3Override) return this.cp3Override;
    return buildDefaultCp3();
  }

  async runCp3Auditor(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    cp3: CP3StructuralFreeze;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit> {
    const index = Math.min(this.cp3AuditCallCount, this.cp3AuditSequence.length - 1);
    this.cp3AuditCallCount++;
    return this.cp3AuditSequence[index];
  }

  async runCp3Reviser(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    currentCp3: CP3StructuralFreeze;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP3StructuralFreeze> {
    if (this.revisedCp3Override) return this.revisedCp3Override;
    return _options.currentCp3;
  }

  // ── CP4 ──────────────────────────────────────────────────────────────────────

  async runCp4Mobilizer(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    approvedCp3: CP3StructuralFreeze;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP4ResearchMobilization> {
    if (this.cp4Override) return this.cp4Override;
    return buildDefaultCp4(_options.approvedCp3);
  }

  async runCp4Auditor(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    approvedCp3: CP3StructuralFreeze;
    cp4: CP4ResearchMobilization;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit> {
    const index = Math.min(this.cp4AuditCallCount, this.cp4AuditSequence.length - 1);
    this.cp4AuditCallCount++;
    return this.cp4AuditSequence[index];
  }

  async runCp4Reviser(_options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    approvedCp3: CP3StructuralFreeze;
    currentCp4: CP4ResearchMobilization;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP4ResearchMobilization> {
    if (this.revisedCp4Override) return this.revisedCp4Override;
    return _options.currentCp4;
  }

  // ── Final Audit ───────────────────────────────────────────────────────────────

  async runFinalAuditor(_options: {
    rawCp0Text: string;
    cp0: CP0Assessment;
    approvedCp1: CP1Discovery;
    cp1Audit: CheckpointAudit | null;
    approvedCp2: CP2StressTest;
    cp2Audit: CheckpointAudit | null;
    approvedCp3: CP3StructuralFreeze;
    cp3Audit: CheckpointAudit | null;
    approvedCp4: CP4ResearchMobilization;
    cp4Audit: CheckpointAudit | null;
    integrityResult: CrossCheckpointIntegrityResult;
    structuralEscalation: StructuralEscalation | null;
    adjacentVolumeContext?: string;
    governingDirective?: string;
    profile: QualityProfileName;
    revisionNumber: number;
  }): Promise<FinalAudit> {
    if (this.finalAuditOverride) return this.finalAuditOverride;
    const index = Math.min(this.finalAuditCallCount, this.finalAuditSeqArr.length - 1);
    this.finalAuditCallCount++;
    return this.finalAuditSeqArr[index];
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

// ─── CP4 fixture builders ──────────────────────────────────────────────────────

const CP4_RUBRIC_CRITERIA = [
  ...qualityRubric.criteria.cp4,
  ...qualityRubric.criteria.cross_checkpoint.filter((c) => c.section === "mobilization"),
];

export function buildDefaultCp4(approvedCp3?: CP3StructuralFreeze): CP4ResearchMobilization {
  const cp3 = approvedCp3 ?? buildDefaultCp3();

  const deepDivePackets: CP4ResearchMobilization["deepDivePackets"] = cp3.deepDives.map(
    (dd, i) => ({
      id: `deep-dive-${i + 1}`,
      subject: dd.title,
      priority: "I" as const,
      questionsToAnswer: [dd.historicalQuestion, "What does this tell us about broader administrative patterns?"],
      evidenceNeeded: dd.evidenceNeeded,
      primarySourceFamilies: dd.sourceFamilies,
      secondaryScholarshipNeeds: [`Specialist monographs on ${dd.subject}`, "Recent journal articles on this class of evidence"],
      historiographicalProblem: `How to evaluate competing interpretations of ${dd.subject} in this period`,
      quantitativeNeeds: dd.quantitativeNeeds,
      visualNeeds: dd.visualNeeds,
      relatedChapters: dd.relatedChapters,
      architectureChangingPotential:
        "If the tablet corpus contradicts the redistribution model, Chapter 2 scope must be revised to reflect a barter rather than centralized economy.",
    })
  );

  const averageJoePackets: CP4ResearchMobilization["averageJoePackets"] = cp3.averageJoeOpportunities.map(
    (aj, i) => ({
      id: `average-joe-${i + 1}`,
      subject: aj.title,
      priority: "II" as const,
      questionsToAnswer: aj.historicalQuestions,
      evidenceNeeded: aj.evidenceBase,
      primarySourceFamilies: aj.evidenceBase,
      secondaryScholarshipNeeds: [
        `Social history scholarship on ${aj.socialType} in the Iron Age Near East`,
        "Comparative household archaeology studies",
      ],
      historiographicalProblem:
        "Representativeness of administrative ration records for reconstructing ordinary household life",
      quantitativeNeeds: ["Ration scale estimates for the period c. 900-850 BC"],
      visualNeeds: ["Domestic space reconstruction if architectural evidence permits"],
      relatedChapters: aj.relatedChapters,
      architectureChangingPotential:
        "Unlikely to change architecture; could refine chapter emphasis toward economic rather than political narrative.",
    })
  );

  return {
    dossiers: deepDivePackets,
    primarySourceAcquisition: [
      {
        subject: "Administrative tablets corpus (MMR series)",
        authors: [],
        works: ["Palace Archive Publication (Smith et al., expected 2027)", "Preliminary tablet catalogue (Jones 2019)"],
        archives: ["National Museum Archive, Core Region excavation series"],
        documentaryCollections: ["MMR administrative series, tablets MMR-001 through MMR-347"],
        inscriptionCorpora: ["Mock Polity Inscription Corpus, vol. 3 (royal period)"],
        archaeologicalDatasets: ["Core Region settlement survey (2015–2022, Brown)"],
        translatedEditions: ["Administrative Tablets: A Selection (Smith 2010)", "Palace Economy Documents (Williams 2018)"],
        digitalRepositories: ["ORACC mock-polity project", "Cuneiform Digital Library Initiative"],
        manuscriptTraditions: [],
        notes: [
          "Priority access to unpublished tablets requested through excavation director (Dr. Jones)",
          "Expect 6–12 month delay for full corpus access",
        ],
      },
    ],
    secondaryScholarshipMap: [
      "Palace economy and redistribution: Smith 2010, Jones 2015, Brown 2019, Williams 2021",
      "Iron Age Near Eastern transitions: Johnson 2008, Williams 2014, Garcia 2020",
      "Administrative tablet interpretation: Chen 2016, Patel 2018",
      "Succession politics in Iron Age polities: Martinez 2017",
    ],
    historiographicalTrials: cp3.historiographicalTrials,
    quantitativeLedger: [
      {
        claimOrNumber: "Palace redistributed goods to approximately 500 dependents at its peak",
        category: "Population / dependency scale",
        anticipatedEvidenceType: "archaeological_estimate",
        verificationMethod:
          "Ration tablet analysis (total ration units / standard household allocation) cross-checked against storage capacity estimates from palace excavation reports",
        relatedChapters: ["2"],
      },
      {
        claimOrNumber: "Administrative reorganization c. 900 BC marks the volume opening",
        category: "Absolute chronology",
        anticipatedEvidenceType: "contemporary_documentary",
        verificationMethod:
          "Cross-reference royal succession inscriptions (MMR-003, MMR-012) with independent stratigraphic dating from Core Region excavation",
        relatedChapters: ["1"],
      },
    ],
    claimVerificationTargets: [
      "Administrative reorganization c. 900 BC is the volume founding moment — verify against all primary sources",
      "Succession crisis of c. 855 BC caused measurable administrative disruption — verify via tablet production rate changes",
      "Palace redistribution system created political loyalty — verify via comparative evidence from collapse period",
      "Fragmentation of redistribution into regional sub-systems occurred c. 800 BC — verify via tablets from at least three independent regions",
    ],
    deepDivePackets,
    averageJoePackets,
    visualResearchProgram: cp3.visualRequirements.map(
      (v) =>
        `${v.title}: ${v.historicalQuestion} — Evidence: ${v.evidenceRequired.join(", ")}. Uncertainty display: ${v.uncertaintyDisplay}`
    ),
    chronologyProgram: [
      "Verify c. 900 BC founding date: cross-reference MMR-003 inscription date with stratigraphic sequence in Core Region",
      "Establish chronological relationship between succession crisis (c. 855 BC) and measurable administrative disruption (tablet production gaps)",
      "Confirm c. 800 BC fragmentation date via independent regional sub-system attestations",
    ],
    evidenceRiskRegister: [
      {
        subject: "Palace administrative tablets (MMR series)",
        riskType: "Publication lag / restricted access",
        severity: "high",
        description:
          "Key tablet corpus (MMR-200 through MMR-347) is unpublished. Research on Chapter 2 economic arguments depends on excavation team cooperation and publication timeline.",
        mitigation:
          "Use published selection (MMR-001 to MMR-199) for initial arguments; request unpublished access through excavation director. Flag dependency in chapter drafts.",
        relatedChapters: ["1", "2"],
      },
      {
        subject: "Border region administrative records",
        riskType: "Survival bias",
        severity: "medium",
        description:
          "Peripheral region records survive only in fragmentary form, biasing CP1 expansionism historiographical trial toward core-region perspective.",
        mitigation:
          "Use negative evidence explicitly; cite absence of peripheral records as evidence of administrative asymmetry rather than absence of activity.",
        relatedChapters: ["1", "3"],
      },
    ],
    researchPriorities: [
      "I: Secure access to unpublished administrative tablet corpus (MMR-200 to MMR-347) — prerequisite for Chapter 2 economic argument",
      "I: Verify c. 900 BC absolute chronology against stratigraphic sequence — prerequisite for volume opening date",
      "II: Complete Core Region settlement survey integration — required for geographic architecture claims",
      "II: Resolve historiographical trial on expansionism through border region evidence",
      "III: Visual research programme — political map and redistribution flow diagram",
      "IV: Chronology programme for internal dates within volume period",
    ],
  };
}

export function buildPassingCp4Audit(rubricCriteria?: QualityCriterion[]): CheckpointAudit {
  const criteria = (rubricCriteria ?? CP4_RUBRIC_CRITERIA).map(
    (rc): AuditCriterion => ({
      id: rc.id,
      checkpoint: "cp4",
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
    checkpoint: "cp4",
    passed: true,
    score: 4,
    criticalFailures: [],
    criteria,
    revisionInstructions: [],
  };
}

export function buildFailingCp4Audit(
  failingCriterionIds: string[],
  rubricCriteria?: QualityCriterion[]
): CheckpointAudit {
  const failSet = new Set(failingCriterionIds);
  const criteria = (rubricCriteria ?? CP4_RUBRIC_CRITERIA).map(
    (rc): AuditCriterion => {
      const failing = failSet.has(rc.id);
      return {
        id: rc.id,
        checkpoint: "cp4",
        section: rc.section,
        description: rc.description,
        score: failing ? 1 : 4,
        weight: rc.weight,
        critical: rc.critical,
        passed: !failing,
        problems: failing ? [`CP4 does not adequately address this criterion.`] : [],
        requiredRevision: failing
          ? `Revise ${rc.id} with volume-specific, actionable research content.`
          : "No revision required.",
      };
    }
  );
  const criticalFailures = criteria.filter((c) => c.critical && !c.passed).map((c) => c.id);
  return {
    checkpoint: "cp4",
    passed: false,
    score: 1,
    criticalFailures,
    criteria,
    revisionInstructions: failingCriterionIds.map(
      (id) => `Revise ${id}: replace generic content with volume-specific names, corpora, and verification methods.`
    ),
  };
}

// ─── Final Audit fixture builders ─────────────────────────────────────────────

/** Cross-checkpoint criteria evaluated in the final cp0Audit sub-audit (non-mobilization). */
const FINAL_AUDIT_CP0_CRITERIA = qualityRubric.criteria.cross_checkpoint.filter(
  (c) => c.section !== "mobilization"
);

/** CP4 criteria evaluated in the final cp4Audit sub-audit (cp4 rubric + cross_checkpoint mobilization). */
const FINAL_AUDIT_CP4_CRITERIA = [
  ...qualityRubric.criteria.cp4,
  ...qualityRubric.criteria.cross_checkpoint.filter((c) => c.section === "mobilization"),
];

type SubAuditCheckpoint = "cp0" | "cp1" | "cp2" | "cp3" | "cp4";

function buildPassingSubAudit(
  checkpoint: SubAuditCheckpoint,
  criteria: QualityCriterion[]
): CheckpointAudit {
  return {
    checkpoint,
    passed: true,
    score: 4,
    criticalFailures: [],
    criteria: criteria.map(
      (rc): AuditCriterion => ({
        id: rc.id,
        checkpoint,
        section: rc.section,
        description: rc.description,
        score: 4,
        weight: rc.weight,
        critical: rc.critical,
        passed: true,
        problems: [],
        requiredRevision: "No revision required.",
      })
    ),
    revisionInstructions: [],
  };
}

function buildFailingSubAudit(
  checkpoint: SubAuditCheckpoint,
  criteria: QualityCriterion[],
  failSet: Set<string>
): CheckpointAudit {
  const auditCriteria = criteria.map(
    (rc): AuditCriterion => {
      const failing = failSet.has(rc.id);
      return {
        id: rc.id,
        checkpoint,
        section: rc.section,
        description: rc.description,
        score: failing ? 1 : 4,
        weight: rc.weight,
        critical: rc.critical,
        passed: !failing,
        problems: failing
          ? [`Final audit: ${rc.id} is generic or insufficient for this volume.`]
          : [],
        requiredRevision: failing
          ? `Revise ${rc.id} with volume-specific depth and specificity.`
          : "No revision required.",
      };
    }
  );
  const criticalFailures = auditCriteria
    .filter((c) => c.critical && !c.passed)
    .map((c) => c.id);
  const hasAnyFailing = auditCriteria.some((c) => !c.passed);
  return {
    checkpoint,
    passed: !hasAnyFailing,
    score: criticalFailures.length > 0 ? 1 : hasAnyFailing ? 2 : 4,
    criticalFailures,
    criteria: auditCriteria,
    revisionInstructions: auditCriteria
      .filter((c) => !c.passed)
      .map((c) => `Revise ${c.id}: depth and specificity insufficient for this volume.`),
  };
}

/**
 * Builds a fully-passing FinalAudit where every criterion scores 4.
 * The deterministic engine will evaluate this as PASS for any profile.
 */
export function buildPassingFinalAudit(): FinalAudit {
  return {
    passed: true,
    overallScore: 4,
    cp0Audit: buildPassingSubAudit("cp0", FINAL_AUDIT_CP0_CRITERIA),
    cp1Audit: buildPassingSubAudit("cp1", qualityRubric.criteria.cp1),
    cp2Audit: buildPassingSubAudit("cp2", qualityRubric.criteria.cp2),
    cp3Audit: buildPassingSubAudit("cp3", qualityRubric.criteria.cp3),
    cp4Audit: buildPassingSubAudit("cp4", FINAL_AUDIT_CP4_CRITERIA),
    crossCheckpointProblems: [],
    finalRevisionInstructions: [],
  };
}

/**
 * Builds a FinalAudit where the specified criterion IDs score 1 (failing).
 * IDs are matched against their owning sub-audit's criterion set.
 * Useful for routing tests: supply a criterion ID from a known checkpoint section.
 */
export function buildFailingFinalAudit(failingCriterionIds: string[]): FinalAudit {
  const failSet = new Set(failingCriterionIds);

  const cp0Audit = buildFailingSubAudit("cp0", FINAL_AUDIT_CP0_CRITERIA, failSet);
  const cp1Audit = buildFailingSubAudit("cp1", qualityRubric.criteria.cp1, failSet);
  const cp2Audit = buildFailingSubAudit("cp2", qualityRubric.criteria.cp2, failSet);
  const cp3Audit = buildFailingSubAudit("cp3", qualityRubric.criteria.cp3, failSet);
  const cp4Audit = buildFailingSubAudit("cp4", FINAL_AUDIT_CP4_CRITERIA, failSet);

  const allPass = [cp0Audit, cp1Audit, cp2Audit, cp3Audit, cp4Audit].every((a) => a.passed);

  // crossCheckpointProblems only populated for cp0Audit failures (genuine cross-checkpoint issues)
  const crossCheckpointProblems = cp0Audit.criteria
    .filter((c) => !c.passed)
    .map((c) => `Cross-checkpoint criterion failed: ${c.id}.`);

  return {
    passed: allPass,
    overallScore: allPass ? 4 : 1,
    cp0Audit,
    cp1Audit,
    cp2Audit,
    cp3Audit,
    cp4Audit,
    crossCheckpointProblems,
    finalRevisionInstructions: allPass
      ? []
      : [cp1Audit, cp2Audit, cp3Audit, cp4Audit]
          .flatMap((a) => a.revisionInstructions)
          .slice(0, 5),
  };
}
