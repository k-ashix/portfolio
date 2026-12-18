/**
 * Text -> renderable structure.
 *
 * Newlines are hard breaks, runs of whitespace are one space, `*...*` marks
 * editorial-italic emphasis (`italic: true`), `**...**` marks bold emphasis
 * (`bold: true`, preserving nested `*...*`), and `***...***` marks combined
 * bold-italic emphasis without arbitrary HTML injection.
 *
 * Preserves exact inter-token whitespace via `spaceAfter` so joined forms like
 * `Auto-***offload***` and `***word***,` never gain spurious spaces.
 */

export interface ParsedWord {
  text: string;
  italic: boolean;
  bold: boolean;
  spaceAfter: boolean;
}

export interface ParsedLine {
  words: ParsedWord[];
}

interface StyledSegment {
  content: string;
  italic: boolean;
  bold: boolean;
}

const WHITESPACE_SPLIT = /([ \t\u00a0]+)/;
const WHITESPACE_ONLY = /^[ \t\u00a0]+$/;

function collectItalicSegments(
  segment: string,
  bold: boolean,
  out: StyledSegment[]
) {
  const tokens = segment.split(/(\*[^*\n]+\*)/g);
  for (const token of tokens) {
    if (!token) continue;
    const isItalic =
      token.length >= 3 && token.startsWith("*") && token.endsWith("*");
    const content = isItalic ? token.slice(1, -1) : token;
    if (content) {
      out.push({ content, italic: isItalic, bold });
    }
  }
}

/** Normalise line endings, parse `***...***`, `**...**`, and `*...*`, and split into words. */
export function parseText(text: string): ParsedLine[] {
  const normalised = String(text ?? "").replace(/\r\n?/g, "\n");

  return normalised.split("\n").map((line) => {
    const tokens = line.split(/(\*\*\*[^\n]+?\*\*\*|\*\*[^\n]+?\*\*)/g);
    const segments: StyledSegment[] = [];

    for (const token of tokens) {
      if (!token) continue;
      if (
        token.length >= 7 &&
        token.startsWith("***") &&
        token.endsWith("***")
      ) {
        segments.push({
          content: token.slice(3, -3),
          italic: true,
          bold: true,
        });
      } else if (
        token.length >= 5 &&
        token.startsWith("**") &&
        token.endsWith("**")
      ) {
        collectItalicSegments(token.slice(2, -2), true, segments);
      } else {
        collectItalicSegments(token, false, segments);
      }
    }

    const words: ParsedWord[] = [];
    let pendingSpace = false;

    for (const seg of segments) {
      const parts = seg.content.split(WHITESPACE_SPLIT);
      for (const part of parts) {
        if (!part) continue;
        if (WHITESPACE_ONLY.test(part)) {
          if (words.length > 0) pendingSpace = true;
          continue;
        }
        if (words.length > 0 && pendingSpace) {
          words[words.length - 1].spaceAfter = true;
        }
        words.push({
          text: part,
          italic: seg.italic,
          bold: seg.bold,
          spaceAfter: false,
        });
        pendingSpace = false;
      }
    }

    return { words };
  });
}
