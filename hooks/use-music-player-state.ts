"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { z } from "zod";
import {
  createMusicManager,
  type MusicManager,
  type EqSettings,
} from "@/lib/music-manager";
import { createShortcutManager } from "@/lib/shortcut-manager";
import { formatSeconds } from "@/lib/format";
import type { QueueItem } from "@/lib/queue-manager";
import { searchSongs, getSongSuggestions, DEFAULT_QUERY } from "@/lib/song-api";
import type { DurationControl } from "@/components/control/timeline";
import {
  setupMediaSession,
  updateMediaSessionMetadata,
} from "@/lib/media-session";
import type { VisualizerMode } from "@/components/music-visualizer";
import {
  extractColorsFromSong,
  generatePaletteFromSeed,
} from "@/lib/color-extractor";
import { songSchema } from "@/lib/schemas";
import { getLastImageUrl } from "@/lib/utils";

const favoritesSchema = z.array(songSchema);

function isVisualizerMode(value: string | null): value is VisualizerMode {
  return value === "spectrum" || value === "waveform" || value === "radial";
}

const FAVORITES_KEY = "neon_wave_favorite_songs:v1";
const VISUALIZER_KEY = "neon_wave_vis_mode:v1";
const LEGACY_FAVORITES_KEY = "neon_wave_favorite_songs";
const LEGACY_VISUALIZER_KEY = "neon_wave_vis_mode";

