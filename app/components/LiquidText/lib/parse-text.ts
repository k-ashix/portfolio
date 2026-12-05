/**
 * Text -> renderable structure.
 *
 * Newlines are hard breaks, runs of whitespace are one space, and `*...*`
 * marks editorial-italic emphasis (`italic: true`) without arbitrary HTML
 * injection or unbalanced markup across word splits.
 */

export interface ParsedWord {
  text: string;
  italic: boolean;
}

export interface ParsedLine {
  words: ParsedWord[];
}

const WHITESPACE = /[ \t\u00a0]+/;

/** Normalise line endings, parse `*...*` emphasis spans, and split into words. */
export function parseText(text: string): ParsedLine[] {
  const normalised = String(text ?? "").replace(/\r\n?/g, "\n");

  return normalised.split("\n").map((line) => {
    const tokens = line.split(/(\*[^*\n]+\*)/g);
    const words: ParsedWord[] = [];

    for (const token of tokens) {
      if (!token) continue;
      const isEmphasised =
        token.length >= 3 && token.startsWith("*") && token.endsWith("*");
      const content = isEmphasised ? token.slice(1, -1) : token;
      const splitWords = content.split(WHITESPACE).filter((w) => w.length > 0);
      for (const w of splitWords) {
        words.push({ text: w, italic: isEmphasised });
      }
    }

    return { words };
  });
}

/** Total splittable words — the cascade ladder is sized from this. */
export function countWords(lines: ParsedLine[]): number {
  return lines.reduce((total, line) => total + line.words.length, 0);
}

/** Flatten back to plain text (used for aria labels and tests). */
export function plainText(lines: ParsedLine[]): string {
  return lines
    .map((line) => line.words.map((w) => w.text).join(" "))
    .join("\n");
}
