export const PLAYBACK_SESSION_VERSION = 1;
export const PLAYBACK_SESSION_SAVE_INTERVAL_MS = 5000;

const MAX_QUEUE_LENGTH = 500;

const normalizeSong = (song) => {
  if (!song || typeof song !== 'object' || Array.isArray(song)) {return null;}
  if (song.id === null || song.id === undefined || String(song.id).trim() === '') {return null;}
  if (typeof song.url !== 'string' || !song.url.trim()) {return null;}

  try {
    const cloned = JSON.parse(JSON.stringify(song));
    return { ...cloned, url: song.url.trim() };
  } catch {
    return null;
  }
};

const normalizeSeconds = (value) => (
  Number.isFinite(value) ? Math.max(0, value) : 0
);

const normalizeSession = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {return null;}
  const currentSong = normalizeSong(value.currentSong);
  if (!currentSong) {return null;}

  const sourceQueue = Array.isArray(value.queue) ? value.queue.slice(0, MAX_QUEUE_LENGTH) : [];
  const queue = sourceQueue.map(normalizeSong).filter(Boolean);
  const requestedIndex = Number.isInteger(value.queueIndex) ? value.queueIndex : -1;
  let queueIndex = requestedIndex >= 0 && queue[requestedIndex]?.id === currentSong.id
    ? requestedIndex
    : queue.findIndex((song) => song.id === currentSong.id);

  if (queueIndex < 0) {
    queue.unshift(currentSong);
    queueIndex = 0;
  } else {
    queue[queueIndex] = currentSong;
  }

  const duration = normalizeSeconds(value.duration);
  const position = Math.min(normalizeSeconds(value.position), duration > 0 ? duration : Number.MAX_SAFE_INTEGER);
  const savedAt = Number.isFinite(value.savedAt) && value.savedAt > 0 ? value.savedAt : Date.now();

  return {
    version: PLAYBACK_SESSION_VERSION,
    currentSong,
    queue,
    queueIndex,
    position,
    duration,
    savedAt,
  };
};

export const buildPlaybackSession = (value, savedAt = Date.now()) => (
  normalizeSession({ ...value, savedAt })
);

export const parsePlaybackSession = (text) => {
  try {
    const value = JSON.parse(text);
    if (value?.version !== PLAYBACK_SESSION_VERSION) {return null;}
    return normalizeSession(value);
  } catch {
    return null;
  }
};
