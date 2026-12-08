import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSmartMixes, getMixDuration, getSmartMixDayKey } from '../src/utils/smartMixes.js';

const songs = [
  { id: '1', title: 'Sabah', artist: 'Ada', genre: 'Jazz', url: 'https://a/1.mp3', duration: 120 },
  { id: '2', title: 'Koşu', artist: 'Bora', genre: 'Electronic', url: 'https://a/2.mp3', duration: 180 },
  { id: '3', title: 'Sokak', artist: 'Ada', genre: 'Pop', url: 'https://a/3.mp3', duration: 150 },
  { id: '4', title: 'Sessizlik', artist: 'Cem', genre: 'Classical', url: 'https://a/4.mp3', duration: 240 },
  { id: '5', title: 'Yankı', artist: 'Bora', genre: 'Rock', url: 'https://a/5.mp3', duration: 200 },
  { id: '6', title: 'Ufuk', artist: 'Deniz', genre: 'Pop', url: 'https://a/6.mp3', duration: 170 },
];

const stats = {
  songs: { 3: { plays: 8, seconds: 900 } },
  artists: { Ada: { plays: 8, seconds: 900 } },
  genres: { Pop: { plays: 8, seconds: 900 } },
};

test('akıllı karışımlar dört farklı amaç ve geçerli parçalar üretir', () => {
  const mixes = buildSmartMixes({ songs, now: new Date('2026-04-10T08:00:00') });
  assert.deepEqual(mixes.map((mix) => mix.id), ['daily', 'mood', 'favorites', 'discovery']);
  mixes.forEach((mix) => {
    assert.ok(mix.songs.length > 0);
    assert.equal(new Set(mix.songs.map((song) => song.id)).size, mix.songs.length);
  });
  assert.equal(mixes[1].title, 'Sabah Enerjisi');
});

test('aynı gün ve veri için sıralama deterministiktir', () => {
  const input = { songs, likedSongs: [songs[2]], listeningStats: stats, now: new Date('2026-04-10T23:00:00') };
  assert.deepEqual(buildSmartMixes(input), buildSmartMixes(input));
  assert.equal(getSmartMixDayKey(new Date('2026-04-10T23:00:00')), '2026-04-10');
});

test('beğeni ve dinleme geçmişi kişisel karışımı etkiler', () => {
  const mixes = buildSmartMixes({ songs, likedSongs: [songs[2]], listeningStats: stats });
  assert.equal(mixes.find((mix) => mix.id === 'favorites').songs[0].id, '3');
  assert.ok(mixes.find((mix) => mix.id === 'daily').songs.some((song) => song.id === '3'));
});

test('geçersiz ve yinelenen parçalar güvenle elenir', () => {
  const mixes = buildSmartMixes({ songs: [songs[0], songs[0], { id: 'broken' }, null], limit: 2 });
  assert.ok(mixes.every((mix) => mix.songs.length === 1));
  assert.equal(mixes[0].songs[0].id, '1');
  assert.deepEqual(buildSmartMixes({ songs: [] }), []);
});

test('karışım süresi okunabilir biçimde hesaplanır', () => {
  assert.equal(getMixDuration(songs.slice(0, 2)), '5 dk');
  assert.equal(getMixDuration([{ duration: 0 }]), 'Süre seçime göre');
});
