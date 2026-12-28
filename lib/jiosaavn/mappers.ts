import forge from "node-forge";
import { decodeHtmlEntities } from "@/lib/utils";
import { rawArtistBioSchema } from "@/lib/jiosaavn/schemas";
import {
  type Artist,
  type ArtistDetail,
  type ImageLink,
  type PlaylistCatalogItem,
  type PlaylistDetail,
  type RawArtist,
  type RawArtistPageDetails,
  type RawPlaylistCatalogItem,
  type RawPlaylistDetails,
  type RawSong,
  type Song,
} from "@/lib/jiosaavn/types";

const toNumber = (value: string): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toNullableNumber = (value: string): number | null => {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const createDownloadLinks = (encryptedMediaUrl: string): ImageLink[] => {
  if (!encryptedMediaUrl) return [];

  const qualities = [
    { id: "_12", bitrate: "12kbps" },
    { id: "_48", bitrate: "48kbps" },
    { id: "_96", bitrate: "96kbps" },
    { id: "_160", bitrate: "160kbps" },
    { id: "_320", bitrate: "320kbps" },
  ];

  const key = "38346591";
  const iv = "00000000";

  const encrypted = forge.util.decode64(encryptedMediaUrl);
  const decipher = forge.cipher.createDecipher(
    "DES-ECB",
    forge.util.createBuffer(key),
  );
  decipher.start({ iv: forge.util.createBuffer(iv) });
  decipher.update(forge.util.createBuffer(encrypted));
  decipher.finish();
  const decryptedLink = decipher.output.getBytes();

  return qualities.map((quality) => ({
    quality: quality.bitrate,
    url: decryptedLink.replace("_96", quality.id),
  }));
};

const createImageLinks = (link: string): ImageLink[] => {
  if (!link) return [];

  const qualities = ["50x50", "150x150", "500x500"];
  const qualityRegex = /150x150|50x50/;
  const protocolRegex = /^http:\/\//;

  return qualities.map((quality) => ({
    quality,
    url: link.replace(qualityRegex, quality).replace(protocolRegex, "https://"),
  }));
};

const createArtistMapPayload = (artist: RawArtist): Artist => ({
  id: artist.id,
  name: decodeHtmlEntities(artist.name),
  role: artist.role,
  image: createImageLinks(artist.image),
  type: "artist",
  url: artist.perma_url,
});

const createAlbumLabel = (text: string): string => decodeHtmlEntities(text);

const createSongPayload = (song: RawSong): Song => ({
  id: song.id,
  name: decodeHtmlEntities(song.title),
  type: "song",
  year: song.year,
  releaseDate: song.more_info.release_date,
  duration: toNumber(song.more_info.duration),
  label: createAlbumLabel(song.more_info.label),
  explicitContent: song.explicit_content === "1",
  playCount: toNumber(song.play_count),
  language: song.language,
  hasLyrics: song.more_info.has_lyrics === "true",
  lyricsId:
    song.more_info.lyrics_id ||
    (song.more_info.has_lyrics === "true" ? song.id : null),
  url: song.perma_url,
  copyright: createAlbumLabel(song.more_info.copyright_text),
  album: {
    id: song.more_info.album_id,
    name: createAlbumLabel(song.more_info.album),
    url: song.more_info.album_url,
  },
  artists: {
    primary: song.more_info.artistMap.primary_artists.map(
      createArtistMapPayload,
    ),
    featured: song.more_info.artistMap.featured_artists.map(
      createArtistMapPayload,
    ),
    all: song.more_info.artistMap.artists.map(createArtistMapPayload),
  },
  image: createImageLinks(song.image),
  downloadUrl: createDownloadLinks(song.more_info.encrypted_media_url),
});

const createSearchPlaylistPayload = (
  playlist: RawPlaylistCatalogItem,
): PlaylistCatalogItem => ({
  id: playlist.id,
  name: decodeHtmlEntities(playlist.title),
  type: playlist.type,
  image: createImageLinks(playlist.image),
  url: playlist.perma_url,
  songCount: toNumber(playlist.more_info.song_count),
  language: playlist.more_info.language,
  explicitContent: playlist.explicit_content === "1",
});

const createPlaylistPayload = (
  playlist: RawPlaylistDetails,
  limit: number,
): PlaylistDetail => ({
  id: playlist.id,
  name: decodeHtmlEntities(playlist.title),
  description: decodeHtmlEntities(playlist.header_desc),
  year: toNullableNumber(playlist.year),
  type: playlist.type,
  playCount: toNullableNumber(playlist.play_count),
  language: playlist.language,
  explicitContent: playlist.explicit_content === "1",
  songCount: toNumber(playlist.list_count),
  url: playlist.perma_url,
  image: createImageLinks(playlist.image),
  songs: playlist.list.slice(0, limit).map(createSongPayload),
  artists: playlist.more_info.artists.map(createArtistMapPayload),
});

const createArtistDescription = (bio: string): string | null => {
  if (!bio) return null;
  try {
    const parsed = rawArtistBioSchema.safeParse(JSON.parse(bio));
    if (!parsed.success) return null;
    return decodeHtmlEntities(
      [...parsed.data]
        .sort((a, b) => a.sequence - b.sequence)
        .map((entry) => entry.text)
        .join(" "),
    );
  } catch {
    return null;
  }
};

const createArtistDetailPayload = (
  artist: RawArtistPageDetails,
): ArtistDetail => ({
  id: artist.artistId,
  name: decodeHtmlEntities(artist.name),
  image: createImageLinks(artist.image),
  followerCount: artist.follower_count,
  dominentLanguage: artist.dominantLanguage,
  description: createArtistDescription(artist.bio),
  topSongs: artist.topSongs.map(createSongPayload),
});

export {
  createArtistDetailPayload,
  createArtistMapPayload,
  createDownloadLinks,
  createImageLinks,
  createPlaylistPayload,
  createSearchPlaylistPayload,
  createSongPayload,
};
