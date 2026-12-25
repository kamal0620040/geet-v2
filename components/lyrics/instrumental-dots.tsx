"use client";

import { MutableRefObject, useEffect, useRef } from "react";

type Props = {
  startMs: number;
  endMs: number;
  positionRef: MutableRefObject<number>;
  isActive: boolean;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Apple Music-style three dots during instrumental gaps and intros. */
export function InstrumentalDots({ startMs, endMs, positionRef, isActive }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    if (!isActive) return;
    let frame = 0;
    const tick = () => {
      const position = positionRef.current;
      const span = Math.max(1, endMs - startMs);
      const progress = clamp01((position - startMs) / span);
      const fadeOut = clamp01((endMs - position) / 600);
      if (containerRef.current) {
        containerRef.current.style.opacity = String(
          clamp01((position - (startMs - 400)) / 800),
        );
      }
      for (let index = 0; index < 3; index++) {
        const dot = dotRefs.current[index];
        if (!dot) continue;
        const local = clamp01((progress - index / 3) * 3);
        dot.style.opacity = String((0.18 + 0.5 * local) * fadeOut);
        dot.style.transform = `scale(${0.85 + 0.3 * local})`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isActive, startMs, endMs, positionRef]);

  if (!isActive) {
    return <div className="h-12" aria-hidden="true" />;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="flex h-12 items-center gap-[7px]"
      style={{ opacity: 0 }}
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          ref={(element) => {
            dotRefs.current[index] = element;
          }}
          className="size-2 rounded-full bg-white"
        />
      ))}
    </div>
  );
}
