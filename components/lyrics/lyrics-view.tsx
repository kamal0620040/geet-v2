"use client";

import { AnimatePresence, m } from "framer-motion";
import { Crosshair } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLyricClock } from "@/hooks/use-lyric-clock";
import { MusicManager } from "@/lib/music-manager";
import type {
  PlainLyrics,
  SyncedLyrics,
  TimedLyricLine,
} from "@/lib/lyrics/types";
import { cn } from "@/lib/utils";
import { InstrumentalDots } from "@/components/lyrics/instrumental-dots";
import { LyricLineView } from "@/components/lyrics/lyric-line";

const GAP_MS = 5000;
const ACTIVE_POSITION = 0.32;
const DEVANAGARI = /[\u0900-\u097F]/;

type Item =
  | { kind: "line"; key: string; line: TimedLyricLine; lineIndex: number }
  | {
      kind: "dots";
      key: string;
      startMs: number;
      endMs: number;
      afterLineIndex: number;
    };

const buildItems = (lines: TimedLyricLine[]): Item[] => {
  const items: Item[] = [];
  const firstLine = lines[0];
  if (firstLine && firstLine.startMs > 6000) {
    items.push({
      kind: "dots",
      key: "dots-intro",
      startMs: 0,
      endMs: firstLine.startMs,
      afterLineIndex: -1,
    });
  }
  lines.forEach((line, index) => {
    items.push({ kind: "line", key: line.id, line, lineIndex: index });
    const next = lines[index + 1];
    if (next && next.startMs - line.endMs > GAP_MS) {
      items.push({
        kind: "dots",
        key: `dots-${index}`,
        startMs: line.endMs,
        endMs: next.startMs,
        afterLineIndex: index,
      });
    }
  });
  return items;
};

