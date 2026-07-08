export interface LineDiff {
  before: { text: string; changed: boolean }[];
  after: { text: string; changed: boolean }[];
}

/**
 * Common-prefix/common-suffix line diff. Handles the single-hunk edits Fix
 * agent produces well (one contiguous block of changed lines); it is not a
 * general LCS diff, which isn't needed for this use case.
 */
export function diffLines(before: string, after: string): LineDiff {
  const beforeLines = before.split("\n");
  const afterLines = after.split("\n");

  let prefixLen = 0;
  while (
    prefixLen < beforeLines.length &&
    prefixLen < afterLines.length &&
    beforeLines[prefixLen] === afterLines[prefixLen]
  ) {
    prefixLen++;
  }

  let suffixLen = 0;
  while (
    suffixLen < beforeLines.length - prefixLen &&
    suffixLen < afterLines.length - prefixLen &&
    beforeLines[beforeLines.length - 1 - suffixLen] ===
      afterLines[afterLines.length - 1 - suffixLen]
  ) {
    suffixLen++;
  }

  const build = (lines: string[]) =>
    lines.map((text, index) => ({
      text,
      changed:
        index >= prefixLen && index < lines.length - suffixLen,
    }));

  return { before: build(beforeLines), after: build(afterLines) };
}
