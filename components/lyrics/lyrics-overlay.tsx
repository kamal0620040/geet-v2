"use client";

import { m, useReducedMotion } from "framer-motion";
import { ChevronDown, Heart, RotateCw } from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";
import { useLyrics } from "@/hooks/use-lyrics";
import { useMusicPlayer } from "@/lib/player-context";
import { QueueItem } from "@/lib/queue-manager";
import { cn, decodeHtmlEntities, getLastImageUrl } from "@/lib/utils";
import { LyricControls } from "@/components/lyrics/lyric-controls";
import { LyricsBackdrop } from "@/components/lyrics/lyrics-backdrop";
import { PlainLyricsView, SyncedLyricsView } from "@/components/lyrics/lyrics-view";

const HEADER_BUTTON =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80";

export function LyricsOverlay({
  song,
  onClose,
}: {
  song: QueueItem;
  onClose: () => void;
}) {
  const { musicManager, paused, toggleFavorite, isFavorite, gradientColors } =
    useMusicPlayer();
  const lyricsResult = useLyrics(song);
  const { retry } = lyricsResult;
  const reduceMotion = useReducedMotion();
  const reduced = reduceMotion === true;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose]);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
    };
  }, []);

  const title = decodeHtmlEntities(song.name) || "Unknown title";
  const artistNames = song.artists.primary
    .map((artist) => decodeHtmlEntities(artist.name))
    .filter(Boolean);
  const artist =
    artistNames.length > 0 ? artistNames.join(", ") : "Unknown artist";
  const artworkUrl = getLastImageUrl(song.image);
  const favorite = isFavorite(song.id);

  return (
    <m.dialog
      open
      aria-modal="true"
      aria-label={`Lyrics for ${title}`}
      initial={reduced ? false : { opacity: 0, y: 28, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.985 }}
      transition={
        reduced
          ? { duration: 0 }
          : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
      }
      className="fixed inset-0 z-[60] m-0 flex h-full max-h-none w-full max-w-none flex-col overflow-hidden border-0 bg-[#0a0618] p-0 text-white select-none"
      style={{ overscrollBehavior: "contain" }}
    >
      <LyricsBackdrop
        songId={song.id}
        artworkUrl={artworkUrl}
        gradientColors={gradientColors}
      />

      <div className="relative z-10 mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <header className="flex shrink-0 flex-row items-center gap-3 px-4 py-2 sm:px-6 md:px-8">
          <button
            type="button"
            aria-label="Close lyrics"
            onClick={onClose}
            className={`${HEADER_BUTTON} -ml-1`}
          >
            <ChevronDown className="size-6" />
          </button>
          {artworkUrl ? (
            <button
              type="button"
              aria-label="Close lyrics from artwork"
              onClick={onClose}
              className="shrink-0 cursor-pointer overflow-hidden rounded-lg bg-white/10 shadow-lg transition-transform duration-200 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80 active:scale-95"
            >
              <Image
                src={artworkUrl}
                alt=""
                width={48}
                height={48}
                sizes="48px"
                className="size-12 object-cover"
              />
            </button>
          ) : (
            <div className="size-12 shrink-0 rounded-lg bg-white/15" />
          )}
          <div className="min-w-0 flex-1 overflow-hidden">
            <p className="truncate text-[15px] leading-tight font-bold text-white">
              {title}
            </p>
            <p className="mt-0.5 truncate text-[13px] leading-tight text-white/65">
              {artist}
            </p>
          </div>
          <button
            type="button"
            aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={favorite}
            onClick={() => toggleFavorite(song)}
            className={HEADER_BUTTON}
          >
            <Heart
              className={cn(
                "size-5",
                favorite && "fill-pink-400 text-pink-400",
              )}
            />
          </button>
        </header>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          {lyricsResult.status === "loading" ? (
            <LyricsLoading />
          ) : lyricsResult.status === "error" ? (
            <LyricsError key={`error-${song.id}`} onRetry={retry} />
          ) : lyricsResult.lyrics === null ? (
            <LyricsEmpty key={`empty-${song.id}`} />
          ) : lyricsResult.lyrics.tier === "plain" ? (
            <PlainLyricsView
              key={`plain-${song.id}`}
              lyrics={lyricsResult.lyrics}
            />
          ) : (
            <SyncedLyricsView
              key={`synced-${song.id}`}
              lyrics={lyricsResult.lyrics}
              musicManager={musicManager}
              playing={!paused}
            />
          )}
        </div>

        <LyricControls />
      </div>
    </m.dialog>
  );
}

function LyricsLoading() {
  const widths = [86, 63, 77, 52, 72, 59];
  return (
    <output
      aria-label="Loading lyrics"
      aria-busy="true"
      className="lyrics-reveal flex h-full flex-col justify-center gap-5 px-5 sm:px-8 md:px-12"
    >
      {widths.map((width, index) => (
        <div
          key={index}
          className="animate-shimmer h-8 rounded-lg sm:h-9"
          style={{
            width: `${width}%`,
            animationDelay: `${index * 90}ms`,
          }}
        />
      ))}
    </output>
  );
}

function LyricsEmpty() {
  return (
    <output className="lyrics-reveal flex h-full items-center justify-center px-6">
      <p className="text-center text-lg font-medium text-white/70">
        No lyrics for this song.
      </p>
    </output>
  );
}

function LyricsError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="lyrics-reveal flex h-full flex-col items-center justify-center gap-4 px-6"
    >
      <p className="text-center text-base text-white/75">
        Could not load lyrics.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
      >
        <RotateCw className="size-4" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}
