"use client";

import { AnimatePresence, LazyMotion, domMax, m } from "framer-motion";
import { useCallback, useState } from "react";
import { MusicPlayerProvider } from "@/lib/player-context";
import { useMusicPlayerState } from "@/hooks/use-music-player-state";
import { AnimatedTitle } from "@/components/animated-title";
import { SongInfoPanel } from "@/components/song-info-panel";
import { PlayerVisualizer } from "@/components/player-visualizer";
import { DynamicBackground } from "@/components/dynamic-background";
import { FileDropzone } from "@/components/control/file-dropzone";
import { PageTitle } from "@/components/page-title";
import { Menu } from "@/components/menu";
import { ArtistOverlay } from "@/components/artist-overlay";
import { LyricsOverlay } from "@/components/lyrics/lyrics-overlay";

export default function MusicPlayer() {
  const {
    timeLabelRef,
    timelineRef,
    overlayTimelineRef,
    paused,
    musicManager,
    songs,
    setSongs,
    loading,
    error,
    currentSong,
    visualizerMode,
    setVisualizerMode,
    eq,
    setEq,
    favoriteSongs,
    toggleFavorite,
    isFavorite,
    radioActive,
    startRadio,
    stopRadio,
    gradientColors,
    handleCanvasClick,
  } = useMusicPlayerState();
  const [artistId, setArtistId] = useState<string | null>(null);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const openLyrics = useCallback(() => setLyricsOpen(true), []);
  const closeLyrics = useCallback(() => setLyricsOpen(false), []);

  return (
    <LazyMotion features={domMax}>
      <MusicPlayerProvider
      value={{
        musicManager,
        songs,
        setSongs,
        loading,
        error,
        currentSong,
        paused,
        gradientColors,
        overlayTimelineRef,
        visualizerMode,
        setVisualizerMode,
        eq,
        setEq,
        favoriteSongs,
        toggleFavorite,
        isFavorite,
        radioActive,
        startRadio,
        stopRadio,
      }}
    >
      <FileDropzone />
      <PageTitle />
      <m.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ ease: "easeInOut", duration: 0.5 }}
        className="relative flex flex-col h-svh px-6 py-10 z-2 text-purple-100 pb-[max(2.5rem,env(safe-area-inset-bottom))] md:p-24 select-none"
        onMouseDown={handleCanvasClick}
      >
        <AnimatedTitle text={paused ? "Click to Play" : "Geet"} />

        <SongInfoPanel
          timelineRef={timelineRef}
          onOpenArtist={setArtistId}
          onOpenLyrics={openLyrics}
        />

        <div className="flex flex-row gap-4 mt-auto items-end justify-center md:justify-between">
          {musicManager && <Menu />}
          <PlayerVisualizer
            timeLabelRef={timeLabelRef}
            active={!paused && !lyricsOpen}
          />
        </div>

        <DynamicBackground
          gradientColors={gradientColors}
          active={!lyricsOpen}
        />
      </m.main>

      <ArtistOverlay
        artistId={artistId}
        onClose={() => setArtistId(null)}
      />
      <AnimatePresence>
        {lyricsOpen && currentSong ? (
          <LyricsOverlay
            key="lyrics-overlay"
            song={currentSong}
            onClose={closeLyrics}
          />
        ) : null}
      </AnimatePresence>
      </MusicPlayerProvider>
    </LazyMotion>
  );
}
