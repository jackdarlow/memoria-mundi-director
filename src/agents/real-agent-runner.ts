import type { AgentRunner } from "./agent-runner.js";
import { runCp0Reader } from "./cp0-reader.js";
import { runCp1Discovery } from "./cp1-discovery.js";
import { runCp1Auditor } from "./cp1-auditor.js";
import { runCp1Reviser } from "./cp1-reviser.js";
import { runCp2StressTester } from "./cp2-stress-tester.js";
import { runCp2Auditor } from "./cp2-auditor.js";
import { runCp2Reviser } from "./cp2-reviser.js";
import { runCp3StructuralEditor } from "./cp3-structural-editor.js";
import { runCp3Auditor } from "./cp3-auditor.js";
import { runCp3Reviser } from "./cp3-reviser.js";
import { runCp4Mobilizer } from "./cp4-mobilizer.js";
import { runCp4Auditor } from "./cp4-auditor.js";
import { runCp4Reviser } from "./cp4-reviser.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CP3StructuralFreeze } from "../schemas/cp3.js";
import type { CP4ResearchMobilization } from "../schemas/cp4.js";
import type { CheckpointAudit, AuditCriterion, FinalAudit } from "../schemas/audit.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";
import type { StructuralEscalation } from "../schemas/volume-state.js";
import type { CrossCheckpointIntegrityResult } from "../services/cross-checkpoint-integrity.js";
import { runFinalAuditor } from "./final-auditor.js";

/**
 * Production AgentRunner: calls the real OpenAI Agents SDK.
 * Requires OPENAI_API_KEY to be set.
 */
export class RealAgentRunner implements AgentRunner {
  async runCp0Reader(options: {
    rawCp0Text: string;
    sourceFile: string;
    expectedVolumeNumber?: number;
  }): Promise<CP0Assessment> {
    return runCp0Reader(options);
  }

  async runCp1Discovery(options: {
    cp0Assessment: CP0Assessment;
    rawCp0Text: string;
    adjacentVolumeContext?: string;
  }): Promise<CP1Discovery> {
    return runCp1Discovery(options);
  }

  async runCp1Auditor(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    cp1: CP1Discovery;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit> {
    return runCp1Auditor(options);
  }

  async runCp1Reviser(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    currentCp1: CP1Discovery;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP1Discovery> {
    return runCp1Reviser(options);
  }

  async runCp2StressTester(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    adjacentVolumeContext?: string;
    masterVolumeRegisterContext?: string;
    revisionNumber: number;
  }): Promise<CP2StressTest> {
    return runCp2StressTester(options);
  }

  async runCp2Auditor(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    cp2: CP2StressTest;
    rubricCriteria: QualityCriterion[];
    profile: QualityProfileName;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CheckpointAudit> {
    return runCp2Auditor(options);
  }

  async runCp2Reviser(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    currentCp2: CP2StressTest;
    failedCriteria: AuditCriterion[];
    revisionInstructions: string[];
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP2StressTest> {
    return runCp2Reviser(options);
  }

  async runCp3StructuralEditor(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    cp2Audit: CheckpointAudit | null;
    adjacentVolumeContext?: string;
    structuralEscalation: StructuralEscalation | null;
    revisionNumber: number;
  }): Promise<CP3StructuralFreeze> {
    return runCp3StructuralEditor(options);
  }

  async runCp3Auditor(options: {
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
    return runCp3Auditor(options);
  }

  async runCp3Reviser(options: {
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
    return runCp3Reviser(options);
  }

  async runCp4Mobilizer(options: {
    rawCp0Text: string;
    cp0Assessment: CP0Assessment;
    approvedCp1: CP1Discovery;
    approvedCp2: CP2StressTest;
    approvedCp3: CP3StructuralFreeze;
    adjacentVolumeContext?: string;
    revisionNumber: number;
  }): Promise<CP4ResearchMobilization> {
    return runCp4Mobilizer(options);
  }

  async runCp4Auditor(options: {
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
    return runCp4Auditor(options);
  }

  async runCp4Reviser(options: {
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
    return runCp4Reviser(options);
  }

  async runFinalAuditor(options: {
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
    return runFinalAuditor(options);
  }
}
