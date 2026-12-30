"use client";

import { m } from "framer-motion";
import { ArtworkImage } from "@/components/artwork-image";
import type { QueueItem } from "@/lib/queue-manager";
import { getLastImageUrl } from "@/lib/utils";

export function SongDisplaySkeleton() {
  return (
    <div className="flex min-w-0 flex-1 flex-row items-center gap-4">
      <div className="animate-shimmer size-16 shrink-0 rounded-lg" />
      <div className="flex flex-col gap-2">
        <div className="animate-shimmer h-5 w-48 rounded-md" />
        <div className="animate-shimmer h-3.5 w-32 rounded-md" />
      </div>
    </div>
  );
}

export function SongDisplay({
  song,
  onClickArtist,
}: {
  song: QueueItem;
  onClickArtist: ((artistId: string) => void) | undefined;
  className?: string;
}) {
  const coverUrl = getLastImageUrl(song.image);

  return (
    <m.div
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -10, opacity: 0 }}
      transition={{ ease: "easeInOut", duration: 0.3 }}
      className="flex min-w-0 flex-1 flex-row items-center gap-4 rounded-xl"
    >
      {coverUrl ? (
        <ArtworkImage
          src={coverUrl}
          alt="cover"
          sizes="64px"
          className="size-16 shrink-0 rounded-lg"
        />
      ) : null}
      <div className="min-w-0">
        <p className="truncate text-base font-medium sm:text-lg">{song.name}</p>
        {song.artists.primary.length > 0 ? (
          <p className="mt-0.5 truncate text-xs text-purple-200/80 sm:text-sm">
            {song.artists.primary.map((artist, i) => (
              <span key={artist.id}>
                {i > 0 && ", "}
                {onClickArtist ? (
                  <button
                    type="button"
                    onClick={() => onClickArtist(artist.id)}
                    className="font-medium text-purple-200/90 transition-colors hover:text-pink-400 hover:underline cursor-pointer"
                  >
                    {artist.name}
                  </button>
                ) : (
                  artist.name
                )}
              </span>
            ))}
          </p>
        ) : null}
      </div>
    </m.div>
  );
}
