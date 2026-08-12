import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { CheckpointAudit, AuditCriterion, FinalAudit } from "../schemas/audit.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";
import type { CrossCheckpointIntegrityResult } from "../services/cross-checkpoint-integrity.js";

/**
 * AgentRunner interface: abstracts over RealAgentRunner (production SDK calls)
 * and MockAgentRunner (deterministic fixtures for testing, no API calls).
 */
export interface AgentRunner {
  // ── CP0 ──────────────────────────────────────────────────────────────────────
  runCp0Reader(options: {
    rawCp0Text: string;
    sourceFile: string;
    expectedVolumeNumber?: number;
  }): Promise<CP0Assessment>;

  // ── CP1 ──────────────────────────────────────────────────────────────────────
  runCp1Discovery(options: {
    cp0Assessment: CP0Assessment;
    rawCp0Text: string;
    adjacentVolumeContext?: string;
  }): Promise<CP1Discovery>;

  runCp1Auditor(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    cp1: CP1Discovery;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit>;

  runCp1Reviser(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    currentCp1: CP1Discovery;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP1Discovery>;

  // ── CP2 ──────────────────────────────────────────────────────────────────────
  runCp2StressTester(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    adjacentVolumeContext?: string;
    masterVolumeRegisterContext?: string;
    revisionNumber: number;
  }): Promise<CP2StressTest>;

  runCp2Auditor(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    cp2: CP2StressTest;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit>;

  runCp2Reviser(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    currentCp2: CP2StressTest;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP2StressTest>;

  // ── CP3 ──────────────────────────────────────────────────────────────────────
  runCp3StructuralEditor(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    cp2Audit: CheckpointAudit | null;
    adjacentVolumeContext?: string;
    structuralEscalation: StructuralEscalation | null;
    revisionNumber: number;
  }): Promise<CP3StructuralFreeze>;

  runCp3Auditor(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    cp3: CP3StructuralFreeze;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit>;

  runCp3Reviser(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    currentCp3: CP3StructuralFreeze;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP3StructuralFreeze>;

  // ── CP4 ──────────────────────────────────────────────────────────────────────
  runCp4Mobilizer(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    approvedCp3: CP3StructuralFreeze;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP4ResearchMobilization>;

  runCp4Auditor(options: {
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
  }): Promise<CheckpointAudit>;

  runCp4Reviser(options: {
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
  }): Promise<CP4ResearchMobilization>;

  // ── Final Audit ───────────────────────────────────────────────────────────────
  runFinalAuditor(options: {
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
  }): Promise<FinalAudit>;
}
