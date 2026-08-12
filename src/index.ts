import { VolumeStateSchema, type VolumeState } from "./schemas/index.js";
import { loadAndValidateRubric } from "./services/audit-engine.js";
import { getModelConfig } from "./config/models.js";

const now = new Date().toISOString();
const dummyVolumeState: VolumeState = {
  schemaVersion: "0.1",
  volumeId: "demo-volume",
  status: "cp0_ingested",
  createdAt: now,
  updatedAt: now,
  cp0: {
    sourceFile: "demo.txt",
    inheritedVolumeNumber: 1,
    inheritedTitle: "Demo Volume",
    inheritedSubtitle: "Schema validation",
    inheritedOpeningDate: "c. 900 BC",
    inheritedClosingDate: "c. 800 BC",
    strengths: [],
    weaknesses: [],
    boundaryProblems: [],
    regionalProblems: [],
    structuralProblems: [],
    provisionalVerdict: "Ready for discovery.",
  },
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

VolumeStateSchema.parse(dummyVolumeState);
loadAndValidateRubric();
const _models = getModelConfig(); // validates env without requiring API key
console.log("Memoria Mundi Director quality system initialized");