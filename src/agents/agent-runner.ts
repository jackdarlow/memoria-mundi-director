import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CheckpointAudit, AuditCriterion } from "../schemas/audit.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";

/**
 * Abstract interface for all AI agent interactions.
 * Real implementation calls the OpenAI Agents SDK.
 * Mock implementation injects fixtures so tests never make API calls.
 */
export interface AgentRunner {
  runCp0Reader(options: {
    rawCp0Text: string;
    sourceFile: string;
    expectedVolumeNumber?: number;
  }): Promise<CP0Assessment>;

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
}
