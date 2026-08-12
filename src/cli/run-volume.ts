#!/usr/bin/env node
import { parseArgs } from "node:util";
import path from "node:path";
import { assertOpenAIKey } from "../config/environment.js";
import { readCp0Input } from "../services/cp0-input.js";
import { runCp0Cp1 } from "../director/run-cp0-cp1.js";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      volume: { type: "string" },
      file: { type: "string" },
      force: { type: "boolean", default: false },
    },
  });

  const volumeId = values.volume;
  const file = values.file;

  if (!volumeId || !file) {
    console.error("Usage: npm run volume -- --volume <volumeId> --file <path>");
    process.exit(1);
  }

  assertOpenAIKey();

  const rawCp0Text = await readCp0Input(file);
  const sourceFile = path.basename(file);

  const result = await runCp0Cp1({
    volumeId,
    sourceFile,
    rawCp0Text,
    force: values.force ?? false,
  });

  console.log(`CP0: complete`);

  if (result.cp1) {
    console.log(`CP1: complete`);
  } else {
    console.log(`CP1: failed`);
  }

  if (result.cp1Audit) {
    const label = result.cp1Audit.passed ? "PASS" : "FAIL";
    console.log(`CP1 audit: ${label}`);
    if (!result.cp1Audit.passed && result.cp1Audit.revisionInstructions.length > 0) {
      result.cp1Audit.revisionInstructions.forEach((i) => console.log(`  • ${i}`));
    }
  }

  if (result.escalationReason) {
    console.log(`Escalation: ${result.escalationReason}`);
  }

  console.log(`State: ${result.statePath}`);

  if (!result.success) {
    process.exit(1);
  }
}

main().catch((err: unknown) => {
  console.error("Error:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
