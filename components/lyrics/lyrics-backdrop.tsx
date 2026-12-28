"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import Image from "next/image";

type LyricsBackdropLayerProps = {
  artworkUrl: string | undefined;
  gradientColors: [string, string, string];
  reduced: boolean;
};

function LyricsBackdropLayer({
  artworkUrl,
  gradientColors,
  reduced,
}: LyricsBackdropLayerProps) {
  const [first, second, third] = gradientColors;
  return (
    <m.div
      className="absolute inset-0 overflow-hidden"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.38, ease: "easeOut" }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(145deg, ${first} 0%, ${second} 52%, ${third} 100%)`,
        }}
      />
      {artworkUrl ? (
        <div className="lyrics-backdrop-drift absolute -inset-[14%]">
          <Image
            src={artworkUrl}
            alt=""
            fill
            quality={50}
            sizes="100vw"
            className="object-cover opacity-75 blur-[64px] saturate-150"
          />
        </div>
      ) : null}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(150deg, ${first}88 0%, ${second}66 45%, ${third}aa 100%)`,
          mixBlendMode: "soft-light",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_10%,rgba(255,255,255,0.08),transparent_55%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(10,4,24,0.12)_0%,rgba(8,4,20,0.28)_50%,rgba(6,3,16,0.56)_100%)]" />
    </m.div>
  );
}

export function LyricsBackdrop({
  songId,
  artworkUrl,
  gradientColors,
}: {
  songId: string;
  artworkUrl: string | undefined;
  gradientColors: [string, string, string];
}) {
  const reduceMotion = useReducedMotion();
  const reduced = reduceMotion === true;
  const layerKey = [
    songId,
    artworkUrl ?? "",
    gradientColors[0],
    gradientColors[1],
    gradientColors[2],
  ].join("|");

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0a0618]"
    >
      <AnimatePresence>
        <LyricsBackdropLayer
          key={layerKey}
          artworkUrl={artworkUrl}
          gradientColors={gradientColors}
          reduced={reduced}
        />
      </AnimatePresence>
    </div>
  );
}
