import type { CSSProperties } from "react";
import type { NotFoundPlate } from "./notFoundTypes";

// --- PLATE HELPERS ---

function Words({
  words,
  accent,
}: {
  words: readonly string[];
  accent?: number;
}) {
  return (
    <>
      {words.map((word, i) => (
        <span key={i} className={i === accent ? "nf-accent" : undefined}>
          {word}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

const pick = (i: number, accent?: number) =>
  i === accent ? "nf-accent" : undefined;

// --- PLATE HELPERS (END) ---

// --- PLATE FORMS ---

export function NotFoundPlateBody({ plate }: { plate: NotFoundPlate }) {
  const { form, words, align = "left", accent } = plate;

  switch (form) {
    case "statement":
      return (
        <div className="nf-statement" data-align={align}>
          {words.map((word, i) => (
            <span key={i} className={`nf-ln ${pick(i, accent) ?? ""}`}>
              {word}
            </span>
          ))}
        </div>
      );

    case "bleed":
      return (
        <div className="nf-bleed">
          <span className="nf-bleed-line">
            <Words words={words} accent={accent} />
          </span>
        </div>
      );

    case "stair":
      return (
        <div className="nf-stair" data-align={align}>
          {words.map((word, i) => (
            <span key={i} className={`nf-ln ${pick(i, accent) ?? ""}`}>
              {word}
            </span>
          ))}
        </div>
      );

    case "split":
      return (
        <div className="nf-split">
          <div className="nf-split-txt">
            {words.map((word, i) => (
              <span key={i} className={`nf-ln ${pick(i, accent) ?? ""}`}>
                {word}
              </span>
            ))}
          </div>
          <div className="nf-split-num" aria-hidden="true">
            404
          </div>
        </div>
      );

    case "ghost":
      return (
        <div className="nf-ghost">
          <span className="nf-ghost-num" aria-hidden="true">
            <span>4</span>
            <span>0</span>
            <span>4</span>
          </span>
          <p className="nf-ghost-cap">
            <Words words={words} accent={accent} />
          </p>
        </div>
      );

    case "disc":
      return (
        <div className="nf-disc">
          <span className="nf-disc-shape" aria-hidden="true" />
          <p className="nf-disc-txt">
            {words.map((word, i) => (
              <span key={i} className={`nf-ln ${pick(i, accent) ?? ""}`}>
                {word}
              </span>
            ))}
          </p>
        </div>
      );

    case "band":
      return (
        <div className="nf-band">
          {[0, 1, 2].map((row) => (
            <p key={row} className={`nf-b${row === 1 ? " nf-hot" : ""}`}>
              <Words words={words} accent={row === 1 ? accent : undefined} />
              <span className="nf-b-gap" aria-hidden="true" />
              <Words words={words} accent={row === 1 ? accent : undefined} />
            </p>
          ))}
        </div>
      );

    case "mark":
      return (
        <div className="nf-mark">
          <span className="nf-mark-rule" aria-hidden="true" />
          <p className="nf-mark-txt">
            <Words words={words} accent={accent} />
          </p>
          <span className="nf-mark-rule" aria-hidden="true" />
        </div>
      );

    case "ticker":
      return (
        <div className="nf-ticker">
          {[0, 1, 2].map((row) => (
            <p key={row} className="nf-t">
              <Words words={words} accent={accent} />
              <span className="nf-t-gap" aria-hidden="true" />
              <Words words={words} accent={accent} />
              <span className="nf-t-gap" aria-hidden="true" />
              <Words words={words} accent={accent} />
            </p>
          ))}
        </div>
      );

    case "numeral":
      return (
        <div className="nf-numeral" data-align={align}>
          <span className="nf-n404" aria-hidden="true">
            <span>4</span>
            <span className="nf-zero">0</span>
            <span>4</span>
          </span>
          <p className="nf-num-cap">
            <Words words={words} accent={accent} />
          </p>
        </div>
      );

    case "columns":
      return (
        <div className="nf-columns">
          {words.slice(0, 3).map((word, i) => (
            <div
              key={i}
              className={`nf-col ${pick(i, accent) ?? ""}`}
              data-col={i}
            >
              <span className="nf-ln">{word}</span>
            </div>
          ))}
        </div>
      );

    case "vertical":
      return (
        <div className="nf-vertical">
          <p
            className="nf-v"
            style={
              { "--len": Math.max(1, words.join(" ").length) } as CSSProperties
            }
          >
            {words.map((word, i) => (
              <span key={i} className={`nf-ln ${pick(i, accent) ?? ""}`}>
                {word}
                {i < words.length - 1 ? " " : ""}
              </span>
            ))}
          </p>
        </div>
      );

    case "edge":
      return (
        <div className="nf-edge">
          <span className="nf-e-first">{words[0]}</span>
          <span className="nf-e-last">
            <Words
              words={words.slice(1)}
              accent={
                accent !== undefined && accent > 0 ? accent - 1 : undefined
              }
            />
          </span>
        </div>
      );

    default:
      return null;
  }
}

// --- PLATE FORMS (END) ---
