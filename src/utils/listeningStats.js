// Dinleme istatistikleri: salt veri işlemleri (test edilebilir, bağımsız).

export const STATS_VERSION = 2;

const createHourly = () => Array.from({ length: 24 }, () => ({ seconds: 0, plays: 0 }));
const safeNumber = (value) => Math.max(0, Number(value) || 0);
const safeDate = (value) => {
  const date = value instanceof Date ? value : new Date(value || Date.now());
  return Number.isNaN(date.getTime()) ? new Date() : date;
};

export const getLocalDateKey = (value = new Date()) => {
  const date = safeDate(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const dateFromKey = (key) => {
  const [year, month, day] = String(key).split('-').map(Number);
  return new Date(year, month - 1, day);
};

const shiftDateKey = (key, amount) => {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + amount);
  return getLocalDateKey(date);
};

const normalizeEntry = (entry) => ({
  seconds: safeNumber(entry?.seconds ?? entry),
  plays: safeNumber(entry?.plays),
});

export const emptyStats = () => ({
  version: STATS_VERSION,
  totalSeconds: 0,
  totalPlays: 0,
  songs: {},
  artists: {},
  genres: {},
  daily: {},
  hourly: createHourly(),
  updatedAt: null,
});

export const normalizeStats = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {return emptyStats();}
  const stats = emptyStats();
  stats.totalSeconds = safeNumber(raw.totalSeconds);
  stats.totalPlays = safeNumber(raw.totalPlays);
  stats.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;

  if (raw.songs && typeof raw.songs === 'object') {
    Object.entries(raw.songs).forEach(([id, entry]) => {
      if (!entry || typeof entry !== 'object') {return;}
      stats.songs[id] = {
        title: String(entry.title || 'Bilinmeyen Parça'),
        artist: String(entry.artist || 'Bilinmeyen Sanatçı'),
        genre: String(entry.genre || ''),
        cover: typeof entry.cover === 'string' ? entry.cover : null,
        plays: safeNumber(entry.plays),
        seconds: safeNumber(entry.seconds),
        firstPlayedAt: typeof entry.firstPlayedAt === 'string' ? entry.firstPlayedAt : null,
        lastPlayedAt: typeof entry.lastPlayedAt === 'string' ? entry.lastPlayedAt : null,
      };
    });
  }

  ['artists', 'genres'].forEach((group) => {
    if (!raw[group] || typeof raw[group] !== 'object') {return;}
    Object.entries(raw[group]).forEach(([name, entry]) => {
      const normalized = normalizeEntry(entry);
      if (normalized.seconds > 0 || normalized.plays > 0) {stats[group][name] = normalized;}
    });
  });

  if (raw.daily && typeof raw.daily === 'object' && !Array.isArray(raw.daily)) {
    Object.entries(raw.daily).forEach(([date, entry]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {return;}
      const normalized = normalizeEntry(entry);
      if (normalized.seconds > 0 || normalized.plays > 0) {stats.daily[date] = normalized;}
    });
  }

  for (let hour = 0; hour < 24; hour += 1) {
    const entry = Array.isArray(raw.hourly) ? raw.hourly[hour] : raw.hourly?.[hour];
    if (entry) {stats.hourly[hour] = normalizeEntry(entry);}
  }
  return stats;
};

const addActivity = (stats, date, plays, seconds) => {
  const key = getLocalDateKey(date);
  const hour = date.getHours();
  const daily = stats.daily[key] || { seconds: 0, plays: 0 };
  daily.plays += plays;
  daily.seconds += seconds;
  stats.daily[key] = daily;
  stats.hourly[hour].plays += plays;
  stats.hourly[hour].seconds += seconds;
};

