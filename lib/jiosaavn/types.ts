import type {
  Artist,
  ArtistDetail,
  ImageLink,
  PlaylistArtist,
  PlaylistCatalogItem,
  PlaylistDetail,
  Song,
  SongLyrics,
} from "@/lib/schemas";

export type {
  Artist,
  ArtistDetail,
  ImageLink,
  PlaylistArtist,
  PlaylistCatalogItem,
  PlaylistDetail,
  Song,
  SongLyrics,
};

export type {
  RawArtist,
  RawArtistPageDetails,
  RawArtistSearchResponse,
  RawLyricsResponse,
  RawPlaylistCatalogItem,
  RawPlaylistDetails,
  RawPlaylistSearchResponse,
  RawSearchResponse,
  RawSong,
  RawSongMoreInfo,
  RawSuggestionsResponse,
} from "@/lib/jiosaavn/schemas";

export interface JiosaavnSearchArgs {
  query: string;
  page: number;
  limit: number;
}

export interface JiosaavnSearchResult {
  total: number;
  start: number;
  results: Song[];
}
