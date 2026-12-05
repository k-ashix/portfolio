"use client";

import {
  Fragment,
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ElementType,
} from "react";

import { LIQUID, type LiquidRange } from "./lib/liquid-math";
import { parseText } from "./lib/parse-text";
import {
  getSize,
  getTone,
  getVariant,
  inferReveal,
  type LiquidSize,
  type LiquidTone,
  type LiquidVariant,
} from "./lib/variants";
import {
  useLiquidText,
  type LiquidEngine,
  type LiquidReveal,
} from "./useLiquidText";

import "./liquid-text.css";

/**
 * Everything a `<p>` accepts — `aria-*`, `data-*`, event handlers, `id` — minus
 * the three this component owns: `children` (use `text`), `color` (ours is the
 * accent, not the legacy HTML attribute) and `as` (ours is the element swap).
 */
type NativeProps = Omit<
  ComponentPropsWithoutRef<"p">,
  "children" | "color" | "as"
>;

export interface LiquidTextProps extends NativeProps {
  /**
   * The text to animate. Plain text only: `\n` is a hard line break, every
   * other character renders literally.
   */
  text: string;
  /**
   * Named preset: element, reveal and type scale in one word.
   * `display` | `headline` | `lead` | `body` | `caption`.
   *
   * Anything passed explicitly (`as`, `reveal`, `className`, `size`, …) wins
   * over the preset, so a variant is a good default and never a lock-in.
   * Leave it out and the element is a `p` with the reveal guessed from the
   * text.
   */
  variant?: LiquidVariant;
  /**
   * One step on the variant's scale: `sm` (0.75×), `default` (1×), `lg`
   * (1.25×) or `xl` (1.5×). Affects size only — never the element, reveal or
   * timing.
   */
  size?: LiquidSize;
  /**
   * Accent the text bleeds from. `color` beats this when both are given.
   * Defaults to `accent`, the reference red.
   */
  tone?: LiquidTone;
  /** Rendered element. Overrides the variant's default tag. */
  as?: ElementType;
  /**
   * How the text reveals. Overrides the variant's default.
   * `line` — the whole line/block animates together.
   * `word` — each word gets its own scroll window.
   */
  reveal?: LiquidReveal;
  /** Blur implementation. Defaults to `auto`. */
  engine?: LiquidEngine;
  /**
   * Raw accent colour, for a one-off that should not become a theme token.
   * Accepts anything CSS does (`#7c5cff`, `oklch( … )`, `var(--brand)`).
   * Overrides `tone`.
   */
  color?: string;
  /** Multiplies the blur ceiling. 1 matches the reference. */
  intensity?: number;
  /** Word reveal only: fraction of the scroll window each word occupies. */
  stagger?: number;
  /**
   * Word and line reveals: how much of the blur range the accent holds before
   * it dissolves, as a fraction (0.02–1). `0.2` is the reference. Lower values
   * release the colour early and read as "colour first, then focus"; higher
   * values hold the tint while the glyphs sharpen.
   */
  tintSpan?: number;
  /**
   * Scroll window as viewport fractions. For `line`, `start`/`end` are the
   * leading edge; for `word`, `end` is the trailing edge.
   */
  scrollRange?: LiquidRange;
  /**
   * When true, progress advances monotonically and locks permanently sharp
   * once revealed (`progress >= 1`), preventing re-blur/re-dimming on scroll.
   */
  once?: boolean;
}

