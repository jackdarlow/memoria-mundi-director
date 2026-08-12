import type { CP0Assessment } from "../schemas/cp0.js";
import type { CP1Discovery } from "../schemas/cp1.js";

/**
 * Abstract interface for running CP0 and CP1 agents.
 * The real implementation calls the OpenAI Agents SDK.
 * The mock implementation returns pre-built fixtures for tests.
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
}
