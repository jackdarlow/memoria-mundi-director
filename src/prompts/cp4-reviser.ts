import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { AuditCriterion } from "../schemas/audit.js";

export type Cp4ReviserPromptOptions = {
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
};

export function buildCp4ReviserPrompt(options: Cp4ReviserPromptOptions): string {
  const {
    rawCp0Text,
    cp0Assessment,
    approvedCp1,
    approvedCp2,
    approvedCp3,
    currentCp4,
    failedCriteria,
    revisionInstructions,
    adjacentVolumeContext,
    revisionNumber,
  } = options;

  const failedBlock = failedCriteria
    .map(
      (c) =>
        `  [${c.critical ? "CRITICAL" : "non-critical"}] ${c.id} (score ${c.score}/5)\n` +
        `  Problems: ${c.problems.join("; ")}\n` +
        `  Required: ${c.requiredRevision}`
    )
    .join("\n\n");

  const instructionBlock = revisionInstructions.map((i) => `  - ${i}`).join("\n");

  return `
${GOVERNING_DIRECTIVE}

You are the CP4 Reviser for the Memoria Mundi Director system.
Revise the CP4 Research Mobilization plan to address the specific failures identified by the auditor.

REVISION NUMBER: ${revisionNumber}

════════════════════════════════════════════════════════════════
FAILED CRITERIA:
════════════════════════════════════════════════════════════════

${failedBlock}

════════════════════════════════════════════════════════════════
REVISION INSTRUCTIONS:
════════════════════════════════════════════════════════════════

${instructionBlock}

════════════════════════════════════════════════════════════════
REVISION RULES:
════════════════════════════════════════════════════════════════

1. ADDRESS ONLY the failing criteria. Sections that passed must be preserved exactly.
2. COVERAGE COMPLETENESS: The CP3 freeze contains:
   - ${approvedCp3.deepDives.length} deep dive(s): ensure ${approvedCp3.deepDives.length} deepDivePacket(s) exist
   - ${approvedCp3.averageJoeOpportunities.length} Average Joe opportunit(y/ies): ensure ${approvedCp3.averageJoeOpportunities.length} averageJoePacket(s) exist
   - ${approvedCp3.historiographicalTrials.length} historiographical trial(s): ensure all are in historiographicalTrials
   - ${approvedCp3.visualRequirements.length} visual requirement(s): ensure all are addressed in visualResearchProgram
3. SPECIFICITY: Replace generic language with volume-specific names, corpora, archives, and periods.
4. Do not add speculative information. If evidence is uncertain, name the uncertainty explicitly.
5. Architecture-changing potential must be assessed honestly per dossier — do not globally deny it.

--- CP0 RAW TEXT ---
${rawCp0Text}

--- CP0 ASSESSMENT ---
${JSON.stringify(cp0Assessment, null, 2)}

--- APPROVED CP3 STRUCTURAL FREEZE ---
${JSON.stringify(approvedCp3, null, 2)}

--- CURRENT CP4 (to be revised) ---
${JSON.stringify(currentCp4, null, 2)}
${adjacentVolumeContext ? `\n--- ADJACENT VOLUME CONTEXT ---\n${adjacentVolumeContext}` : ""}
`.trim();
}