export function LiquidText({
  text,
  variant,
  size,
  tone,
  as,
  reveal,
  engine = "auto",
  color,
  intensity = 1,
  stagger = LIQUID.stagger,
  tintSpan,
  scrollRange,
  once = false,
  className,
  style,
  ...rest
}: LiquidTextProps) {
  const rootRef = useRef<HTMLElement | null>(null);

  // Explicit prop, then the preset, then the inferred default. Keeping this in
  // one place is what makes "just pass a variant" and "control everything" the
  // same component instead of two. Each lookup is the only way into its name
  // list, so an unrecognised name is reported once instead of failing
  // silently. Unknown sizes and tones simply resolve to the default step.
  const preset = getVariant(variant);
  const resolvedSize = getSize(size);
  const resolvedTone = getTone(tone);

  const Tag = as ?? preset?.as ?? "p";
  const resolvedReveal = reveal ?? preset?.reveal ?? inferReveal(text);

  useLiquidText(rootRef, {
    reveal: resolvedReveal,
    engine,
    intensity,
    stagger,
    tintSpan,
    scrollRange,
    once,
    resetKey: text,
  });

  const lines = parseText(text);

  return (
    <Tag
      // Native props first, so nothing here can be clobbered by a spread, and
      // the engine's own attributes always describe what is actually running.
      {...rest}
      ref={rootRef}
      data-slot="liquid-text"
      data-variant={preset ? variant : undefined}
      data-size={resolvedSize ?? "default"}
      data-tone={resolvedTone ?? "accent"}
      // Dashed, like the axes above: React drops camelCase `data-*` names from
      // its server output and warns about them in dev, and HTML lowercases
      // names in the DOM, so a dashed name is the only spelling that survives
      // SSR and reads the same everywhere.
      data-liquid-reveal={resolvedReveal}
      className={["liquid-text", preset?.className, className]
        .filter(Boolean)
        .join(" ")}
      style={
        {
          ...(color ? { "--liquid-from": color } : null),
          ...style,
        } as CSSProperties
      }
    >
      {resolvedReveal === "word" ? (
        <Cascade lines={lines} />
      ) : (
        <Block lines={lines} />
      )}
    </Tag>
  );
}

/** One unit: plain text nodes + lightweight editorial italic runs. */
function Block({ lines }: { lines: ReturnType<typeof parseText> }) {
  return (
    <>
      {lines.map((line, lineIndex) => {
        // Group adjacent words sharing the same `italic` flag so multi-word
        // `*...*` phrases render inside one clean `<em>`.
        const runs: { italic: boolean; text: string }[] = [];
        for (const word of line.words) {
          const prev = runs[runs.length - 1];
          if (prev && prev.italic === word.italic) {
            prev.text = `${prev.text} ${word.text}`;
          } else {
            runs.push({ italic: word.italic, text: word.text });
          }
        }

        return (
          <Fragment key={lineIndex}>
            {runs.map((run, runIndex) => {
              const nextRun = runs[runIndex + 1];
              const needsSpace =
                nextRun !== undefined && !/^[.,:;!?)\]]/.test(nextRun.text);
              return (
                <Fragment key={runIndex}>
                  {run.italic ? (
                    <em className="liquid-text-italic">{run.text}</em>
                  ) : (
                    run.text
                  )}
                  {needsSpace ? " " : null}
                </Fragment>
              );
            })}
            {lineIndex < lines.length - 1 ? <br /> : null}
          </Fragment>
        );
      })}
    </>
  );
}

/*
 * Words stay as text nodes separated by real spaces, so assistive tech reads
 * the sentence naturally instead of announcing one word per element. The
 * attribute the engine queries is written here, in `useLiquidText`; both are
 * plain literals so a reader can see the pair without indirection.
 */
function Cascade({ lines }: { lines: ReturnType<typeof parseText> }) {
  return (
    <>
      {lines.map((line, lineIndex) => (
        <Fragment key={lineIndex}>
          {line.words.map((word, wordIndex) => (
            <Fragment key={wordIndex}>
              <span data-liquid-part="">
                {word.italic ? (
                  <em className="liquid-text-italic">{word.text}</em>
                ) : (
                  word.text
                )}
              </span>
              {wordIndex < line.words.length - 1 ? " " : null}
            </Fragment>
          ))}
          {lineIndex < lines.length - 1 ? <br /> : null}
        </Fragment>
      ))}
    </>
  );
}
