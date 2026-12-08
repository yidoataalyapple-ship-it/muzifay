import { normalizeStats } from './listeningStats.js';

export const LIBRARY_BACKUP_FORMAT = 'muzifay-library-backup';
export const LIBRARY_BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARACTERS = 5 * 1024 * 1024;

const VALID_RATES = [0.75, 1, 1.25, 1.5, 2];
const isRemoteUrl = (value) => /^https?:\/\//i.test(String(value || ''));
const cleanText = (value, fallback = '') => String(value || fallback).trim();

const sanitizeSong = (song) => {
  const remoteUrl = isRemoteUrl(song?.sourceUrl) ? song.sourceUrl : (isRemoteUrl(song?.url) ? song.url : null);
  if (!song?.id || !cleanText(song?.title) || !remoteUrl) {return null;}
  return {
    id: String(song.id),
    title: cleanText(song.title, 'Bilinmeyen Parça'),
    artist: cleanText(song.artist, 'Bilinmeyen Sanatçı'),
    album: cleanText(song.album),
    duration: Math.max(0, Number(song.duration) || 0),
    cover: isRemoteUrl(song.cover) ? song.cover : null,
    url: remoteUrl,
    sourceUrl: song.isDownload ? remoteUrl : undefined,
    genre: cleanText(song.genre),
    year: cleanText(song.year),
    isOnline: true,
  };
};

const sanitizeSongs = (songs, limit = 5000) => (Array.isArray(songs) ? songs : [])
  .slice(0, limit)
  .map(sanitizeSong)
  .filter(Boolean);

const sanitizePlaylists = (playlists) => (Array.isArray(playlists) ? playlists : [])
  .slice(0, 1000)
  .filter((playlist) => playlist?.id && cleanText(playlist?.title))
  .map((playlist) => ({
    id: String(playlist.id),
    title: cleanText(playlist.title).slice(0, 100),
    songs: sanitizeSongs(playlist.songs),
    createdAt: typeof playlist.createdAt === 'string' ? playlist.createdAt : new Date().toISOString(),
    cover: isRemoteUrl(playlist.cover) ? playlist.cover : null,
  }));

const sanitizePreferences = (preferences) => ({
  shuffleMode: Boolean(preferences?.shuffleMode),
  repeatMode: ['none', 'all', 'one'].includes(preferences?.repeatMode) ? preferences.repeatMode : 'none',
  playbackRate: VALID_RATES.includes(preferences?.playbackRate) ? preferences.playbackRate : 1,
});

const sanitizeStats = (stats) => {
  if (!stats || typeof stats !== 'object') {return null;}
  const normalized = normalizeStats(stats);
  Object.values(normalized.songs).forEach((song) => {
    if (!isRemoteUrl(song.cover)) {song.cover = null;}
  });
  return normalized;
};

export const buildLibraryBackup = ({
  likedSongs = [],
  recentSongs = [],
  playlists = [],
  listeningStats = null,
  playbackPreferences = {},
} = {}) => JSON.stringify({
  format: LIBRARY_BACKUP_FORMAT,
  version: LIBRARY_BACKUP_VERSION,
  exportedAt: new Date().toISOString(),
  likedSongs: [...new Set((Array.isArray(likedSongs) ? likedSongs : []).map(String))].slice(0, 5000),
  recentSongs: sanitizeSongs(recentSongs, 100),
  playlists: sanitizePlaylists(playlists),
  listeningStats: sanitizeStats(listeningStats),
  playbackPreferences: sanitizePreferences(playbackPreferences),
}, null, 2);

export const parseLibraryBackup = (text) => {
  if (typeof text !== 'string' || !text.trim()) {throw new Error('Yedek dosyası boş.');}
  if (text.length > MAX_BACKUP_CHARACTERS) {throw new Error('Yedek dosyası 5 MB sınırını aşıyor.');}
  let data;
  try {data = JSON.parse(text);} catch {throw new Error('Dosya geçerli bir JSON yedeği değil.');}
  if (data?.format !== LIBRARY_BACKUP_FORMAT || data?.version !== LIBRARY_BACKUP_VERSION) {
    throw new Error('Bu dosya desteklenen bir Müzifay kitaplık yedeği değil.');
  }
  return {
    likedSongs: [...new Set((Array.isArray(data.likedSongs) ? data.likedSongs : [])
      .filter((id) => typeof id === 'string' || typeof id === 'number')
      .map(String))].slice(0, 5000),
    recentSongs: sanitizeSongs(data.recentSongs, 100),
    playlists: sanitizePlaylists(data.playlists),
    listeningStats: sanitizeStats(data.listeningStats),
    playbackPreferences: sanitizePreferences(data.playbackPreferences),
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null,
  };
};

const uniqueById = (songs, limit = 5000) => {
  const map = new Map();
  [...songs].forEach((song) => {if (song?.id && !map.has(song.id)) {map.set(song.id, song);}});
  return [...map.values()].slice(0, limit);
};

const newestStats = (current, imported) => {
  if (!imported) {return normalizeStats(current);}
  if (!current || !normalizeStats(current).totalPlays) {return imported;}
  const currentDate = Date.parse(current.updatedAt || '') || 0;
  const importedDate = Date.parse(imported.updatedAt || '') || 0;
  return importedDate > currentDate ? imported : normalizeStats(current);
};

export const mergeLibraryBackup = (current, imported) => {
  const currentPlaylists = sanitizePlaylists(current?.playlists);
  const importedPlaylists = sanitizePlaylists(imported?.playlists);
  const playlistMap = new Map(currentPlaylists.map((playlist) => [playlist.id, playlist]));
  let playlistsAdded = 0;
  let songsAdded = 0;

  importedPlaylists.forEach((incoming) => {
    const existing = playlistMap.get(incoming.id);
    if (!existing) {
      playlistMap.set(incoming.id, incoming);
      playlistsAdded += 1;
      songsAdded += incoming.songs.length;
      return;
    }
    const mergedSongs = uniqueById([...existing.songs, ...incoming.songs]);
    songsAdded += mergedSongs.length - existing.songs.length;
    playlistMap.set(existing.id, {
      ...existing,
      songs: mergedSongs,
      cover: existing.cover || incoming.cover || mergedSongs[0]?.cover || null,
    });
  });

  const likedSongs = [...new Set([...(current?.likedSongs || []).map(String), ...(imported?.likedSongs || [])])];
  return {
    likedSongs,
    recentSongs: uniqueById([...(current?.recentSongs || []), ...(imported?.recentSongs || [])], 30),
    playlists: [...playlistMap.values()],
    listeningStats: newestStats(current?.listeningStats, imported?.listeningStats),
    playbackPreferences: sanitizePreferences(imported?.playbackPreferences || current?.playbackPreferences),
    summary: {
      playlistsAdded,
      songsAdded,
      likedAdded: likedSongs.length - (current?.likedSongs || []).length,
      importedPlaylistCount: importedPlaylists.length,
    },
  };
};
