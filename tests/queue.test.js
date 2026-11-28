import test from 'node:test';
import assert from 'node:assert/strict';
import { getQueueThroughCurrent, insertSongNext } from '../src/utils/queue.js';

const song = (id) => ({ id, title: `Parça ${id}` });

test('sıradaki çal parçayı aktif parçanın hemen arkasına ekler', () => {
  const result = insertSongNext([song('a'), song('b'), song('c')], 0, song('d'));
  assert.equal(result.added, true);
  assert.deepEqual(result.queue.map((item) => item.id), ['a', 'd', 'b', 'c']);
  assert.equal(result.index, 0);
});

test('kuyrukta ileride olan parça sıradaki konumuna taşınırken kopyalanmaz', () => {
  const result = insertSongNext([song('a'), song('b'), song('c')], 0, song('c'));
  assert.deepEqual(result.queue.map((item) => item.id), ['a', 'c', 'b']);
  assert.equal(result.index, 0);
});

test('kuyrukta geride olan parça taşındığında aktif konum korunur', () => {
  const result = insertSongNext([song('a'), song('b'), song('c')], 2, song('a'));
  assert.deepEqual(result.queue.map((item) => item.id), ['b', 'c', 'a']);
  assert.equal(result.index, 1);
  assert.equal(result.queue[result.index].id, 'c');
});

test('aktif parça sıradaki olarak yeniden eklenmez', () => {
  const queue = [song('a'), song('b')];
  const result = insertSongNext(queue, 0, song('a'));
  assert.equal(result.added, false);
  assert.equal(result.queue, queue);
});

test('boş kuyruğa sıradaki parça eklenebilir', () => {
  const result = insertSongNext([], -1, song('a'));
  assert.deepEqual(result.queue.map((item) => item.id), ['a']);
  assert.equal(result.index, -1);
});

test('sonrakileri temizle geçmişi ve aktif parçayı korur', () => {
  const result = getQueueThroughCurrent([song('a'), song('b'), song('c')], 1);
  assert.deepEqual(result.map((item) => item.id), ['a', 'b']);
});

test('aktif parça yoksa sonrakileri temizle kuyruğu boşaltır', () => {
  assert.deepEqual(getQueueThroughCurrent([song('a'), song('b')], -1), []);
});