const ensureSongEntry = (stats, song) => {
  const id = String(song.id);
  const existing = stats.songs[id] || {
    title: song.title || 'Bilinmeyen Parça',
    artist: song.artist || 'Bilinmeyen Sanatçı',
    genre: String(song.genre || ''),
    cover: song.cover || null,
    plays: 0,
    seconds: 0,
    firstPlayedAt: null,
    lastPlayedAt: null,
  };
  existing.title = song.title || existing.title;
  existing.artist = song.artist || existing.artist;
  existing.genre = String(song.genre || existing.genre || '');
  existing.cover = song.cover || existing.cover || null;
  stats.songs[id] = existing;
  return existing;
};

export const recordSongPlay = (stats, song, playedSeconds = 0, at = new Date()) => {
  if (!song?.id) {return stats;}
  const next = normalizeStats(stats);
  const now = safeDate(at);
  const existing = ensureSongEntry(next, song);
  const seconds = safeNumber(playedSeconds);

  existing.plays += 1;
  existing.seconds += seconds;
  existing.firstPlayedAt = existing.firstPlayedAt || now.toISOString();
  existing.lastPlayedAt = now.toISOString();
  next.totalPlays += 1;
  next.totalSeconds += seconds;
  addActivity(next, now, 1, seconds);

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
  next.updatedAt = now.toISOString();
  return next;
};

// Parça başında çalma sayıldıysa doğal bitişte veya ara geçişte yalnızca süre ekler.
export const addListeningSeconds = (stats, song, playedSeconds = 0, at = new Date()) => {
  if (!song?.id) {return stats;}
  const next = normalizeStats(stats);
  const now = safeDate(at);
  const existing = ensureSongEntry(next, song);
  const seconds = safeNumber(playedSeconds);

  existing.seconds += seconds;
  existing.firstPlayedAt = existing.firstPlayedAt || now.toISOString();
  existing.lastPlayedAt = now.toISOString();
  next.totalSeconds += seconds;
  addActivity(next, now, 0, seconds);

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
  next.updatedAt = now.toISOString();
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

const sumPeriod = (days) => days.reduce((result, day) => ({
  seconds: result.seconds + day.seconds,
  plays: result.plays + day.plays,
}), { seconds: 0, plays: 0 });

const getPeriod = (daily, endKey, days) => {
  const end = dateFromKey(endKey);
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(end);
    date.setDate(end.getDate() - (days - index - 1));
    const key = getLocalDateKey(date);
    return { key, date, ...(daily[key] || { seconds: 0, plays: 0 }) };
  });
};

