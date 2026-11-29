// Çalma listesini taşınabilir JSON'a çevirir. Cihazdaki dosya yolları (file://)
// dışarı aktarılmaz; yalnızca çevrimiçi kaynak adresi olan parçalar yazılır.
export const PLAYLIST_FORMAT = 'muzifay-playlist';
export const PLAYLIST_VERSION = 1;

export const buildPlaylistExport = (playlist) => {
  const songs = (playlist?.songs || [])
    .map((song) => ({
      title: String(song.title || '').trim(),
      artist: String(song.artist || '').trim(),
      url: /^https?:\/\//i.test(song.sourceUrl || song.url || '') ? (song.sourceUrl || song.url) : null,
      duration: Number(song.duration) || 0,
    }))
    .filter((song) => song.title);
  return JSON.stringify({
    format: PLAYLIST_FORMAT,
    version: PLAYLIST_VERSION,
    title: String(playlist?.title || 'Çalma listesi'),
    exportedAt: new Date().toISOString(),
    songs,
  }, null, 2);
};

export const parsePlaylistImport = (text) => {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Dosya geçerli bir JSON değil.'); }
  if (data?.format !== PLAYLIST_FORMAT || !Array.isArray(data.songs)) {
    throw new Error('Bu dosya bir Müzifay çalma listesi değil.');
  }
  const songs = data.songs
    .filter((song) => song && typeof song.title === 'string' && song.title.trim())
    .map((song) => ({
      title: song.title.trim(),
      artist: String(song.artist || '').trim(),
      url: /^https?:\/\//i.test(song.url || '') ? song.url : null,
      duration: Number(song.duration) || 0,
    }));
  return { title: String(data.title || 'İçe aktarılan liste').trim(), songs };
};
