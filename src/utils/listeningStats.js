// Dinleme istatistikleri: salt veri işlemleri (test edilebilir, bağımsız).

export const STATS_VERSION = 1;

export const emptyStats = () => ({
  version: STATS_VERSION,
  totalSeconds: 0,
  totalPlays: 0,
  songs: {},
  artists: {},
  genres: {},
  updatedAt: null,
});

export const normalizeStats = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {return emptyStats();}
  const stats = emptyStats();
  stats.totalSeconds = Math.max(0, Number(raw.totalSeconds) || 0);
  stats.totalPlays = Math.max(0, Number(raw.totalPlays) || 0);
  stats.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;

  if (raw.songs && typeof raw.songs === 'object') {
    Object.entries(raw.songs).forEach(([id, entry]) => {
      if (!entry || typeof entry !== 'object') {return;}
      stats.songs[id] = {
        title: String(entry.title || 'Bilinmeyen Parça'),
        artist: String(entry.artist || 'Bilinmeyen Sanatçı'),
        plays: Math.max(0, Number(entry.plays) || 0),
        seconds: Math.max(0, Number(entry.seconds) || 0),
      };
    });
  }

  if (raw.artists && typeof raw.artists === 'object') {
    Object.entries(raw.artists).forEach(([name, entry]) => {
      const seconds = Number(entry?.seconds ?? entry) || 0;
      const plays = Number(entry?.plays) || 0;
      if (seconds > 0 || plays > 0) {
        stats.artists[name] = { seconds: Math.max(0, seconds), plays: Math.max(0, plays) };
      }
    });
  }

  if (raw.genres && typeof raw.genres === 'object') {
    Object.entries(raw.genres).forEach(([name, entry]) => {
      const seconds = Number(entry?.seconds ?? entry) || 0;
      const plays = Number(entry?.plays) || 0;
      if (seconds > 0 || plays > 0) {
        stats.genres[name] = { seconds: Math.max(0, seconds), plays: Math.max(0, plays) };
      }
    });
  }

  return stats;
};

export const recordSongPlay = (stats, song, playedSeconds = 0) => {
  if (!song?.id) {return stats;}
  const next = normalizeStats(stats);
  const id = String(song.id);
  const existing = next.songs[id] || {
    title: song.title || 'Bilinmeyen Parça',
    artist: song.artist || 'Bilinmeyen Sanatçı',
    plays: 0,
    seconds: 0,
  };
  const seconds = Math.max(0, Number(playedSeconds) || 0);

  existing.plays += 1;
  existing.seconds += seconds;
  next.songs[id] = existing;
  next.totalPlays += 1;
  next.totalSeconds += seconds;

  if (existing.artist) {
    const artist = next.artists[existing.artist] || { seconds: 0, plays: 0 };
    artist.plays += 1;
    artist.seconds += seconds;
    next.artists[existing.artist] = artist;
  }

  const genre = String(song.genre || '').trim();
  if (genre) {
    const genreEntry = next.genres[genre] || { seconds: 0, plays: 0 };
    genreEntry.plays += 1;
    genreEntry.seconds += seconds;
    next.genres[genre] = genreEntry;
  }
  next.updatedAt = new Date().toISOString();
  return next;
};

// Parça zaten 'çalındı' olarak kayıtlıyken (başlangıç kaydı) yalnızca süre ekler;
// çalma sayısını artırmaz. Doğal bitiş veya ara geçişlerde çift sayımı önler.
export const addListeningSeconds = (stats, song, playedSeconds = 0) => {
  if (!song?.id) {return stats;}
  const next = normalizeStats(stats);
  const id = String(song.id);
  const existing = next.songs[id] || {
    title: song.title || 'Bilinmeyen Parça',
    artist: song.artist || 'Bilinmeyen Sanatçı',
    plays: 0,
    seconds: 0,
  };
  const seconds = Math.max(0, Number(playedSeconds) || 0);

  existing.seconds += seconds;
  next.songs[id] = existing;
  next.totalSeconds += seconds;

  if (existing.artist) {
    const artist = next.artists[existing.artist] || { seconds: 0, plays: 0 };
    artist.seconds += seconds;
    next.artists[existing.artist] = artist;
  }

  const genre = String(song.genre || '').trim();
  if (genre) {
    const genreEntry = next.genres[genre] || { seconds: 0, plays: 0 };
    genreEntry.seconds += seconds;
    next.genres[genre] = genreEntry;
  }
  next.updatedAt = new Date().toISOString();
  return next;
};

export const getTopSongs = (stats, limit = 5) => (
  Object.entries(normalizeStats(stats).songs)
    .map(([id, entry]) => ({ id, ...entry }))
    .sort((a, b) => (b.seconds - a.seconds) || (b.plays - a.plays))
    .slice(0, Math.max(1, limit))
);

export const getTopArtists = (stats, limit = 5) => (
  Object.entries(normalizeStats(stats).artists)
    .map(([name, entry]) => ({ name, ...entry }))
    .sort((a, b) => (b.seconds - a.seconds) || (b.plays - a.plays))
    .slice(0, Math.max(1, limit))
);

export const getTopGenres = (stats, limit = 5) => (
  Object.entries(normalizeStats(stats).genres)
    .map(([name, entry]) => ({ name, ...entry }))
    .sort((a, b) => (b.seconds - a.seconds) || (b.plays - a.plays))
    .slice(0, Math.max(1, limit))
);

export const formatListeningTime = (seconds) => {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) {return `${hours} sa ${minutes} dk`;}
  if (minutes > 0) {return `${minutes} dk`;}
  return `${total} sn`;
};
