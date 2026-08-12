import { optionalEnv } from "./environment.js";

/**
 * Centralized model configuration. Change model strategy here only.
 *
 * Environment variables:
 *   MM_DIRECTOR_MODEL   – model for orchestration / director agents
 *   MM_HISTORIAN_MODEL  – model for CP1 Discovery Historian (large context)
 *   MM_AUDITOR_MODEL    – model for CP1 Semantic Auditor (independent judgment)
 */
export type ModelConfig = {
  directorModel: string;
  historianModel: string;
  auditorModel: string;
};

export function getModelConfig(): ModelConfig {
  return {
    directorModel: optionalEnv("MM_DIRECTOR_MODEL", "gpt-4o"),
    historianModel: optionalEnv("MM_HISTORIAN_MODEL", "gpt-4o"),
    auditorModel: optionalEnv("MM_AUDITOR_MODEL", "gpt-4o"),
  };
}

export const models = getModelConfig();
