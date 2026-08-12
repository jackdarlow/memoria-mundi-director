import "dotenv/config";

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Required environment variable ${name} is not set.`);
  return value;
}

export function optionalEnv(name: string, defaultValue: string): string {
  return process.env[name] || defaultValue;
}

export function hasOpenAIKey(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export function assertOpenAIKey(): void {
  if (!hasOpenAIKey()) {
    throw new Error(
      "OPENAI_API_KEY is not set. Set it in your environment or .env file before running the pipeline."
    );
  }
}
