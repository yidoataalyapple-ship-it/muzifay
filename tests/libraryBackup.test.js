import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLibraryBackup, mergeLibraryBackup, parseLibraryBackup } from '../src/utils/libraryBackup.js';
import { emptyStats, recordSongPlay } from '../src/utils/listeningStats.js';

const onlineSong = {
  id: 'online-1', title: 'Ufuk', artist: 'Ada', album: 'İlk Işık', genre: 'Pop',
  url: 'https://example.com/ufuk.mp3', cover: 'https://example.com/ufuk.jpg', duration: 180,
};
const localSong = {
  id: 'local-1', title: 'Cihaz Dosyası', artist: 'Yerel', url: 'file:///private/music.mp3',
  cover: 'file:///private/cover.jpg', duration: 100,
};
const playlist = { id: 'p1', title: 'Yol', songs: [onlineSong, localSong], cover: onlineSong.cover, createdAt: '2026-01-01T00:00:00.000Z' };

test('yedek çevrimiçi içerikleri taşır, özel dosya yollarını dışarıda bırakır', () => {
  const stats = recordSongPlay(emptyStats(), onlineSong, 60);
  const backup = buildLibraryBackup({
    likedSongs: [onlineSong.id, localSong.id],
    recentSongs: [onlineSong, localSong],
    playlists: [playlist],
    listeningStats: stats,
    playbackPreferences: { shuffleMode: true, repeatMode: 'all', playbackRate: 1.25 },
  });
  assert.doesNotMatch(backup, /file:\/\//);
  const restored = parseLibraryBackup(backup);
  assert.deepEqual(restored.recentSongs.map((song) => song.id), [onlineSong.id]);
  assert.deepEqual(restored.playlists[0].songs.map((song) => song.id), [onlineSong.id]);
  assert.equal(restored.playbackPreferences.repeatMode, 'all');
  assert.equal(restored.listeningStats.totalSeconds, 60);
});

test('içe aktarma mevcut listeleri silmeden parçaları birleştirir', () => {
  const current = {
    likedSongs: ['current-song'], recentSongs: [], listeningStats: emptyStats(),
    playlists: [{ id: 'p1', title: 'Benim Yolum', songs: [onlineSong], cover: null }],
  };
  const otherSong = { ...onlineSong, id: 'online-2', title: 'Yeni' };
  const imported = parseLibraryBackup(buildLibraryBackup({
    likedSongs: ['imported-song'],
    playlists: [{ ...playlist, songs: [onlineSong, otherSong] }],
    recentSongs: [otherSong],
    playbackPreferences: { repeatMode: 'one', playbackRate: 2 },
  }));
  const merged = mergeLibraryBackup(current, imported);
  assert.equal(merged.playlists.length, 1);
  assert.equal(merged.playlists[0].title, 'Benim Yolum');
  assert.equal(merged.playlists[0].songs.length, 2);
  assert.equal(merged.summary.songsAdded, 1);
  assert.equal(merged.summary.likedAdded, 1);
  assert.equal(merged.recentSongs.length, 1);
  assert.equal(merged.playbackPreferences.repeatMode, 'one');
});

test('daha yeni dinleme istatistiği seçilir, eski kayıt üzerine yazılmaz', () => {
  const oldStats = recordSongPlay(emptyStats(), onlineSong, 30, new Date('2026-01-01'));
  const newStats = recordSongPlay(emptyStats(), onlineSong, 90, new Date('2026-02-01'));
  assert.equal(mergeLibraryBackup({ listeningStats: newStats }, { listeningStats: oldStats }).listeningStats.totalSeconds, 90);
  assert.equal(mergeLibraryBackup({ listeningStats: oldStats }, { listeningStats: newStats }).listeningStats.totalSeconds, 90);
});

test('bozuk, eksik veya desteklenmeyen yedek reddedilir', () => {
  assert.throws(() => parseLibraryBackup(''), /boş/);
  assert.throws(() => parseLibraryBackup('{broken'), /JSON/);
  assert.throws(() => parseLibraryBackup('{"format":"other","version":1}'), /desteklenen/);
  assert.throws(() => parseLibraryBackup(JSON.stringify({ format: 'muzifay-library-backup', version: 99 })), /desteklenen/);
});
