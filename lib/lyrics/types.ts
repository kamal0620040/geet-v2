export type LyricWord = {
  text: string;
  startMs: number;
  endMs: number;
  /** true when timing was estimated from a line-synced source */
  estimated: boolean;
};

export type TimedLyricLine = {
  id: string;
  text: string;
  startMs: number;
  endMs: number;
  words: LyricWord[];
  /** duet: lines sung by the non-primary singer align to the end */
  oppositeTurn: boolean;
  /** smaller background-vocal line, empty when absent */
  backgroundText: string;
};

export type PlainLyricLine = {
  id: string;
  text: string;
};

type LyricsAttribution = {
  /** human readable attribution, shown in the footer */
  source: string;
  /** empty when unavailable */
  songwriters: string;
};

export type WordSyncedLyrics = LyricsAttribution & {
  tier: "word";
  lines: TimedLyricLine[];
};

export type LineSyncedLyrics = LyricsAttribution & {
  tier: "line";
  lines: TimedLyricLine[];
};

export type SyncedLyrics = WordSyncedLyrics | LineSyncedLyrics;

export type PlainLyrics = LyricsAttribution & {
  tier: "plain";
  lines: PlainLyricLine[];
};

export type ResolvedLyrics = SyncedLyrics | PlainLyrics;

export type LyricsQuerySong = {
  id: string;
  name: string;
  duration: number;
  hasLyrics: boolean;
  lyricsId: string | null;
  artists: string[];
};
