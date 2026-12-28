"use client";

import { CSSProperties, memo, RefObject, useEffect, useRef } from "react";
import type { LyricWord, TimedLyricLine } from "@/lib/lyrics/types";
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
  const firstStop = stops[0];
  const firstOutput = outputs[0];
  if (firstStop === undefined || firstOutput === undefined) return value;
  if (value <= firstStop) return firstOutput;
  for (let index = 1; index < stops.length; index++) {
    const upperStop = stops[index];
    const lowerStop = stops[index - 1];
    const lowerOutput = outputs[index - 1];
    const upperOutput = outputs[index];
    if (
      upperStop === undefined ||
      lowerStop === undefined ||
      lowerOutput === undefined ||
      upperOutput === undefined
    ) {
      continue;
    }
    if (value <= upperStop) {
      const ratio = (value - lowerStop) / (upperStop - lowerStop);
      return lowerOutput + (upperOutput - lowerOutput) * ratio;
    }
  }
  return outputs[outputs.length - 1] ?? value;
};

const distanceOpacity = (distance: number) =>
  interpolate(distance, [0, 1, 2, 3, 5], [1, 0.5, 0.34, 0.24, 0.16]);

const distanceScale = (distance: number) =>
  interpolate(distance, [0, 1, 3], [1, 0.985, 0.97]);

function ActiveWords({
  words,
  positionRef,
  oppositeTurn,
  playing,
}: {
  words: LyricWord[];
  positionRef: RefObject<number>;
  oppositeTurn: boolean;
  playing: boolean;
}) {
  const brightRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const glowRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    let frame: number | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    let lastPosition = Number.NaN;

    const update = () => {
      const position = positionRef.current;
      if (position === lastPosition) return;
      lastPosition = position;
      for (let index = 0; index < words.length; index++) {
        const word = words[index];
        if (!word) continue;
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
    };

    const schedule = () => {
      if (document.hidden) return;
      if (playing) {
        frame = requestAnimationFrame(tick);
      } else {
        timeout = setTimeout(tick, 200);
      }
    };

    const tick = () => {
      update();
      schedule();
    };

    const onVisibilityChange = () => {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      if (timeout !== null) {
        clearTimeout(timeout);
        timeout = null;
      }
      if (!document.hidden) schedule();
    };

    update();
    schedule();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      if (timeout !== null) clearTimeout(timeout);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [words, positionRef, playing]);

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
  line: TimedLyricLine;
  /** distance from the active line: 0 = singing now, -1 = just sung, +1 = next */
  distance: number;
  /** true while the reader has taken over scrolling with the Sync chip visible */
  reading: boolean;
  playing: boolean;
  positionRef: RefObject<number>;
  onSelect: (line: TimedLyricLine) => void;
};

export const LyricLineView = memo(function LyricLineView({
  line,
  distance,
  reading,
  playing,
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
            playing={playing}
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
