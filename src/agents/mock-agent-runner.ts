import type { AgentRunner } from "./agent-runner.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";

/**
 * Mock AgentRunner for tests. Injects pre-built fixtures without calling the OpenAI API.
 */
export class MockAgentRunner implements AgentRunner {
  private cp0Override?: CP0Assessment;
  private cp1Override?: CP1Discovery;

  constructor(options?: { cp0?: CP0Assessment; cp1?: CP1Discovery }) {
    this.cp0Override = options?.cp0;
    this.cp1Override = options?.cp1;
  }

  async runCp0Reader(options: {
    rawCp0Text: string;
    sourceFile: string;
    expectedVolumeNumber?: number;
  }): Promise<CP0Assessment> {
    if (this.cp0Override) return this.cp0Override;
    return buildDefaultCp0(options.sourceFile, options.expectedVolumeNumber ?? 1);
  }

  async runCp1Discovery(_options: {
    cp0Assessment: CP0Assessment;
    rawCp0Text: string;
    adjacentVolumeContext?: string;
  }): Promise<CP1Discovery> {
    if (this.cp1Override) return this.cp1Override;
    return buildDefaultCp1();
  }
}

export function buildDefaultCp0(
  sourceFile: string,
  volumeNumber: number
): CP0Assessment {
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
          description:
            "A specific iron-tipped plow attested in the agricultural records of c. 870 BC",
          historicalQuestion:
            "When did iron tools enter agricultural use and what did that mean for yields?",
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
          significance:
            "Iron Age transitions occurring across Eurasia without demonstrable connection",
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
