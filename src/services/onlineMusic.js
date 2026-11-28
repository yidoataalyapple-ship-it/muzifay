const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'flac'];

const cleanText = (value, fallback = '') => (
  typeof value === 'string' && value.trim() ? value.trim() : fallback
);

export const getAudioExtension = (url) => {
  const path = String(url || '').split(/[?#]/)[0].toLowerCase();
  const match = path.match(/\.([a-z0-9]+)$/);
  return match && AUDIO_EXTENSIONS.includes(match[1]) ? match[1] : null;
};

export const isDirectAudioUrl = (url) => (
  /^https?:\/\/[^\s]+$/i.test(String(url || '').trim()) && Boolean(getAudioExtension(url))
);

const hashString = (value) => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 2147483647;
  }
  return Math.abs(hash).toString(36);
};

export const createDirectUrlSong = (url, title = '') => {
  const cleanUrl = String(url || '').trim();
  if (!isDirectAudioUrl(cleanUrl)) {
    throw new Error('Geçerli ve doğrudan bir ses bağlantısı girin. Desteklenen uzantılar: MP3, M4A, AAC, WAV, OGG ve FLAC.');
  }
  const fileName = cleanUrl.split(/[?#]/)[0].split('/').pop() || 'İnternet parçası';
  let decodedName = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
  try { decodedName = decodeURIComponent(decodedName); } catch { /* Dosya adı olduğu gibi kullanılır. */ }
  return {
    id: `url-${hashString(cleanUrl)}`,
    title: cleanText(title, decodedName || 'İnternet parçası'),
    artist: 'Doğrudan bağlantı',
    album: 'İnternetten indirilenler',
    duration: 0,
    cover: null,
    url: cleanUrl,
    source: 'Doğrudan URL',
    genre: 'İnternet',
    isOnline: true,
    isPreview: false,
  };
};

export const normalizeItunesTrack = (track) => {
  if (!track?.trackId || !track?.previewUrl) {return null;}
  return {
    id: `itunes-${track.trackId}`,
    title: cleanText(track.trackName, 'Bilinmeyen parça'),
    artist: cleanText(track.artistName, 'Bilinmeyen sanatçı'),
    album: cleanText(track.collectionName, 'Tekli'),
    duration: 30,
    cover: track.artworkUrl100 ? track.artworkUrl100.replace('100x100', '600x600') : null,
    url: track.previewUrl,
    source: 'iTunes',
    sourcePage: track.trackViewUrl || null,
    genre: cleanText(track.primaryGenreName, 'Müzik'),
    year: track.releaseDate ? track.releaseDate.slice(0, 4) : null,
    isOnline: true,
    isPreview: true,
  };
};

export const searchOnlineSongs = async (query, signal) => {
  const cleanQuery = cleanText(query);
  if (cleanQuery.length < 2) {return [];}
  const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&media=music&entity=song&country=TR&limit=25`;
  const response = await fetch(endpoint, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {throw new Error(`Çevrimiçi arama şu anda kullanılamıyor (${response.status}).`);}
  const payload = await response.json();
  if (!Array.isArray(payload.results)) {throw new Error('Arama servisinden geçersiz bir yanıt alındı.');}
  return payload.results.map(normalizeItunesTrack).filter(Boolean);
};
