import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyStats,
  normalizeStats,
  recordSongPlay,
  getTopSongs,
  getTopArtists,
  formatListeningTime,
} from '../src/utils/listeningStats.js';

const songA = { id: '1', title: 'Gece Modu', artist: 'Mert Demir' };
const songB = { id: '2', title: 'Yolculuk', artist: 'Zeynep Aksu' };
const songC = { id: '3', title: 'Şehir Işıkları', artist: 'Mert Demir' };

test('boş istatistikle başlar ve çalmayı kaydeder', () => {
  const stats = recordSongPlay(emptyStats(), songA, 120);
  assert.equal(stats.totalPlays, 1);
  assert.equal(stats.totalSeconds, 120);
  assert.equal(stats.songs['1'].plays, 1);
  assert.equal(stats.songs['1'].seconds, 120);
  assert.equal(stats.artists['Mert Demir'].seconds, 120);
});

test('aynı parça tekrar çalındığında sayaçlar birikir', () => {
  let stats = recordSongPlay(emptyStats(), songA, 100);
  stats = recordSongPlay(stats, songA, 80);
  assert.equal(stats.totalPlays, 2);
  assert.equal(stats.songs['1'].plays, 2);
  assert.equal(stats.songs['1'].seconds, 180);
  assert.equal(stats.artists['Mert Demir'].plays, 2);
});

test('negatif süre sıfıra sabitlenir', () => {
  const stats = recordSongPlay(emptyStats(), songA, -50);
  assert.equal(stats.totalSeconds, 0);
});

test('şarkısız kayıt istatistiği değiştirmez', () => {
  const stats = recordSongPlay(emptyStats(), null, 60);
  assert.equal(stats.totalPlays, 0);
  assert.deepEqual(stats.songs, {});
});

test('top listeleri süreye göre sıralanır ve limit uygulanır', () => {
  let stats = recordSongPlay(emptyStats(), songA, 300);
  stats = recordSongPlay(stats, songB, 100);
  stats = recordSongPlay(stats, songC, 500);

  const topSongs = getTopSongs(stats, 2);
  assert.deepEqual(topSongs.map((s) => s.id), ['3', '1']);

  const topArtists = getTopArtists(stats, 1);
  assert.equal(topArtists.length, 1);
  assert.equal(topArtists[0].name, 'Mert Demir');
  assert.equal(topArtists[0].seconds, 800);
});

test('normalizeStats bozuk veriyi güvenli hale getirir', () => {
  const stats = normalizeStats({ totalSeconds: '40', songs: { x: { plays: -3, seconds: 'abc' } }, artists: { Ali: 60 } });
  assert.equal(stats.totalSeconds, 40);
  assert.equal(stats.songs.x.plays, 0);
  assert.equal(stats.songs.x.seconds, 0);
  assert.equal(stats.artists.Ali.seconds, 60);
  assert.equal(normalizeStats(null).totalPlays, 0);
  assert.equal(normalizeStats([1, 2]).totalSeconds, 0);
});

test('formatListeningTime saat, dakika ve saniye formatlar', () => {
  assert.equal(formatListeningTime(9600), '2 sa 40 dk');
  assert.equal(formatListeningTime(300), '5 dk');
  assert.equal(formatListeningTime(45), '45 sn');
  assert.equal(formatListeningTime(-5), '0 sn');
});
