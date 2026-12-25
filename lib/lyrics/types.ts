export type LyricsTier = "word" | "line" | "plain";

export type LyricWord = {
  text: string;
  startMs: number;
  endMs: number;
  /** true when timing was estimated from a line-synced source */
  estimated?: boolean;
};

export type LyricLine = {
  id: string;
  text: string;
  startMs: number;
  endMs: number;
  words: LyricWord[];
  /** duet: lines sung by the non-primary singer align to the end */
  oppositeTurn?: boolean;
  /** smaller background-vocal line shown under the main line */
  backgroundText?: string;
};

export type SyncedLyrics = {
  tier: LyricsTier;
  lines: LyricLine[];
  /** human readable attribution, shown in the footer */
  source: string;
  songwriters?: string;
};

export type LyricsResult = SyncedLyrics | null;

export type LyricsQuerySong = {
  id: string;
  name: string;
  duration: number;
  hasLyrics: boolean;
  lyricsId: string | null;
  artists: string[];
};
