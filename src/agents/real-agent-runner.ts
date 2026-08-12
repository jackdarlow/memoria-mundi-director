import type { AgentRunner } from "./agent-runner.js";
import { runCp0Reader } from "./cp0-reader.js";
import { runCp1Discovery } from "./cp1-discovery.js";
import { runCp1Auditor } from "./cp1-auditor.js";
import { runCp1Reviser } from "./cp1-reviser.js";
import { runCp2StressTester } from "./cp2-stress-tester.js";
import { runCp2Auditor } from "./cp2-auditor.js";
import { runCp2Reviser } from "./cp2-reviser.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";
import type { CP2StressTest } from "../schemas/cp2.js";
import type { CheckpointAudit, AuditCriterion } from "../schemas/audit.js";
import type { QualityCriterion, QualityProfileName } from "../config/quality-rubric.js";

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
}
