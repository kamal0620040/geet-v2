"use client";

import { RefObject, useEffect, useRef, useState } from "react";
import { MusicManager } from "@/lib/music-manager";
import type { TimedLyricLine } from "@/lib/lyrics/types";

export type LyricClock = {
  /** interpolated playback position in ms, updated every frame without re-renders */
  positionRef: RefObject<number>;
  /** index of the line being sung, -1 before the first line */
  activeIndex: number;
  /** true during a long instrumental gap after the active line */
  inGap: boolean;
};

const findActiveIndex = (lines: TimedLyricLine[], positionMs: number): number => {
  let low = 0;
  let high = lines.length - 1;
  let result = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const line = lines[mid];
    if (line && line.startMs <= positionMs) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return result;
};

const findGapState = (
  lines: TimedLyricLine[],
  activeIndex: number,
  positionMs: number,
): boolean => {
  const line = lines[activeIndex];
  const nextLine = lines[activeIndex + 1];
  const gap =
    line !== undefined &&
    nextLine !== undefined &&
    nextLine.startMs - line.endMs > 5000 &&
    positionMs > line.endMs + 600 &&
    positionMs < nextLine.startMs - 300;
  const firstLine = lines[0];
  const introGap =
    activeIndex === -1 &&
    firstLine !== undefined &&
    firstLine.startMs > 6000 &&
    positionMs < firstLine.startMs - 300;
  return gap || introGap;
};

const readPlayerPosition = (musicManager: MusicManager): number | null => {
  try {
    const seconds = musicManager.getTime();
    return Number.isFinite(seconds) ? seconds * 1000 : null;
  } catch {
    return null;
  }
};

const createClockSnapshot = (
  lines: TimedLyricLine[],
  enabled: boolean,
  musicManager: MusicManager | null,
) => {
  if (!enabled || !musicManager) {
    return { position: 0, activeIndex: -1, inGap: false };
  }
  const position = readPlayerPosition(musicManager);
  if (position === null) {
    return { position: 0, activeIndex: -1, inGap: false };
  }
  const activeIndex = findActiveIndex(lines, position);
  return {
    position,
    activeIndex,
    inGap: findGapState(lines, activeIndex, position),
  };
};

/**
 * Smooth lyric clock: anchors to the player's real position a few times a
 * second and interpolates between anchors every frame, so word fill glides
 * instead of stepping. Freezes on pause, snaps on seek/skip.
 */
export function useLyricClock(
  lines: TimedLyricLine[],
  enabled: boolean,
  musicManager: MusicManager | null,
): LyricClock {
  const [initial] = useState(() =>
    createClockSnapshot(lines, enabled, musicManager),
  );
  const positionRef = useRef(initial.position);
  const [activeIndex, setActiveIndex] = useState(initial.activeIndex);
  const [inGap, setInGap] = useState(initial.inGap);
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const activeRef = useRef(initial.activeIndex);
  const gapRef = useRef(initial.inGap);

  useEffect(() => {
    if (!enabled || !musicManager) return;
    let frame: number | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    let anchorPosition = positionRef.current;
    let anchorTime = performance.now();
    let lastAnchorCheck = 0;
    let wasPaused = musicManager.isPaused();

    const initialPosition = readPlayerPosition(musicManager);
    if (initialPosition !== null) {
      anchorPosition = initialPosition;
      anchorTime = performance.now();
      positionRef.current = initialPosition;
    }

    const stop = () => {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      if (timeout !== null) {
        clearTimeout(timeout);
        timeout = null;
      }
    };

    const schedule = (paused: boolean) => {
      if (document.hidden) return;
      if (paused) {
        timeout = setTimeout(tick, 200);
      } else {
        frame = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      const now = performance.now();
      const paused = musicManager.isPaused();

      if (paused !== wasPaused) {
        anchorPosition = positionRef.current;
        anchorTime = now;
        lastAnchorCheck = 0;
        wasPaused = paused;
      }

      if (paused) {
        // keep snap-on-seek while paused without drifting
        if (now - lastAnchorCheck > 200) {
          lastAnchorCheck = now;
          const real = readPlayerPosition(musicManager);
          if (real !== null) anchorPosition = real;
        }
        positionRef.current = anchorPosition;
      } else {
        // re-anchor to the real player position ~5x per second
        if (now - lastAnchorCheck > 200) {
          lastAnchorCheck = now;
          const real = readPlayerPosition(musicManager);
          if (real !== null) {
            const predicted = anchorPosition + (now - anchorTime);
            // snap on seek/skip, otherwise gently correct drift
            anchorPosition =
              Math.abs(real - predicted) > 600
                ? real
                : predicted + (real - predicted) * 0.5;
            anchorTime = now;
          }
        }
        positionRef.current = anchorPosition + (now - anchorTime);
      }

      const current = positionRef.current;
      const nextActive = findActiveIndex(linesRef.current, current);
      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActiveIndex(nextActive);
      }
      const gap = findGapState(linesRef.current, nextActive, current);
      if (gap !== gapRef.current) {
        gapRef.current = gap;
        setInGap(gap);
      }

      schedule(paused);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
        return;
      }
      lastAnchorCheck = 0;
      anchorPosition = positionRef.current;
      anchorTime = performance.now();
      wasPaused = musicManager.isPaused();
      schedule(wasPaused);
    };

    schedule(wasPaused);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled, musicManager]);

  return { positionRef, activeIndex, inGap };
}