export function useMusicPlayerState() {
  const timelineRef = useRef<DurationControl | undefined>(undefined);
  const overlayTimelineRef = useRef<DurationControl | undefined>(undefined);
  const timeLabelRef = useRef<HTMLParagraphElement>(null);

  const [currentSongId, setCurrentSongId] = useState<string | null>(null);
  const [paused, setPaused] = useState(true);
  const [musicManager, setMusicManager] = useState<MusicManager | null>(null);
  const [songs, setSongs] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>("spectrum");
  const [eq, setEqState] = useState<EqSettings>({ bass: 0, mid: 0, treble: 0 });
  const [favoriteSongs, setFavoriteSongs] = useState<QueueItem[]>([]);
  const [radioActive, setRadioActive] = useState(false);
  const radioActiveRef = useRef(false);
  const radioRefillingRef = useRef(false);

  const [gradientColors, setGradientColors] = useState<[string, string, string]>(() =>
    generatePaletteFromSeed(DEFAULT_QUERY)
  );

  useEffect(() => {
    if (globalThis.window !== undefined) {
      const savedFavs =
        localStorage.getItem(FAVORITES_KEY) ??
        localStorage.getItem(LEGACY_FAVORITES_KEY);
      if (savedFavs) {
        try {
          const rawFavorites: unknown = JSON.parse(savedFavs);
          const parsed = favoritesSchema.safeParse(rawFavorites);
          if (parsed.success) setFavoriteSongs(parsed.data);
        } catch {
          // ignore corrupted local favorites
        }
      }
      const savedMode =
        localStorage.getItem(VISUALIZER_KEY) ??
        localStorage.getItem(LEGACY_VISUALIZER_KEY);
      if (isVisualizerMode(savedMode)) {
        setVisualizerMode(savedMode);
      }
    }
  }, []);

  useEffect(() => {
    const manager = createMusicManager({
      onStateChange: () => {
        setPaused(manager.isPaused());
      },
      onTimeUpdate: (currentTime, duration) => {
        if (timeLabelRef.current) {
          timeLabelRef.current.innerText = formatSeconds(currentTime);
        }
        const percent = (currentTime / duration) * 100;
        timelineRef.current?.(percent);
        overlayTimelineRef.current?.(percent);
      },
      onNext: (song) => {
        setCurrentSongId(song?.id ?? null);
        updateMediaSessionMetadata(song);
      },
    });

    setupMediaSession(manager);
    const shortcut = createShortcutManager({ musicManager: manager });
    shortcut.bind();
    setMusicManager(manager);

    let cancelled = false;
    searchSongs(DEFAULT_QUERY, 20)
      .then((results) => {
        if (cancelled) return;
        manager.queueManager.setSongs(results);
        manager.queueManager.setIndex(results[0]?.id ?? "");
        setSongs(results);
        updateMediaSessionMetadata(results[0]);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Initial song fetch failed:", err);
        setError("Failed to load songs. Please try searching for a track.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      shortcut.destroy();
      manager.destroy();
    };
  }, []);

  const currentSong = musicManager?.queueManager.songs.find(
    (song) => song.id === currentSongId,
  );

  useEffect(() => {
    if (!currentSong) return;
    let cancelled = false;
    const coverUrl = getLastImageUrl(currentSong.image);
    extractColorsFromSong(
      coverUrl,
      currentSong.id || currentSong.name,
    ).then((colors) => {
      if (!cancelled) setGradientColors(colors);
    });
    return () => {
      cancelled = true;
    };
  }, [currentSong]);

  const handleSetEq = (newEq: EqSettings) => {
    setEqState(newEq);
    musicManager?.setEq(newEq.bass, newEq.mid, newEq.treble);
  };

  const handleSetVisualizerMode = (mode: VisualizerMode) => {
    setVisualizerMode(mode);
    if (globalThis.window !== undefined) {
      localStorage.setItem(VISUALIZER_KEY, mode);
    }
  };

  useEffect(() => {
    if (globalThis.window !== undefined) {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteSongs));
    }
  }, [favoriteSongs]);

  const toggleFavorite = (song: QueueItem) => {
    setFavoriteSongs((prev) => {
      const exists = prev.some((s) => s.id === song.id);
      return exists
        ? prev.filter((s) => s.id !== song.id)
        : [...prev, song];
    });
  };

  const isFavorite = (songId: string) => favoriteSongs.some((s) => s.id === songId);

  const startRadio = async (song: QueueItem) => {
    if (!musicManager) return;

    radioActiveRef.current = true;
    setRadioActive(true);

    try {
      const suggestions = await getSongSuggestions(song.id, 20);

      if (!radioActiveRef.current) return;

      const queue = [song, ...suggestions.filter((item) => item.id !== song.id)];
      musicManager.queueManager.setSongs(queue);
      setSongs(queue);
      musicManager.queueManager.setIndex(song.id);
      void musicManager.play().catch(() => {});
    } catch (error) {
      console.error("Failed to start radio:", error);
      radioActiveRef.current = false;
      setRadioActive(false);
    }
  };

  const stopRadio = () => {
    radioActiveRef.current = false;
    setRadioActive(false);
  };

  useEffect(() => {
    if (!radioActiveRef.current || !musicManager || radioRefillingRef.current) return;
    if (!currentSong) return;

    const pending = musicManager.queueManager.getPendingSongs().length;
    if (pending >= 5) return;

    radioRefillingRef.current = true;
    getSongSuggestions(currentSong.id, 20)
      .then((suggestions) => {
        if (!radioActiveRef.current || !musicManager) return;

        const existingIds = new Set(musicManager.queueManager.songs.map((s) => s.id));
        const fresh = suggestions.filter((s) => !existingIds.has(s.id));
        if (fresh.length === 0) return;

        const nextQueue = [...musicManager.queueManager.songs, ...fresh];
        musicManager.queueManager.setSongs(nextQueue);
        setSongs(nextQueue);
      })
      .catch((error) => {
        console.error("Failed to refill radio:", error);
      })
      .finally(() => {
        radioRefillingRef.current = false;
      });
  }, [currentSong, musicManager]);

  const handleCanvasClick = (e: MouseEvent) => {
    if (!musicManager || e.button !== 0) return;

    const target = e.target;
    if (!(target instanceof Element)) return;
    const isInteractive = target.closest(
      "button, input, a, [role='dialog'], [data-radix-popper-content-wrapper], .cursor-pointer, .lyrics-panel"
    );

    if (isInteractive) return;

    if (musicManager.isPaused()) void musicManager.play();
    else musicManager.pause();
    e.preventDefault();
  };

  return {
    timelineRef,
    overlayTimelineRef,
    timeLabelRef,
    paused,
    musicManager,
    songs,
    setSongs,
    loading,
    error,
    currentSong,
    visualizerMode,
    setVisualizerMode: handleSetVisualizerMode,
    eq,
    setEq: handleSetEq,
    favoriteSongs,
    toggleFavorite,
    isFavorite,
    radioActive,
    startRadio,
    stopRadio,
    gradientColors,
    handleCanvasClick,
  };
}