export function SyncedLyricsView({
  lyrics,
  musicManager,
  playing,
}: {
  lyrics: SyncedLyrics;
  musicManager: MusicManager | null;
  playing: boolean;
}) {
  const lines = lyrics.lines;
  const { positionRef, activeIndex, inGap } = useLyricClock(
    lines,
    true,
    musicManager,
  );
  const items = useMemo(() => buildItems(lines), [lines]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const elementsRef = useRef(new Map<string, HTMLElement>());
  const viewportRef = useRef(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const scrollAnimRef = useRef<number | null>(null);
  const followingRef = useRef(true);
  const [following, setFollowing] = useState(true);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPositionedRef = useRef(false);

  const cancelScrollAnim = useCallback(() => {
    if (scrollAnimRef.current !== null) {
      cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = null;
    }
  }, []);

  const animateScrollTo = useCallback(
    (target: number) => {
      const element = scrollRef.current;
      if (!element) return;
      cancelScrollAnim();
      const maxScroll = Math.max(0, element.scrollHeight - element.clientHeight);
      const clamped = Math.min(maxScroll, Math.max(0, target));
      let position = element.scrollTop;
      if (Math.abs(position - clamped) < 1) {
        element.scrollTop = clamped;
        return;
      }
      let velocity = 0;
      let last = performance.now();
      const stiffness = 95;
      const damping = 25;
      const step = (now: number) => {
        const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
        last = now;
        const acceleration =
          -stiffness * (position - clamped) - damping * velocity;
        velocity += acceleration * dt;
        position += velocity * dt;
        if (
          Math.abs(position - clamped) < 0.5 &&
          Math.abs(velocity) < 4
        ) {
          element.scrollTop = clamped;
          scrollAnimRef.current = null;
          return;
        }
        if (position < 0) {
          position = 0;
          velocity = 0;
        } else if (position > maxScroll) {
          position = maxScroll;
          velocity = 0;
        }
        element.scrollTop = position;
        scrollAnimRef.current = requestAnimationFrame(step);
      };
      scrollAnimRef.current = requestAnimationFrame(step);
    },
    [cancelScrollAnim],
  );

  const scrollToActive = useCallback(
    (animated: boolean) => {
      const element = scrollRef.current;
      if (!element) return;
      const targetItem = inGap
        ? items.find(
            (item) => item.kind === "dots" && item.afterLineIndex === activeIndex,
          )
        : items.find(
            (item) =>
              item.kind === "line" &&
              item.lineIndex === Math.max(0, activeIndex),
          );
      if (!targetItem) return;
      const targetElement = elementsRef.current.get(targetItem.key);
      if (!targetElement) return;
      const y =
        targetElement.getBoundingClientRect().top -
        element.getBoundingClientRect().top +
        element.scrollTop;
      const target = Math.max(
        0,
        y - viewportRef.current * ACTIVE_POSITION,
      );
      if (animated) {
        animateScrollTo(target);
      } else {
        cancelScrollAnim();
        const maxScroll = Math.max(
          0,
          element.scrollHeight - element.clientHeight,
        );
        element.scrollTop = Math.min(maxScroll, target);
      }
    },
    [activeIndex, inGap, items, animateScrollTo, cancelScrollAnim],
  );

  const scrollToActiveRef = useRef(scrollToActive);
  scrollToActiveRef.current = scrollToActive;

  useLayoutEffect(() => {
    if (viewportHeight <= 0) return;
    if (!followingRef.current) return;
    if (elementsRef.current.size === 0) return;
    if (!hasPositionedRef.current) {
      scrollToActive(false);
      hasPositionedRef.current = true;
    } else {
      scrollToActive(true);
    }
  }, [activeIndex, inGap, items, scrollToActive, viewportHeight]);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const update = () => {
      const height = element.clientHeight;
      viewportRef.current = height;
      setViewportHeight((previous) =>
        Math.abs(previous - height) > 2 ? height : previous,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const pauseFollowing = useCallback(() => {
    cancelScrollAnim();
    followingRef.current = false;
    setFollowing(false);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      resumeTimerRef.current = null;
      followingRef.current = true;
      setFollowing(true);
      scrollToActiveRef.current(true);
    }, 5000);
  }, [cancelScrollAnim]);

  const resumeFollowing = useCallback(() => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    followingRef.current = true;
    setFollowing(true);
    scrollToActiveRef.current(true);
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const onWheel = () => pauseFollowing();
    const onTouch = () => pauseFollowing();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("button")) return;
      pauseFollowing();
    };
    element.addEventListener("wheel", onWheel, { passive: true });
    element.addEventListener("touchmove", onTouch, { passive: true });
    element.addEventListener("pointerdown", onPointerDown);
    return () => {
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("touchmove", onTouch);
      element.removeEventListener("pointerdown", onPointerDown);
    };
  }, [pauseFollowing]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      cancelScrollAnim();
    };
  }, [cancelScrollAnim]);

  const onSelectLine = useCallback(
    (line: TimedLyricLine) => {
      if (!musicManager) return;
      musicManager.setTime(line.startMs / 1000);
      void musicManager.play().catch(() => {});
      resumeFollowing();
    },
    [musicManager, resumeFollowing],
  );

  const paddingTop =
    viewportHeight > 0 ? Math.max(32, viewportHeight * ACTIVE_POSITION) : 48;
  const paddingBottom =
    viewportHeight > 0 ? Math.max(120, viewportHeight * 0.68) : 140;

  return (
    <div className="lyrics-reveal relative h-full min-h-0">
      <div
        ref={scrollRef}
        className={cn(
          "h-full overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          following && "lyrics-scroll-mask",
        )}
      >
        <div
          className="flex flex-col px-5 sm:px-8 md:px-12"
          style={{ paddingTop, paddingBottom }}
        >
          {items.map((item) => (
            <div
              key={item.key}
              ref={(element) => {
                if (element) elementsRef.current.set(item.key, element);
                else elementsRef.current.delete(item.key);
              }}
              className="shrink-0"
            >
              {item.kind === "dots" ? (
                <InstrumentalDots
                  startMs={item.startMs}
                  endMs={item.endMs}
                  positionRef={positionRef}
                  isActive={inGap && item.afterLineIndex === activeIndex}
                  playing={playing}
                />
              ) : (
                <LyricLineView
                  line={item.line}
                  distance={
                    inGap && item.lineIndex <= activeIndex
                      ? item.lineIndex - activeIndex - 1
                      : item.lineIndex - activeIndex
                  }
                  reading={!following}
                  positionRef={positionRef}
                  onSelect={onSelectLine}
                  playing={playing}
                />
              )}
            </div>
          ))}
          <LyricsFooter lyrics={lyrics} />
        </div>
      </div>

      <AnimatePresence>
        {!following ? (
          <m.button
            key="sync-chip"
            type="button"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onClick={resumeFollowing}
            className="absolute right-3 bottom-3 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-2 text-sm font-semibold text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
          >
            <Crosshair className="size-4" aria-hidden="true" />
            Sync
          </m.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function LyricsFooter({
  lyrics,
}: {
  lyrics: Pick<SyncedLyrics, "source" | "songwriters">;
}) {
  return (
    <footer className="mt-10 space-y-1 pb-2 text-[13px] leading-relaxed text-white/45">
      <p>{lyrics.source}</p>
      {lyrics.songwriters ? (
        <p>Songwriters: {lyrics.songwriters}</p>
      ) : null}
    </footer>
  );
}

export function PlainLyricsView({ lyrics }: { lyrics: PlainLyrics }) {
  return (
    <div className="lyrics-reveal lyrics-scroll-mask h-full overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex flex-col px-5 pt-8 pb-16 sm:px-8 md:px-12">
        {lyrics.lines.map((line) => (
          <p
            key={line.id}
            className={cn(
              "lyric-line-text py-1.5 text-white/90",
              DEVANAGARI.test(line.text) && "font-lyric-deva",
            )}
          >
            {line.text}
          </p>
        ))}
        <LyricsFooter lyrics={lyrics} />
      </div>
    </div>
  );
}
