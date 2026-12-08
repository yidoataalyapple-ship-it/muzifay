const DAY_MS = 24 * 60 * 60 * 1000;

export const MIX_GRADIENTS = {
  daily: ['#6D28D9', '#EC4899'],
  mood: ['#0F766E', '#22D3EE'],
  favorites: ['#C2410C', '#FB7185'],
  discovery: ['#1D4ED8', '#8B5CF6'],
};

const hashText = (value) => {
  let hash = 2166136261;
  const text = String(value);
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
};

const clampLimit = (limit) => Math.min(30, Math.max(1, Number(limit) || 8));
const normalize = (value) => String(value || '').trim().toLocaleLowerCase('tr-TR');

const getDayKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTimeProfile = (date) => {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) {
    return { title: 'Sabah Enerjisi', subtitle: 'Güne yumuşak bir başlangıç', icon: 'sunny', genres: ['jazz', 'classical', 'pop'] };
  }
  if (hour >= 11 && hour < 17) {
    return { title: 'Günün Ritmi', subtitle: 'Tempoyu koru, akışta kal', icon: 'partly-sunny', genres: ['pop', 'rock', 'electronic'] };
  }
  if (hour >= 17 && hour < 22) {
    return { title: 'Akşam Üstü', subtitle: 'Günün yorgunluğunu geride bırak', icon: 'sunset', genres: ['pop', 'electronic', 'rock'] };
  }
  return { title: 'Gece Frekansı', subtitle: 'Şehir uyurken sana özel', icon: 'moon', genres: ['electronic', 'jazz', 'classical'] };
};

const scoreSong = (song, { liked, recent, stats, profile, dayKey }) => {
  const songStats = stats?.songs?.[String(song.id)] || {};
  const genre = normalize(song.genre);
  const genreIndex = profile.genres.indexOf(genre);
  const timeAffinity = genreIndex < 0 ? 0 : (profile.genres.length - genreIndex) * 2.4;
  const likedBoost = liked.has(song.id) ? 4 : 0;
  const historyBoost = Math.min(5, (Number(songStats.plays) || 0) * 0.7);
  const freshBoost = recent.has(song.id) ? -1.5 : 1.2;
  const dailyVariation = hashText(`${dayKey}:${song.id}`) * 2;
  return timeAffinity + likedBoost + historyBoost + freshBoost + dailyVariation;
};

const uniqueSongs = (songs) => {
  const seen = new Set();
  return (Array.isArray(songs) ? songs : []).filter((song) => {
    if (!song?.id || !song?.url || seen.has(song.id)) {return false;}
    seen.add(song.id);
    return true;
  });
};

const takeRanked = (songs, score, limit) => songs
  .map((song, index) => ({ song, index, score: score(song) }))
  .sort((a, b) => b.score - a.score || a.index - b.index)
  .slice(0, limit)
  .map((item) => item.song);

export const buildSmartMixes = ({
  songs = [],
  likedSongs = [],
  recentSongs = [],
  listeningStats = null,
  now = new Date(),
  limit = 8,
} = {}) => {
  const catalog = uniqueSongs(songs);
  if (!catalog.length) {return [];}
  const safeNow = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const dayKey = getDayKey(safeNow);
  const profile = getTimeProfile(safeNow);
  const liked = new Set(likedSongs.map((song) => song.id));
  const recent = new Set(recentSongs.map((song) => song.id));
  const size = clampLimit(limit);

  const dailySongs = takeRanked(catalog, (song) => scoreSong(song, {
    liked, recent, stats: listeningStats, profile, dayKey,
  }), size);

  const favoriteSongs = takeRanked(catalog, (song) => {
    const entry = listeningStats?.songs?.[String(song.id)] || {};
    const recentIndex = recentSongs.findIndex((item) => item.id === song.id);
    return (liked.has(song.id) ? 100 : 0)
      + Math.min(60, (Number(entry.plays) || 0) * 8)
      + Math.min(30, (Number(entry.seconds) || 0) / 180)
      + (recentIndex >= 0 ? Math.max(0, 18 - recentIndex) : 0)
      + hashText(`favorites:${song.id}`);
  }, size);

  const artistAffinity = new Map();
  const genreAffinity = new Map();
  Object.entries(listeningStats?.artists || {}).forEach(([name, entry]) => {
    artistAffinity.set(normalize(name), (Number(entry?.plays) || 0) * 3 + (Number(entry?.seconds) || 0) / 120);
  });
  Object.entries(listeningStats?.genres || {}).forEach(([name, entry]) => {
    genreAffinity.set(normalize(name), (Number(entry?.plays) || 0) * 2 + (Number(entry?.seconds) || 0) / 180);
  });
  likedSongs.forEach((song) => {
    artistAffinity.set(normalize(song.artist), (artistAffinity.get(normalize(song.artist)) || 0) + 8);
    genreAffinity.set(normalize(song.genre), (genreAffinity.get(normalize(song.genre)) || 0) + 5);
  });

  const discoverySongs = takeRanked(catalog, (song) => {
    const discoveryBoost = recent.has(song.id) ? -25 : 20;
    const likedPenalty = liked.has(song.id) ? -15 : 0;
    return discoveryBoost + likedPenalty
      + (artistAffinity.get(normalize(song.artist)) || 0)
      + (genreAffinity.get(normalize(song.genre)) || 0)
      + hashText(`${dayKey}:discovery:${song.id}`) * 3;
  }, size);

  return [
    {
      id: 'daily',
      title: 'Günün Karışımı',
      subtitle: 'Beğenilerin ve bugünkü ritmin',
      icon: 'sparkles',
      gradient: MIX_GRADIENTS.daily,
      songs: dailySongs,
    },
    {
      id: 'mood',
      title: profile.title,
      subtitle: profile.subtitle,
      icon: profile.icon,
      gradient: MIX_GRADIENTS.mood,
      songs: takeRanked(catalog, (song) => {
        const genreIndex = profile.genres.indexOf(normalize(song.genre));
        return (genreIndex < 0 ? 0 : 20 - genreIndex * 4)
          + hashText(`${dayKey}:mood:${song.id}`) * 5;
      }, size),
    },
    {
      id: 'favorites',
      title: 'Sendeki İzler',
      subtitle: 'En çok dinlediklerin ve beğenilerin',
      icon: 'heart',
      gradient: MIX_GRADIENTS.favorites,
      songs: favoriteSongs,
    },
    {
      id: 'discovery',
      title: 'Keşif Radarı',
      subtitle: 'Zevkine yakın, henüz keşfetmediklerin',
      icon: 'compass',
      gradient: MIX_GRADIENTS.discovery,
      songs: discoverySongs,
    },
  ].filter((mix) => mix.songs.length);
};

export const getMixDuration = (songs = []) => {
  const seconds = songs.reduce((total, song) => total + Math.max(0, Number(song.duration) || 0), 0);
  const minutes = Math.round(seconds / 60);
  return minutes > 0 ? `${minutes} dk` : 'Süre seçime göre';
};

export const getSmartMixDayKey = (now = new Date()) => getDayKey(now);
export const getSmartMixTimestamp = (now = new Date()) => Math.floor(now.getTime() / DAY_MS);
