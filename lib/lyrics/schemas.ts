import { z } from "zod";

export const lyricWordSchema = z.object({
  text: z.string(),
  startMs: z.number(),
  endMs: z.number(),
  estimated: z.boolean(),
});

export const timedLyricLineSchema = z.object({
  id: z.string(),
  text: z.string(),
  startMs: z.number(),
  endMs: z.number(),
  words: z.array(lyricWordSchema),
  oppositeTurn: z.boolean(),
  backgroundText: z.string(),
});

export const plainLyricLineSchema = z.object({
  id: z.string(),
  text: z.string(),
});

const wordSyncedLyricsSchema = z.object({
  tier: z.literal("word"),
  lines: z.array(timedLyricLineSchema),
  source: z.string(),
  songwriters: z.string(),
});

const lineSyncedLyricsSchema = z.object({
  tier: z.literal("line"),
  lines: z.array(timedLyricLineSchema),
  source: z.string(),
  songwriters: z.string(),
});

export const syncedLyricsSchema = z.discriminatedUnion("tier", [
  wordSyncedLyricsSchema,
  lineSyncedLyricsSchema,
]);

export const lyricsSchema = z.discriminatedUnion("tier", [
  wordSyncedLyricsSchema,
  lineSyncedLyricsSchema,
  z.object({
    tier: z.literal("plain"),
    lines: z.array(plainLyricLineSchema),
    source: z.string(),
    songwriters: z.string(),
  }),
]);

export const resolveLyricsResponseSchema = z.object({
  success: z.literal(true),
  data: lyricsSchema.nullable(),
});

export const lyricsCacheEntrySchema = z.object({
  v: z.number(),
  savedAt: z.number(),
  result: lyricsSchema.nullable(),
});

export const resolveLyricsQuerySchema = z.object({
  title: z.string().trim().min(1).max(200),
  duration: z.coerce.number().finite().min(0).max(24 * 60 * 60),
  artists: z.array(z.string().trim().min(1).max(120)).max(6).default([]),
  lyricsId: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[\w-]+$/)
    .nullable()
    .default(null),
  hasLyrics: z.boolean().default(false),
});

export type ResolveLyricsQuery = z.infer<typeof resolveLyricsQuerySchema>;

const lyricsPlusSyllableSchema = z.object({
  time: z.number(),
  duration: z.number().nullable().optional(),
  text: z.string(),
});

const lyricsPlusLineSchema = z.object({
  time: z.number(),
  duration: z.number().nullable().optional(),
  text: z.string().nullable().optional(),
  syllabus: z.array(lyricsPlusSyllableSchema).nullable().optional(),
  background: z.string().nullable().optional(),
  backgroundText: z.string().nullable().optional(),
  element: z
    .object({
      singer: z.string().nullable().optional(),
      songPartIndex: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const lyricsPlusResponseSchema = z.object({
  type: z.string().nullable().optional(),
  lyrics: z.array(lyricsPlusLineSchema).nullable().optional(),
  metadata: z
    .object({
      source: z.string().nullable().optional(),
      title: z.string().nullable().optional(),
      artist: z.string().nullable().optional(),
      songWriters: z.array(z.string()).nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const lrclibTrackSchema = z.object({
  trackName: z.string().nullable().optional(),
  artistName: z.string().nullable().optional(),
  duration: z.number().nullable().optional(),
  syncedLyrics: z.string().nullable().optional(),
  plainLyrics: z.string().nullable().optional(),
});

export const lrclibSearchSchema = z.array(lrclibTrackSchema);

export type LyricsPlusResponse = z.infer<typeof lyricsPlusResponseSchema>;
export type LrclibTrack = z.infer<typeof lrclibTrackSchema>;
