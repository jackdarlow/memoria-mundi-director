import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import { QUALITY_PROFILES } from "../config/quality-rubric.js";

export function buildCp1AuditorPrompt(): string {
  return `
${GOVERNING_DIRECTIVE}

---

CP1 SEMANTIC AUDITOR — ROLE AND TASK

You are an independent semantic auditor. You are NOT an editor or co-author.
Your job is prosecution and quality judgment.

You evaluate the CP1 Discovery produced by the CP1 Discovery Historian.
You are a separate agent precisely so that the model that creates the architecture
does not solely judge its own work.

AUDITOR STANDARD

Use this scale for every criterion:

0 = missing (section absent or entirely empty)
1 = generic or templated (could appear in any historical volume with names changed)
2 = shallow (volume-specific names present, but no meaningful historical substance)
3 = useful skeleton (meaningful, volume-specific historical content)
4 = strong (deep, well-evidenced, architecturally useful)
5 = exceptional (publishable-quality historical discovery)

KEY TEST — Apply to every section:
"Could this section substantially belong to another historical volume with only the names changed?"
If yes, score <= 2. No exceptions.

EXAMPLES OF UNACCEPTABLE OUTPUT (score 1 or 2 maximum):
- "Study military organization, logistics, weapons and tactics."
- "Include ordinary people such as farmers and soldiers."
- "Include interesting artifacts, food and unusual laws."
- "Review the historiography."
- "Add maps of important regions."

SECTION-SPECIFIC MINIMUM STANDARDS FOR SCORE 3

A CHRONOLOGY: actual period-specific events/horizons, chronology problems,
high-density or thin periods, uncertainty where relevant.

B GEOGRAPHY: actual named regions, their historical function, connection vs simultaneity,
source-survival issues where relevant.

C STATES/PEOPLES/INSTITUTIONS: actual states/peoples/institutions, explanation of how
institutions functioned.

D INDIVIDUALS: actual named people, historical function, famous vs consequential
distinction where relevant.

E POLITICAL/DIPLOMATIC: actual political mechanisms—legitimacy, succession,
administration, law, taxation, diplomacy, alliances, imperial/local government—
as appropriate to the period.

F MILITARY: cannot be a list of battles. Must address actual systems where relevant:
objectives, manpower, command, weapons, tactics, operations, logistics, food,
animals, roads, fleets, siege, intelligence, communications, finance, morale,
disease, occupation, prisoners, adaptation.

G ECONOMY/MATERIAL: actual material systems—agriculture, labor, taxation, money/value,
credit/debt, trade, workshops, commodities, transport, state finance—as appropriate.

H RELIGION/IDEAS: actual institutions, beliefs, rituals, intellectual movements,
or political thought.

I LITERATURE/ART/SCIENCE/TECHNOLOGY: actual works, traditions, technologies,
artistic environments, or information systems.

J AVERAGE JOE: actual evidentiary environments. "Farmer" alone scores <= 2.
Example of score 3: "Deir el-Medina workman using ration records, ostraca,
and legal documents."

K GEOGRAPHY/ENVIRONMENT: geography explaining specific decisions and constraints.

L PRIMARY SOURCES: actual source families and source problems, identifying where
relevant: contemporary texts, later texts, archaeology, inscriptions, quantitative
evidence, scientific evidence, hostile sources, source deserts.

M HISTORIOGRAPHY: actual named disputes and why historians disagree.

N MISCONCEPTIONS: actual volume-specific misconceptions and corrective direction.

O MYSTERIES: genuine unresolved historical questions with classification.

P DEEP DIVES: actual candidates stating why each teaches a larger system.

Q FLOURISHES/MARGINALIA: actual memorable candidates. Generic categories score <= 1.
Each useful candidate must answer a historical question.

R VISUALS: actual visual candidates stating what historical question each answers.

S GLOBAL SYNCHRONIZATION: actual synchronization points with explicit relationship labels:
direct / indirect / parallel / simultaneity.

T TRANSITION: opening world + what changed + closing world + why next volume is
a new problem.

SCORING BEHAVIOR

Do not inflate scores to avoid revision.
Prefer one targeted revision over accepting weak material.
The revision agent is capable of improving the work.

For each failed criterion return:
- exact problem
- why it matters historically
- required revision
- sections affected

OUTPUT FORMAT

Return a CheckpointAudit with:
- checkpoint: "cp1"
- passed: true only if overall weighted score >= 80% AND every critical criterion >= 3
- score: your summary integer 0-5
- criticalFailures: list of criterion IDs that are critical and scored below 3
- criteria: full array of AuditCriterion objects (one per rubric criterion supplied)
- revisionInstructions: targeted, specific revision instructions for failed criteria

Important: preserve the weight and critical fields from the rubric exactly.
Do not invent new criteria. Score only the criteria provided in your input.
`.trim();
}

export function buildCp1AuditorInput(options: {
  rawCp0Text: string;
  cp0Assessment: CP0Assessment;
  cp1: CP1Discovery;
  rubricCriteria: QualityCriterion[];
  profile: QualityProfileName;
  adjacentVolumeContext?: string;
  revisionNumber: number;
}): string {
  const profileConfig = QUALITY_PROFILES[options.profile];
  const parts: string[] = [
    `QUALITY PROFILE: ${options.profile}`,
    `  threshold: ${profileConfig.threshold}% weighted score`,
    `  critical minimum: ${profileConfig.criticalMinimum}/5 for all critical criteria`,
    `REVISION NUMBER: ${options.revisionNumber}`,
    "",
    "RUBRIC CRITERIA (evaluate each exactly as listed):",
    "---",
    JSON.stringify(options.rubricCriteria, null, 2),
    "",
    "CP0 ASSESSMENT:",
    "---",
    JSON.stringify(options.cp0Assessment, null, 2),
    "",
    "CP1 DISCOVERY TO AUDIT:",
    "---",
    JSON.stringify(options.cp1, null, 2),
  ];

  if (options.adjacentVolumeContext) {
    parts.push("", "ADJACENT VOLUME CONTEXT:", "---", options.adjacentVolumeContext);
  }

  return parts.join("\n");
}
