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
    <div className="mt-8 w-full max-w-125">
      <Timeline musicManager={musicManager} durationRef={timelineRef} />

      <div className="mt-4 flex w-full flex-row items-center justify-between gap-3">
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
            <p key="error" className="text-sm text-red-300">{error}</p>
          ) : null}
        </AnimatePresence>

        {currentSong && (
          <button
            type="button"
            onClick={() => onOpenLyrics?.()}
            className="shrink-0 cursor-pointer rounded-md bg-purple-200/10 px-3 py-1.5 text-xs font-medium text-purple-200 transition-colors hover:bg-purple-200/20"
          >
            Lyrics
          </button>
        )}
      </div>
    </div>
  );
}