const getStreaks = (daily, todayKey) => {
  const activeKeys = Object.keys(daily).filter((key) => daily[key].plays > 0).sort();
  let bestStreak = 0;
  let runningStreak = 0;
  let previousKey = null;
  activeKeys.forEach((key) => {
    runningStreak = previousKey && shiftDateKey(previousKey, 1) === key ? runningStreak + 1 : 1;
    bestStreak = Math.max(bestStreak, runningStreak);
    previousKey = key;
  });

  const yesterdayKey = shiftDateKey(todayKey, -1);
  let cursor = daily[todayKey]?.plays > 0 ? todayKey : yesterdayKey;
  let currentStreak = 0;
  while (daily[cursor]?.plays > 0) {
    currentStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return { currentStreak, bestStreak };
};

const getPersonality = (stats, peakHour, topGenre) => {
  if (!stats.totalPlays) {
    return { title: 'Keşfe Hazır', description: 'İlk parçanı çal; dinleme kimliğin burada şekillensin.', icon: 'planet-outline' };
  }
  if (peakHour !== null && (peakHour >= 23 || peakHour < 5)) {
    return { title: 'Gece Kuşu', description: 'En güçlü dinleme anların gecenin sessizliğinde.', icon: 'moon-outline' };
  }
  const personalities = {
    electronic: ['Frekans Avcısı', 'Elektronik ritimler senin ana frekansın.', 'pulse-outline'],
    jazz: ['Ritim Koleksiyoncusu', 'Doğaçlama ve ince detaylar senin alanın.', 'musical-notes-outline'],
    classical: ['Zamansız Ruh', 'Klasik eserler dinleme kimliğinin merkezinde.', 'library-outline'],
    rock: ['Sahne Enerjisi', 'Gitarların ve yüksek enerjinin peşindesin.', 'flash-outline'],
    pop: ['Akış Kurdu', 'Aklında kalan melodileri bulmakta usta sayılırsın.', 'radio-outline'],
    yerel: ['Arşiv Kurucusu', 'Kendi koleksiyonunu kuran gerçek bir dinleyicisin.', 'folder-open-outline'],
  };
  const [title, description, icon] = personalities[String(topGenre || '').toLocaleLowerCase('tr-TR')]
    || ['Serbest Keşif', 'Türler arasında gezinmek senin dinleme imzan.', 'compass-outline'];
  return { title, description, icon };
};

export const getListeningInsights = (rawStats, now = new Date()) => {
  const stats = normalizeStats(rawStats);
  const todayKey = getLocalDateKey(now);
  const week = getPeriod(stats.daily, todayKey, 7);
  const previousWeek = getPeriod(stats.daily, shiftDateKey(todayKey, -7), 7);
  const weekTotals = sumPeriod(week);
  const previousTotals = sumPeriod(previousWeek);
  const weekChangePercent = previousTotals.seconds > 0
    ? Math.round(((weekTotals.seconds - previousTotals.seconds) / previousTotals.seconds) * 100)
    : (weekTotals.seconds > 0 ? 100 : 0);
  const { currentStreak, bestStreak } = getStreaks(stats.daily, todayKey);
  const peakHourEntry = stats.hourly
    .map((entry, hour) => ({ hour, ...entry }))
    .filter((entry) => entry.seconds > 0 || entry.plays > 0)
    .sort((a, b) => b.seconds - a.seconds || b.plays - a.plays)[0];
  const peakHour = peakHourEntry?.hour ?? null;
  const topGenres = getTopGenres(stats, 5);
  const genreSeconds = topGenres.reduce((total, genre) => total + genre.seconds, 0);
  const genrePlays = topGenres.reduce((total, genre) => total + genre.plays, 0);
  const genreDistribution = topGenres.map((genre) => ({
    ...genre,
    percentage: genreSeconds > 0
      ? Math.round((genre.seconds / genreSeconds) * 100)
      : (genrePlays > 0 ? Math.round((genre.plays / genrePlays) * 100) : 0),
  }));

  return {
    week,
    weekSeconds: weekTotals.seconds,
    weekPlays: weekTotals.plays,
    previousWeekSeconds: previousTotals.seconds,
    weekChangePercent,
    currentStreak,
    bestStreak,
    activeDays: Object.values(stats.daily).filter((day) => day.plays > 0).length,
    peakHour,
    peakHourLabel: peakHour === null ? 'Henüz yok' : `${String(peakHour).padStart(2, '0')}:00–${String((peakHour + 1) % 24).padStart(2, '0')}:00`,
    genreDistribution,
    personality: getPersonality(stats, peakHour, topGenres[0]?.name),
    topSongs: getTopSongs(stats, 5),
    topArtists: getTopArtists(stats, 5),
  };
};

export const buildListeningShareText = (rawStats, now = new Date()) => {
  const stats = normalizeStats(rawStats);
  const insights = getListeningInsights(stats, now);
  const topArtist = insights.topArtists[0]?.name || 'Henüz yok';
  const topGenre = insights.genreDistribution[0]?.name || 'Henüz yok';
  return [
    `Müzifay Dinleme DNA’m: ${insights.personality.title}`,
    `Bu hafta: ${formatListeningTime(insights.weekSeconds)} · ${insights.weekPlays} parça`,
    `Dinleme serim: ${insights.currentStreak} gün`,
    `Öne çıkan sanatçı: ${topArtist}`,
    `Öne çıkan tür: ${topGenre}`,
    'Sen de kendi Dinleme DNA’nı Müzifay’da keşfet.',
  ].join('\n');
};

export const formatListeningTime = (seconds) => {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) {return `${hours} sa ${minutes} dk`;}
  if (minutes > 0) {return `${minutes} dk`;}
  return `${total} sn`;
};
