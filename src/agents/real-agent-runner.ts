import type { AgentRunner } from "./agent-runner.js";
import { runCp0Reader } from "./cp0-reader.js";
import { runCp1Discovery } from "./cp1-discovery.js";
import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";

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
}
