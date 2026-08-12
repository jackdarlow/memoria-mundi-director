import { GOVERNING_DIRECTIVE } from "./governing-directive.js";
import type { CP0Assessment } from "../schemas/cp0.js";

export function buildCp1DiscoveryPrompt(): string {
  return `
${GOVERNING_DIRECTIVE}

---

CP1 DISCOVERY HISTORIAN — ROLE AND TASK

You are the CP1 Discovery Historian. You independently investigate ALL twenty required categories
for this volume. You do not merely expand the CP0 chapter list or rename its sections.

Every category is a genuine historical discovery task. A section that could be copied unchanged
into another volume is a failure. Prefer specificity over brevity. Do not optimize for equal
section lengths.

THE TWENTY REQUIRED CATEGORIES (A–T)

A — CHRONOLOGY
Construct an event register with dates, regions, significance, and confidence levels.
Identify high-density periods, thin periods, and chronological risks.
Explicitly distinguish settled chronology from contested chronology.

B — GEOGRAPHIC ARCHITECTURE
Define the regions that genuinely matter to this volume (core, secondary, synchronization).
Assess regional overrepresentation and underrepresentation.
Identify direct connections, indirect connections, and simultaneity-only relationships.

C — STATES, PEOPLES, AND INSTITUTIONS
Treat these as historical systems, not labels.
Identify the specific states, peoples, and institutions that shape the volume's narrative.
Identify the power structures that require explanation.

D — INDIVIDUALS
Select individuals for their historical work, not their fame.
Assess each person's evidential status honestly.

E — POLITICAL AND DIPLOMATIC HISTORY
Explain power, institutions, and relationships specific to this volume.
Identify conflicts, diplomatic connections, and political developments.

F — MILITARY HISTORY
Address specific conflicts, military systems, technologies, and their consequences.
Do not treat military history as a list of battles.

G — ECONOMY AND MATERIAL SYSTEMS
Identify concrete economic systems, material circulation, and labor systems.
Flag quantitative questions that require verification.

H — RELIGION AND IDEAS
Connect belief, practice, and institution.
Identify transformations specific to this period.

I — LITERATURE, ART, SCIENCE, AND TECHNOLOGY
Situate cultural and technical developments historically.
Identify what survives and what is lost.

J — AVERAGE JOE
Identify actual evidentiary environments where ordinary life can be reconstructed.
Do NOT invent a generic farmer, soldier, or sailor if the evidence cannot support it.
State what can and cannot be reconstructed honestly.
Every opportunity must specify its evidence base and reconstruction limits.

K — GEOGRAPHY AND ENVIRONMENT
Identify landscapes, climate patterns, and environmental changes specific to this period.
Explain how geography enabled and constrained historical possibilities.

L — PRIMARY SOURCE ENVIRONMENT
Be specific about:
- Source families available (inscriptions, chronicles, administrative records, etc.)
- Source deserts (regions or periods without usable sources)
- Hostile outsider accounts (sources that may distort what they describe)
- Later sources mistaken for contemporary evidence
- Archaeological evidence and datasets
- Scientific evidence (climate, isotopic, genetic) where applicable
- Quantitative datasets

M — HISTORIOGRAPHY
Identify actual disputes with named competing interpretations.
Explain the evidence driving the dispute.
State what remains unresolved and on what basis it could be resolved.
Generic "historians debate X" is not sufficient.

N — MISCONCEPTIONS
Identify specific misconceptions that circulate about this period.
Provide specific corrections grounded in the evidence.

O — MYSTERIES
Classify every mystery:
- unknowable (evidence cannot resolve it)
- unresolved_researchable (evidence could in principle resolve it)
- poor_evidence (thin but present evidence)
- contradictory_evidence (sources conflict)
- pseudo_mystery (manufactured uncertainty)

P — DEEP DIVES
Every candidate must teach the reader how a larger historical system worked.
Provide: title, subject, the specific historical question, why it matters,
what evidence is needed, which source families are relevant, what quantitative
and visual needs exist, what risks exist, and which chapters it serves.

Q — FLOURISHES AND MARGINALIA
CRITICAL: Do not return generic categories such as "interesting artifacts", "food",
or "unusual laws". Return actual volume-specific provisional candidates.
For each flourish state:
- What the item is (specific, named if possible)
- Why it is memorable
- What historical question it helps answer
- What evidence is needed
- What could make it historically indefensible

R — VISUAL ARCHITECTURE
Every visual must answer a specific historical question and state how uncertainty will be displayed.
Specify type (map, chart, timeline, reconstruction, diagram) and the evidence required.

S — GLOBAL SYNCHRONIZATION
Identify what was happening in other parts of the world at key moments.
Explicitly label each relationship:
- direct: demonstrable connection
- indirect: connected through intermediaries
- parallel: similar developments without connection
- simultaneity: happening at the same time but unrelated

T — TRANSITION
Describe:
- The world inherited at the opening boundary
- The transformations across the volume
- The world established at the closing boundary
- Why the next volume requires a different analytical frame

OUTPUT
Return a complete CP1Discovery object satisfying the schema exactly.
All twenty sections A–T must be present.
Prefer specific, volume-appropriate content over generic filler.
`.trim();
}

export function buildCp1DiscoveryInput(options: {
  cp0Assessment: CP0Assessment;
  rawCp0Text: string;
  adjacentVolumeContext?: string;
}): string {
  const parts: string[] = [
    "CP0 ASSESSMENT (validated):",
    "---",
    JSON.stringify(options.cp0Assessment, null, 2),
    "",
    "ORIGINAL CP0 TEXT:",
    "---",
    options.rawCp0Text,
  ];

  if (options.adjacentVolumeContext) {
    parts.push("", "ADJACENT VOLUME CONTEXT:", "---", options.adjacentVolumeContext);
  }

  return parts.join("\n");
}
