import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYBACK_SESSION_VERSION,
  buildPlaybackSession,
  parsePlaybackSession,
} from '../src/utils/playbackSession.js';

const song = (id, url = `https://example.com/${id}.mp3`) => ({
  id,
  title: `Parça ${id}`,
  artist: 'Müzifay',
  url,
  duration: 180,
});

test('oynatma oturumu kuyruk, aktif parça ve konumu birlikte saklar', () => {
  const session = buildPlaybackSession({
    currentSong: song('b'),
    queue: [song('a'), song('b'), song('c')],
    queueIndex: 1,
    position: 42.5,
    duration: 180,
  }, 123456);

  assert.equal(session.version, PLAYBACK_SESSION_VERSION);
  assert.deepEqual(session.queue.map((item) => item.id), ['a', 'b', 'c']);
  assert.equal(session.queueIndex, 1);
  assert.equal(session.position, 42.5);
  assert.equal(session.duration, 180);
  assert.equal(session.savedAt, 123456);
});

test('oturum JSON turundan sonra aynı kaldığı yer bilgisini verir', () => {
  const original = buildPlaybackSession({
    currentSong: song('yerel', 'file:///belgeler/muzik/yerel.mp3'),
    queue: [song('yerel', 'file:///belgeler/muzik/yerel.mp3')],
    queueIndex: 0,
    position: 73,
    duration: 200,
  }, 999);
  const restored = parsePlaybackSession(JSON.stringify(original));

  assert.deepEqual(restored, original);
  assert.equal(restored.position, 73);
  assert.equal(restored.currentSong.url, 'file:///belgeler/muzik/yerel.mp3');
});

test('aktif parça kuyrukta yoksa oturum başına eklenir', () => {
  const session = buildPlaybackSession({
    currentSong: song('aktif'),
    queue: [song('a'), song('b')],
    queueIndex: -1,
    position: 12,
  });

  assert.deepEqual(session.queue.map((item) => item.id), ['aktif', 'a', 'b']);
  assert.equal(session.queueIndex, 0);
  assert.equal(session.queue[0], session.currentSong);
});

test('bozuk kuyruk girdileri temizlenir ve aktif parça korunur', () => {
  const session = buildPlaybackSession({
    currentSong: song('b'),
    queue: [null, song('a'), { title: 'URLsiz' }, song('b')],
    queueIndex: 3,
    position: 25,
  });

  assert.deepEqual(session.queue.map((item) => item.id), ['a', 'b']);
  assert.equal(session.queueIndex, 1);
  assert.equal(session.position, 25);
});

test('negatif, bozuk ve süreyi aşan konumlar güvenli aralığa alınır', () => {
  const base = { currentSong: song('a'), queue: [song('a')], queueIndex: 0 };
  assert.equal(buildPlaybackSession({ ...base, position: -4, duration: 100 }).position, 0);
  assert.equal(buildPlaybackSession({ ...base, position: 'bozuk', duration: 100 }).position, 0);
  assert.equal(buildPlaybackSession({ ...base, position: 140, duration: 100 }).position, 100);
  assert.equal(buildPlaybackSession({ ...base, position: 140, duration: 0 }).position, 140);
});

test('geçersiz oturumlar güvenli biçimde yok sayılır', () => {
  assert.equal(parsePlaybackSession('bozuk json'), null);
  assert.equal(parsePlaybackSession('null'), null);
  assert.equal(parsePlaybackSession(JSON.stringify({ version: 99 })), null);
  assert.equal(parsePlaybackSession(JSON.stringify({ version: 1, currentSong: { id: 'a' } })), null);
});

test('aktif parça yoksa boş oturum üretilir', () => {
  assert.equal(buildPlaybackSession({ queue: [song('a')], queueIndex: 0 }), null);
  assert.equal(buildPlaybackSession(null), null);
});

test('oturum oluşturma kaynak parçaları değiştirmez', () => {
  const current = song('a');
  const source = { currentSong: current, queue: [current], queueIndex: 0, position: 10 };
  const session = buildPlaybackSession(source);

  assert.notEqual(session.currentSong, current);
  assert.notEqual(session.queue, source.queue);
  assert.equal(source.position, 10);
  assert.deepEqual(current, song('a'));
});
