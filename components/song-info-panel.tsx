"use client";

import { AnimatePresence } from "framer-motion";
import { useMusicPlayer } from "@/lib/player-context";
import { SongDisplay, SongDisplaySkeleton } from "@/components/song-display";
import { Timeline, DurationControl } from "@/components/control/timeline";
import { RefObject } from "react";

interface SongInfoPanelProps {
  timelineRef: RefObject<DurationControl | undefined>;
  onOpenArtist?: (artistId: string) => void;
  onOpenLyrics?: () => void;
}

export function SongInfoPanel({
  timelineRef,
  onOpenArtist,
  onOpenLyrics,
}: SongInfoPanelProps) {
  const { musicManager, loading, error, currentSong } = useMusicPlayer();

  return (
    <div className="w-full max-w-125 mt-6">
      <Timeline musicManager={musicManager ?? undefined} durationRef={timelineRef} />

      <div className="flex flex-row items-start justify-between gap-3">
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <SongDisplaySkeleton />
          ) : currentSong ? (
            <SongDisplay
              key={currentSong.id}
              song={currentSong}
              onClickArtist={onOpenArtist}
            />
          ) : error ? (
            <p key="error" className="text-sm text-red-300 mt-4">{error}</p>
          ) : null}
        </AnimatePresence>

        {currentSong && (
          <button
            type="button"
            onClick={() => onOpenLyrics?.()}
            className="mt-4 shrink-0 cursor-pointer rounded-md bg-purple-200/10 px-2.5 py-1.5 text-[11px] font-medium text-purple-200 transition-colors hover:bg-purple-200/20"
          >
            Lyrics
          </button>
        )}
      </div>
    </div>
  );
}
