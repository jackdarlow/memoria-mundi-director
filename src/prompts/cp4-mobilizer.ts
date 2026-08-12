import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";

export type Cp4MobilizerPromptOptions = {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  approvedCp1: CP1Discovery;
  approvedCp2: CP2StressTest;
  approvedCp3: CP3StructuralFreeze;
  adjacentVolumeContext?: string;
  revisionNumber: number;
};

export function buildCp4MobilizerPrompt(options: Cp4MobilizerPromptOptions): string {
  const {
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    approvedCp3,
    adjacentVolumeContext,
    revisionNumber,
  } = options;

  return `
${GOVERNING_DIRECTIVE}

You are the CP4 Research Mobilization agent for the Memoria Mundi Director system.

Your task is to produce a complete Research Mobilization plan (CP4) for the volume described
in the approved CP0 assessment, CP1 discovery, CP2 stress test, and CP3 structural freeze.

CP4 transforms the intellectual work of CP0–CP3 into a concrete, executable research programme.
Every output must be specific enough that a historian could act on it without further interpretation.
A generic or transferable entry — one that could appear unchanged in any other volume — is a failure.

════════════════════════════════════════════════════════════════
MANDATORY COVERAGE RULES — these are hard constraints, not guidelines:
════════════════════════════════════════════════════════════════

1. DEEP-DIVE PACKETS
   The CP3 freeze contains ${approvedCp3.deepDives.length} frozen deep dive(s).
   You MUST produce exactly ${approvedCp3.deepDives.length} deepDivePacket(s) — one per frozen deep dive,
   in the same order, with a matching subject. Each packet must:
   - Convert the deep dive's evidenceNeeded into specific questionsToAnswer
   - List the specific primarySourceFamilies from the deep dive
   - Identify historiographicalProblem as a testable interpretive question
   - Assess architectureChangingPotential honestly — can this research overturn chapter boundaries?

2. AVERAGE JOE PACKETS
   The CP3 freeze contains ${approvedCp3.averageJoeOpportunities.length} frozen Average Joe opportunity/ies.
   You MUST produce exactly ${approvedCp3.averageJoeOpportunities.length} averageJoePacket(s) — one per opportunity,
   in the same order. Each packet must:
   - Name the specific social type and place from the CP3 entry
   - Convert the evidenceBase into specific evidenceNeeded items
   - Identify primarySourceFamilies that document this social type in this period
   - State reconstructionLimits honestly as quantitativeNeeds/visual constraints

3. HISTORIOGRAPHICAL TRIALS
   The CP3 freeze contains ${approvedCp3.historiographicalTrials.length} frozen trial(s).
   Include all of them in historiographicalTrials, enhancing each with a specific
   research execution strategy.

4. VISUAL RESEARCH PROGRAMME
   The CP3 freeze contains ${approvedCp3.visualRequirements.length} frozen visual requirement(s).
   Address each in visualResearchProgram as a specific actionable research task.

════════════════════════════════════════════════════════════════
QUALITY STANDARDS:
════════════════════════════════════════════════════════════════

DOSSIERS (the main dossiers array):
- Each dossier must be assignable to a specific chapter or cluster of chapters in CP3
- questionsToAnswer must be historically specific — no question answerable for any Iron Age polity
- evidenceNeeded must name document types, archive families, or artefact classes
- primarySourceFamilies must be the families that actually survive for this region and period
- Assign priority I–IV honestly: I = essential for core argument, IV = enriching but optional

PRIMARY SOURCE ACQUISITION:
- Name specific corpora, archives, digital repositories, and manuscript traditions
- Note acquisition challenges (unpublished material, restricted access, language barriers)
- archaeologicalDatasets should name actual survey or excavation projects if known

QUANTITATIVE LEDGER:
- Every quantitative claim in the CP3 architecture needs a verification entry
- State the anticipatedEvidenceType honestly (contemporary_documentary, archaeological_estimate, etc.)
- The verificationMethod must be executable, not circular

EVIDENCE RISK REGISTER:
- Identify risks from source survival, bias, publication status, and access
- Each risk needs a concrete mitigation, not a generic disclaimer
- Severity must reflect actual research impact: high = could materially change core argument

CLAIM VERIFICATION TARGETS:
- List specific factual claims that the narrative depends on and that require verification
- These are not hypotheses — they are claims that will be in the text unless disproved

CHRONOLOGY PROGRAMME:
- Specific date or date-range claims requiring verification or absolute/relative synchronization
- State what primary evidence would confirm or undermine each date

RESEARCH PRIORITIES:
- Rank all priorities I → lowest. Priority I items are prerequisites for everything else.
- Be honest: if the entire architecture depends on a single unpublished corpus, that is Priority I.

════════════════════════════════════════════════════════════════
ANTI-PATTERNS (automatic revision triggers):
════════════════════════════════════════════════════════════════

- Generic entries: "consult relevant secondary literature" (name it)
- Circular verification: "verify the date by checking the date"
- Absent packets: a missing deepDivePacket or averageJoePacket for any frozen CP3 item
- Priority inflation: assigning Priority I to everything
- Evidence optimism: claiming contemporary documentary evidence for periods where only later tradition survives
- Architecture-changing denial: claiming no research could change the architecture when deep dives explicitly flag that risk

REVISION NUMBER: ${revisionNumber}

--- CP0 RAW TEXT ---
${rawCp0Text}

--- CP0 ASSESSMENT ---
${JSON.stringify(cp0Assessment, null, 2)}

--- APPROVED CP1 DISCOVERY ---
${JSON.stringify(approvedCp1, null, 2)}

--- APPROVED CP2 STRESS TEST ---
${JSON.stringify(approvedCp2, null, 2)}

--- APPROVED CP3 STRUCTURAL FREEZE ---
${JSON.stringify(approvedCp3, null, 2)}
${adjacentVolumeContext ? `\n--- ADJACENT VOLUME CONTEXT ---\n${adjacentVolumeContext}` : ""}
`.trim();
}
