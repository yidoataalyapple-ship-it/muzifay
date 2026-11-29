// Senkron (LRC) ve düz şarkı sözleri. Kaynak: lrclib.net (açık API).
const LRC_LINE = /^\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\](.*)$/;

// "[mm:ss.xx] satır" biçimini { time, text } listesine çevirir, zamana göre sıralar.
export const parseLrc = (raw) => {
  if (typeof raw !== 'string' || !raw.trim()) {return [];}
  const lines = [];
  raw.split(/\r?\n/).forEach((line) => {
    const match = line.trim().match(LRC_LINE);
    if (!match) {return;}
    const minutes = Number(match[1]);
    const seconds = Number(match[2]);
    const fraction = match[3] ? Number(match[3].padEnd(3, '0')) / 1000 : 0;
    const text = match[4].trim();
    if (text) {lines.push({ time: minutes * 60 + seconds + fraction, text });}
  });
  return lines.sort((a, b) => a.time - b.time);
};

// Oynatma konumuna göre şu anda gösterilmesi gereken satırın indeksi (yoksa -1).
export const activeLyricIndex = (lines, positionSec) => {
  let index = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].time <= positionSec) {index = i;} else {break;}
  }
  return index;
};

export const fetchLyrics = async (song, signal) => {
  const title = String(song?.title || '').trim();
  const artist = String(song?.artist || '').trim();
  if (!title || !artist || artist === 'Doğrudan bağlantı') {return null;}
  const params = new URLSearchParams({ track_name: title, artist_name: artist });
  if (song.duration > 0) {params.set('duration', String(Math.round(song.duration)));}
  const response = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (response.status === 404) {return null;}
  if (!response.ok) {throw new Error(`Şarkı sözleri servisi şu anda kullanılamıyor (${response.status}).`);}
  const payload = await response.json();
  const synced = parseLrc(payload?.syncedLyrics || '');
  const plain = typeof payload?.plainLyrics === 'string'
    ? payload.plainLyrics.split(/\r?\n/).map((text) => text.trim()).filter(Boolean)
    : [];
  if (!synced.length && !plain.length) {return null;}
  return { synced, plain };
};
