"use client";

import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Timeline } from "@/components/control/timeline";
import { useMusicPlayer } from "@/lib/player-context";

const CONTROL_BUTTON =
  "flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.22)] backdrop-blur-md transition-[background-color,border-color,color,box-shadow,transform] duration-200 hover:border-white/25 hover:bg-white/15 hover:text-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80";

export function LyricControls() {
  const { musicManager, paused, overlayTimelineRef } = useMusicPlayer();
  if (!musicManager) return null;

  const togglePlay = () => {
    if (musicManager.isPaused()) {
      void musicManager.play().catch(() => {});
    } else {
      musicManager.pause();
    }
  };

  return (
    <div className="shrink-0 px-5 pt-2 pb-1 sm:px-8 md:px-12">
      <Timeline
        musicManager={musicManager}
        durationRef={overlayTimelineRef}
        className="relative h-1.5 cursor-pointer overflow-hidden rounded-full bg-white/20 before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] [&>div]:h-full [&>div]:rounded-full [&>div]:bg-white/90"
      />
      <div className="mt-3 flex items-center justify-center gap-7">
        <button
          type="button"
          aria-label="Previous track"
          onClick={() => musicManager.queueManager.previous()}
          className={`${CONTROL_BUTTON} size-11 bg-black/20`}
        >
          <SkipBack className="size-6" />
        </button>
        <button
          type="button"
          aria-label={paused ? "Play" : "Pause"}
          onClick={togglePlay}
          className={`${CONTROL_BUTTON} size-12 bg-white/15 hover:bg-white/25`}
        >
          {paused ? (
            <Play className="size-5 fill-current" />
          ) : (
            <Pause className="size-5 fill-current" />
          )}
        </button>
        <button
          type="button"
          aria-label="Next track"
          onClick={() => musicManager.queueManager.next()}
          className={`${CONTROL_BUTTON} size-11 bg-black/20`}
        >
          <SkipForward className="size-6" />
        </button>
      </div>
    </div>
  );
}
