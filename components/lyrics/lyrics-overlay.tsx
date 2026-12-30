"use client";

import { m, useReducedMotion } from "framer-motion";
import { ChevronDown, Heart, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { ArtworkImage } from "@/components/artwork-image";
import { useLyrics } from "@/hooks/use-lyrics";
import { useMusicPlayer } from "@/lib/player-context";
import { QueueItem } from "@/lib/queue-manager";
import { cn, decodeHtmlEntities, getLastImageUrl } from "@/lib/utils";
import { LyricControls } from "@/components/lyrics/lyric-controls";
import { LyricsBackdrop } from "@/components/lyrics/lyrics-backdrop";
import { PlainLyricsView, SyncedLyricsView } from "@/components/lyrics/lyrics-view";

const HEADER_BUTTON =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/25 text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.22)] backdrop-blur-md transition-[background-color,border-color,color,box-shadow,transform] duration-200 hover:border-white/25 hover:bg-white/15 hover:text-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80";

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
              className="shrink-0 cursor-pointer overflow-hidden rounded-lg bg-black/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.22)] ring-1 ring-white/15 backdrop-blur-md transition-transform duration-200 hover:scale-[1.04] hover:ring-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80 active:scale-95"
            >
              <ArtworkImage
                src={artworkUrl}
                alt=""
                sizes="48px"
                className="size-12"
              />
            </button>
          ) : (
            <div className="size-12 shrink-0 rounded-lg border border-white/15 bg-black/20 backdrop-blur-md" />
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
              aria-hidden="true"
              className={cn(
                "size-5 transition-[fill,color,filter,transform] duration-200",
                favorite
                  ? "scale-105 fill-white text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.65)]"
                  : "fill-transparent text-white/90",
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

const LOADING_LINES = [
  { width: "84%", delay: "0ms" },
  { width: "62%", delay: "140ms" },
  { width: "76%", delay: "280ms" },
  { width: "55%", delay: "420ms" },
  { width: "68%", delay: "560ms" },
] as const;

function LyricsLoading() {
  return (
    <output
      aria-label="Loading lyrics"
      aria-busy="true"
      className="lyrics-reveal flex h-full flex-col justify-center px-5 sm:px-8 md:px-12"
    >
      <div className="flex flex-col gap-4">
        {LOADING_LINES.map((line) => (
          <div
            key={line.delay}
            className="lyric-loading-line h-3.5 rounded-full sm:h-4"
            style={{
              width: line.width,
              animationDelay: line.delay,
            }}
          />
        ))}
      </div>
      <div className="mt-8 flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white/40">
        <span aria-hidden="true" className="flex items-center gap-1">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className="lyric-loading-dot size-1 rounded-full bg-white/70"
              style={{ animationDelay: `${index * 160}ms` }}
            />
          ))}
        </span>
        <span>Loading lyrics</span>
      </div>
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
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-black/25 px-4 py-2 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.22)] backdrop-blur-md transition-[background-color,border-color,transform] duration-200 hover:border-white/25 hover:bg-white/15 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
      >
        <RotateCw className="size-4" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}
