/**
 * Chapter Numbering Service
 *
 * CANONICAL REPRESENTATION:
 *   `parts` is the single source of truth for chapter content.
 *   `chapters` (the top-level flat array on CP3StructuralFreeze) is DERIVED
 *   by flattening parts in order and assigning sequential numbers.
 *
 * DECISION: We chose `parts` as canonical because historical architecture is
 * naturally part-oriented — chapters belong to a part, and their order within
 * the volume is determined by the part order and chapter order within each part.
 * Maintaining a separate top-level `chapters` array as a derived view prevents
 * silent divergence between the two representations.
 *
 * Always call normalizeChapterNumbering() after any structural change to parts
 * before persisting or auditing a CP3StructuralFreeze.
 */

import type { Chapter, Part } from "../schemas/cp3.js";

// ─── Error types ──────────────────────────────────────────────────────────────

export type ChapterNumberingError = {
  code: string;
  message: string;
};

// ─── Normalization ────────────────────────────────────────────────────────────

/**
 * Normalize chapter and part numbering given an ordered array of parts.
 *
 * - Parts are numbered 1, 2, 3, ... in array order.
 * - Chapters are numbered 1, 2, 3, ... across all parts in order.
 * - Each chapter's `part` field is set to its containing part's number.
 * - Returns both the normalized parts (mutated copies) and the derived flat chapters array.
 *
 * This is deterministic: same input always produces same numbering.
 */
export function normalizeChapterNumbering(parts: Part[]): {
  parts: Part[];
  chapters: Chapter[];
} {
  let chapterCounter = 1;
  const normalizedParts: Part[] = [];
  const allChapters: Chapter[] = [];

  for (let pi = 0; pi < parts.length; pi++) {
    const part = parts[pi];
    const partNumber = pi + 1;
    const normalizedChapters: Chapter[] = [];

    for (const chapter of part.chapters) {
      const normalizedChapter: Chapter = {
        ...chapter,
        number: chapterCounter,
        part: partNumber,
      };
      normalizedChapters.push(normalizedChapter);
      allChapters.push(normalizedChapter);
      chapterCounter++;
    }

    normalizedParts.push({
      ...part,
      number: partNumber,
      chapters: normalizedChapters,
    });
  }

  return { parts: normalizedParts, chapters: allChapters };
}

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Validate that a flat chapters array has sequential numbers starting at 1
 * with no duplicates and no gaps.
 *
 * This is a post-normalization check. If normalizeChapterNumbering() was used,
 * this should always succeed. Use it as a defensive assertion.
 */
export function validateChapterNumbering(chapters: Chapter[]): ChapterNumberingError[] {
  const errors: ChapterNumberingError[] = [];

  if (chapters.length === 0) return errors;

  const numbers = chapters.map((c) => c.number);
  const seen = new Set<number>();

  for (const n of numbers) {
    if (seen.has(n)) {
      errors.push({
        code: "duplicate_chapter_number",
        message: `Chapter number ${n} appears more than once.`,
      });
    }
    seen.add(n);
  }

  if (errors.length > 0) return errors; // gaps are meaningless if there are duplicates

  const sorted = [...numbers].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    const expected = i + 1;
    if (sorted[i] !== expected) {
      errors.push({
        code: "chapter_numbering_gap",
        message: `Expected chapter number ${expected} but found ${sorted[i]}. Chapters are not sequentially numbered from 1.`,
      });
      break; // report the first gap only
    }
  }

  return errors;
}

/**
 * Validate that the derived `chapters` array is consistent with the parts.
 * Returns errors if chapters do not match what normalizeChapterNumbering() would produce.
 */
export function validatePartsChaptersConsistency(
  parts: Part[],
  chapters: Chapter[]
): ChapterNumberingError[] {
  const errors: ChapterNumberingError[] = [];
  const { chapters: expected } = normalizeChapterNumbering(parts);

  if (expected.length !== chapters.length) {
    errors.push({
      code: "parts_chapters_count_mismatch",
      message: `Parts contain ${expected.length} chapters but top-level chapters array has ${chapters.length}.`,
    });
    return errors;
  }

  for (let i = 0; i < expected.length; i++) {
    if (expected[i].number !== chapters[i].number) {
      errors.push({
        code: "parts_chapters_number_mismatch",
        message: `Chapter at index ${i}: expected number ${expected[i].number} but found ${chapters[i].number}.`,
      });
    }
    if (expected[i].part !== chapters[i].part) {
      errors.push({
        code: "parts_chapters_part_mismatch",
        message: `Chapter ${chapters[i].number}: expected part ${expected[i].part} but found ${chapters[i].part}.`,
      });
    }
  }

  return errors;
}
