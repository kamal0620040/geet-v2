"use client";

import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SongSearch } from "@/components/control/song-search";
import { FavoritesList } from "@/components/control/song-list";
import { PlaylistSearch } from "@/components/control/playlist-search";
import { TimeControls } from "@/components/control/time-controls";
import { RadioControl } from "@/components/control/radio-control";
import { Equalizer } from "@/components/control/equalizer";
import { useMusicPlayer } from "@/lib/player-context";
import { m, AnimatePresence } from "framer-motion";

type MenuTab = "tracks" | "favorites" | "playlists" | "settings";

const TABS: { id: MenuTab; label: string }[] = [
  { id: "tracks", label: "Tracks" },
  { id: "favorites", label: "Favorites" },
  { id: "playlists", label: "Playlists" },
  { id: "settings", label: "Settings" },
];

export function Menu() {
  const { musicManager, favoriteSongs } = useMusicPlayer();
  const [activeTab, setActiveTab] = useState<MenuTab>("tracks");

  if (!musicManager) return null;

  return (
    <Popover>
      <PopoverTrigger
        aria-label="Menu"
        className="inline-flex items-center gap-2 text-sm font-medium p-2 -m-2 rounded-md transition-colors hover:bg-purple-200/20 focus-visible:outline-none cursor-pointer max-md:absolute max-md:top-8 max-md:right-8"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <line x1="4" x2="20" y1="12" y2="12" />
          <line x1="4" x2="20" y1="6" y2="6" />
          <line x1="4" x2="20" y1="18" y2="18" />
        </svg>
        Menu
      </PopoverTrigger>
      <PopoverContent className="w-[calc(100vw-2rem)] max-w-80 p-3 overflow-hidden">
        {/* Navigation Tabs */}
        <div className="mb-3 flex flex-row items-center justify-between gap-0.5 rounded-xl bg-purple-200/10 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-purple-100/70 ${
                activeTab === tab.id
                  ? "bg-purple-500/45 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_6px_rgba(0,0,0,0.2)]"
                  : "text-purple-200/65 hover:bg-purple-200/10 hover:text-purple-100"
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === "favorites" && favoriteSongs.length > 0 && (
                <span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-pink-500/45 px-1 text-[10px] leading-none font-bold text-pink-50 tabular-nums">
                  {favoriteSongs.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Stable content area: keeps the popover from jumping between tabs */}
        <div data-tab-panel className="min-h-[21rem]">
          <m.div
            layout
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 30,
            }}
          >
            <AnimatePresence mode="wait">
              <m.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
              >
                {activeTab === "tracks" && <SongSearch />}
                {activeTab === "favorites" && <FavoritesList />}
                {activeTab === "playlists" && <PlaylistSearch />}
                {activeTab === "settings" && <Equalizer />}
              </m.div>
            </AnimatePresence>
          </m.div>
        </div>

        {/* Persistent Bottom Time Controls */}
        <div className="border-t border-purple-200/10 pt-2 mt-3 flex justify-between items-center">
          <TimeControls />
          <RadioControl />
        </div>
      </PopoverContent>
    </Popover>
  );
}
