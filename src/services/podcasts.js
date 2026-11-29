const cleanText = (value, fallback = '') => (
  typeof value === 'string' && value.trim() ? value.trim() : fallback
);

const isHttpUrl = (value) => /^https?:\/\/[^\s]+$/i.test(String(value || '').trim());

const largerArtwork = (url) => (url ? String(url).replace('100x100', '600x600') : null);

export const normalizePodcast = (item) => {
  if (!item?.collectionId || !item?.collectionName) {return null;}
  return {
    id: `podcast-${item.collectionId}`,
    collectionId: item.collectionId,
    title: cleanText(item.collectionName, 'Adsız podcast'),
    author: cleanText(item.artistName, 'Bilinmeyen yayıncı'),
    artwork: largerArtwork(item.artworkUrl600 || item.artworkUrl100),
    genre: cleanText(item.primaryGenreName, 'Podcast'),
    feedUrl: isHttpUrl(item.feedUrl) ? item.feedUrl : null,
    episodeCount: Number.isFinite(item.trackCount) ? item.trackCount : null,
  };
};

export const normalizeEpisode = (item) => {
  if (item?.kind !== 'podcast-episode' || !isHttpUrl(item.episodeUrl)) {return null;}
  const trackId = item.trackId ?? item.episodeGuid ?? item.episodeUrl;
  const millis = Number(item.trackTimeMillis);
  return {
    id: `episode-${trackId}`,
    title: cleanText(item.trackName, 'Adsız bölüm'),
    description: cleanText(item.shortDescription || item.description, ''),
    releaseDate: item.releaseDate ? String(item.releaseDate).slice(0, 10) : null,
    durationSec: Number.isFinite(millis) && millis > 0 ? Math.round(millis / 1000) : 0,
    url: item.episodeUrl.trim(),
    artwork: largerArtwork(item.artworkUrl600 || item.artworkUrl160 || item.artworkUrl100),
    podcastTitle: cleanText(item.collectionName, ''),
  };
};

const fetchJson = async (endpoint, signal) => {
  const response = await fetch(endpoint, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {throw new Error(`Podcast servisi şu anda kullanılamıyor (${response.status}).`);}
  const payload = await response.json();
  if (!Array.isArray(payload?.results)) {throw new Error('Podcast servisinden geçersiz bir yanıt alındı.');}
  return payload.results;
};

export const searchPodcasts = async (query, signal) => {
  const cleanQuery = cleanText(query);
  if (cleanQuery.length < 2) {return [];}
  const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&media=podcast&entity=podcast&country=TR&limit=25`;
  const results = await fetchJson(endpoint, signal);
  return results.map(normalizePodcast).filter(Boolean);
};

export const fetchPodcastEpisodes = async (collectionId, signal) => {
  if (!collectionId) {return [];}
  const endpoint = `https://itunes.apple.com/lookup?id=${encodeURIComponent(collectionId)}&entity=podcastEpisode&country=TR&limit=100`;
  const results = await fetchJson(endpoint, signal);
  return results.map(normalizeEpisode).filter(Boolean);
};

export const formatDuration = (seconds) => {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

// Bölüm ilerlemesi: { [episodeId]: { position, duration, updatedAt } } olarak saklanır.
export const PODCAST_PROGRESS_KEY = 'muzifay.podcastProgress';
const MIN_RESUME_SEC = 5;
const END_MARGIN_SEC = 10;

// Kaydedilmiş konum devam etmeye değer mi? (çok başta ya da bitmeye yakınsa hayır)
export const resumePositionFor = (saved, durationSec) => {
  const position = Number(saved?.position) || 0;
  const duration = Number(durationSec) || 0;
  if (position < MIN_RESUME_SEC) {return 0;}
  if (duration > 0 && position > duration - END_MARGIN_SEC) {return 0;}
  return position;
};

export const shouldSaveProgress = (positionSec, durationSec) => {
  const position = Number(positionSec) || 0;
  const duration = Number(durationSec) || 0;
  if (position < MIN_RESUME_SEC) {return false;}
  return !(duration > 0 && position > duration - END_MARGIN_SEC);
};

// Takip edilen podcastler: normalize edilmiş podcast kayıtlarından oluşan dizi olarak saklanır.
export const PODCAST_FOLLOWS_KEY = 'muzifay.podcastFollows';

// Takip edilecek podcastin saklanan kaydına indirger (eski/şişkin alanları atar).
export const compactFollow = (podcast) => ({
  id: podcast.id,
  collectionId: podcast.collectionId,
  title: cleanText(podcast.title, 'Adsız podcast'),
  author: cleanText(podcast.author, 'Bilinmeyen yayıncı'),
  artwork: podcast.artwork || null,
  genre: cleanText(podcast.genre, 'Podcast'),
  episodeCount: Number.isFinite(podcast.episodeCount) ? podcast.episodeCount : null,
  followedAt: Date.now(),
});

export const isFollowingPodcast = (follows, collectionId) => (
  Array.isArray(follows) && follows.some((item) => item?.collectionId === collectionId)
);

// Takipteyse çıkarır, değilse başa ekler; her zaman yeni dizi döndürür (state'i doğrudan değiştirmez).
export const toggleFollowPodcast = (follows, podcast) => {
  const list = Array.isArray(follows) ? follows : [];
  if (!podcast?.collectionId) {return list.slice();}
  if (isFollowingPodcast(list, podcast.collectionId)) {
    return list.filter((item) => item?.collectionId !== podcast.collectionId);
  }
  return [compactFollow(podcast), ...list].slice(0, 50);
};

// Oynatıcı hız seçenekleri: mevcut hızdan bir sonrakine döner.
export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

export const nextPlaybackRate = (current) => {
  const index = PLAYBACK_RATES.indexOf(Number(current));
  if (index === -1) {return 1;}
  return PLAYBACK_RATES[(index + 1) % PLAYBACK_RATES.length];
};
