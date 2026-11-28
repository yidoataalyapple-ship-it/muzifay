import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDirectUrlSong,
  getAudioExtension,
  isDirectAudioUrl,
  normalizeItunesTrack,
  searchOnlineSongs,
} from '../src/services/onlineMusic.js';

test('doğrudan ses bağlantılarını ve sorgu parametrelerini doğrular', () => {
  assert.equal(isDirectAudioUrl('https://example.com/music/song.mp3?download=1'), true);
  assert.equal(getAudioExtension('https://example.com/song.M4A#play'), 'm4a');
  assert.equal(isDirectAudioUrl('https://example.com/watch?v=123'), false);
  assert.equal(isDirectAudioUrl('ftp://example.com/song.mp3'), false);
});

test('doğrudan bağlantıdan kalıcı parça metadatası üretir', () => {
  const song = createDirectUrlSong('https://example.com/music/Gece%20Yolu.mp3', '  Özel parça  ');
  assert.equal(song.title, 'Özel parça');
  assert.equal(song.artist, 'Doğrudan bağlantı');
  assert.equal(song.isPreview, false);
  assert.equal(song.id, createDirectUrlSong('https://example.com/music/Gece%20Yolu.mp3').id);
  assert.throws(() => createDirectUrlSong('https://example.com/page'), /doğrudan bir ses bağlantısı/);
});

test('iTunes sonucunu 30 saniyelik önizleme olarak normalleştirir', () => {
  const song = normalizeItunesTrack({
    trackId: 42,
    trackName: 'Test Song',
    artistName: 'Test Artist',
    collectionName: 'Test Album',
    artworkUrl100: 'https://example.com/100x100bb.jpg',
    previewUrl: 'https://example.com/preview.m4a',
    trackViewUrl: 'https://music.example.com/track',
    primaryGenreName: 'Pop',
    releaseDate: '2024-05-01T00:00:00Z',
  });
  assert.equal(song.id, 'itunes-42');
  assert.equal(song.duration, 30);
  assert.equal(song.isPreview, true);
  assert.equal(song.cover, 'https://example.com/600x600bb.jpg');
  assert.equal(normalizeItunesTrack({ trackId: 1, trackName: 'No preview' }), null);
});

test('arama servisi yanıtını oynatılabilir sonuçlara dönüştürür', async (t) => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });
  let requestedUrl = '';
  global.fetch = async (url) => {
    requestedUrl = url;
    return {
      ok: true,
      json: async () => ({ results: [
        { trackId: 7, trackName: 'Seven', artistName: 'Artist', previewUrl: 'https://example.com/7.m4a' },
        { trackId: 8, trackName: 'No preview' },
      ] }),
    };
  };
  const songs = await searchOnlineSongs('Türkçe pop');
  assert.equal(songs.length, 1);
  assert.equal(songs[0].title, 'Seven');
  assert.match(requestedUrl, /term=T%C3%BCrk%C3%A7e%20pop/);
  assert.match(requestedUrl, /country=TR/);
  assert.deepEqual(await searchOnlineSongs('a'), []);
});
