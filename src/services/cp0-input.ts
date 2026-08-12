import fs from "node:fs";
import path from "node:path";

export type SupportedExtension = ".txt" | ".md";
const SUPPORTED: SupportedExtension[] = [".txt", ".md"];

/**
 * Read a CP0 input file and return normalized UTF-8 text.
 *
 * Supported: .txt, .md
 * Designed for easy .docx extension later: add a case to the switch
 * without changing the caller API.
 */
export async function readCp0Input(filePath: string): Promise<string> {
  const ext = path.extname(filePath).toLowerCase();

  if (!SUPPORTED.includes(ext as SupportedExtension)) {
    throw new Error(
      `Unsupported CP0 input format: "${ext}". Supported formats: ${SUPPORTED.join(", ")}.`
    );
  }

  if (!fs.existsSync(filePath)) {
    throw new Error(`CP0 input file not found: ${filePath}`);
  }

  switch (ext as SupportedExtension) {
    case ".txt":
    case ".md":
      return fs.readFileSync(filePath, "utf8");
    default: {
      // Exhaustiveness guard — TypeScript ensures this is unreachable
      const _: never = ext as never;
      throw new Error(`Unhandled extension: ${_}`);
    }
  }
}
