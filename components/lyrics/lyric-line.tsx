"use client";

import { CSSProperties, memo, MutableRefObject, useEffect, useRef } from "react";
import { LyricLine, LyricWord } from "@/lib/lyrics/types";
import { cn } from "@/lib/utils";

const DEVANAGARI = /[\u0900-\u097F]/;
const EASE = "cubic-bezier(0.33, 1, 0.68, 1)";
const LINE_TRANSITION = `opacity 550ms ${EASE}, transform 550ms ${EASE}, filter 550ms ${EASE}`;
const COLOR_TRANSITION = `color 550ms ${EASE}`;

const interpolate = (
  value: number,
  stops: number[],
  outputs: number[],
): number => {
  if (value <= stops[0]) return outputs[0];
  for (let index = 1; index < stops.length; index++) {
    if (value <= stops[index]) {
      const ratio =
        (value - stops[index - 1]) / (stops[index] - stops[index - 1]);
      return outputs[index - 1] + (outputs[index] - outputs[index - 1]) * ratio;
    }
  }
  return outputs[outputs.length - 1];
};

const distanceOpacity = (distance: number) =>
  interpolate(distance, [0, 1, 2, 3, 5], [1, 0.5, 0.34, 0.24, 0.16]);

const distanceScale = (distance: number) =>
  interpolate(distance, [0, 1, 3], [1, 0.985, 0.97]);

function ActiveWords({
  words,
  positionRef,
  oppositeTurn,
}: {
  words: LyricWord[];
  positionRef: MutableRefObject<number>;
  oppositeTurn: boolean;
}) {
  const brightRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const glowRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const position = positionRef.current;
      for (let index = 0; index < words.length; index++) {
        const word = words[index];
        const span = Math.max(1, word.endMs - word.startMs);
        const progress = Math.min(
          1,
          Math.max(0, (position - word.startMs) / span),
        );
        const mid = (word.startMs + word.endMs) / 2;
        let glow = 0;
        if (position > word.startMs && position < word.endMs) {
          glow =
            position <= mid
              ? (position - word.startMs) / Math.max(1, mid - word.startMs)
              : 1 - (position - mid) / Math.max(1, word.endMs - mid);
          glow = Math.min(1, Math.max(0, glow));
        }

        brightRefs.current[index]?.style.setProperty(
          "--p",
          progress.toFixed(3),
        );
        glowRefs.current[index]?.style.setProperty("--g", glow.toFixed(3));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [words, positionRef]);

  return (
    <span
      className={cn(
        "lyric-line-text lyric-word-row",
        oppositeTurn && "lyric-word-row-opposite",
      )}
    >
      {words.map((word, index) => (
        <span key={`${index}-${word.text}`} className="lyric-word">
          <span className="lyric-word-dim">{word.text}</span>
          <span
            ref={(element) => {
              brightRefs.current[index] = element;
            }}
            aria-hidden="true"
            className="lyric-word-bright"
          >
            {word.text}
          </span>
          <span
            ref={(element) => {
              glowRefs.current[index] = element;
            }}
            aria-hidden="true"
            className="lyric-word-glow"
          >
            {word.text}
          </span>
        </span>
      ))}
    </span>
  );
}

type LyricLineViewProps = {
  line: LyricLine;
  /** distance from the active line: 0 = singing now, -1 = just sung, +1 = next */
  distance: number;
  /** true while the reader has taken over scrolling with the Sync chip visible */
  reading: boolean;
  positionRef: MutableRefObject<number>;
  onSelect: (line: LyricLine) => void;
};

export const LyricLineView = memo(function LyricLineView({
  line,
  distance,
  reading,
  positionRef,
  onSelect,
}: LyricLineViewProps) {
  const isActive = distance === 0;
  const absDistance = Math.abs(distance);
  const blur = isActive || reading ? 0 : Math.min(0.9 + absDistance * 0.75, 3.2);
  const lineClass = DEVANAGARI.test(line.text) ? "font-lyric-deva" : undefined;
  const bgClass = line.backgroundText && DEVANAGARI.test(line.backgroundText)
    ? "font-lyric-deva"
    : undefined;
  const textColor = reading
    ? "#fff"
    : isActive
      ? "rgba(255,255,255,0.98)"
      : "rgba(255,255,255,0.42)";
  const bgTextColor = reading || isActive
    ? "rgba(255,255,255,0.8)"
    : "rgba(255,255,255,0.55)";

  const containerStyle: CSSProperties = {
    opacity: reading ? 1 : distanceOpacity(absDistance),
    transform: `scale(${reading ? 1 : distanceScale(absDistance)})`,
    transformOrigin: line.oppositeTurn ? "right center" : "left center",
    filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : "none",
    transition: LINE_TRANSITION,
  };

  return (
    <button
      type="button"
      onClick={() => onSelect(line)}
      className={cn(
        "block w-full cursor-pointer rounded-md py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/75",
        line.oppositeTurn && "text-right",
      )}
    >
      <span
        className={cn("block", reading && "lyric-line-reading")}
        style={containerStyle}
      >
        {isActive && line.words.length > 0 ? (
          <ActiveWords
            words={line.words}
            positionRef={positionRef}
            oppositeTurn={Boolean(line.oppositeTurn)}
          />
        ) : (
          <span
            className={cn(
              "lyric-line-text block",
              lineClass,
              line.oppositeTurn && "text-right",
            )}
            style={{ color: textColor, transition: COLOR_TRANSITION }}
          >
            {line.text}
          </span>
        )}
        {line.backgroundText ? (
          <span
            className={cn(
              "lyric-bg-text mt-1.5 block",
              bgClass,
              line.oppositeTurn && "text-right",
            )}
            style={{ color: bgTextColor, transition: COLOR_TRANSITION }}
          >
            {line.backgroundText}
          </span>
        ) : null}
      </span>
    </button>
  );
});
