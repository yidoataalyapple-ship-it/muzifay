import test from 'node:test';
import assert from 'node:assert/strict';
import { getQueueThroughCurrent, insertSongNext, moveQueueItem } from '../src/utils/queue.js';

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

test('kuyruktaki aktif olmayan parça aşağı taşınırken aktif konum korunur', () => {
  const result = moveQueueItem([song('a'), song('b'), song('c'), song('d')], 2, 1, 3);
  assert.equal(result.moved, true);
  assert.deepEqual(result.queue.map((item) => item.id), ['a', 'c', 'd', 'b']);
  assert.equal(result.index, 1);
  assert.equal(result.queue[result.index].id, 'c');
});

test('kuyruktaki aktif olmayan parça yukarı taşınırken aktif konum korunur', () => {
  const result = moveQueueItem([song('a'), song('b'), song('c'), song('d')], 1, 3, 0);
  assert.deepEqual(result.queue.map((item) => item.id), ['d', 'a', 'b', 'c']);
  assert.equal(result.index, 2);
  assert.equal(result.queue[result.index].id, 'b');
});

test('aktif parçanın kendisi taşındığında aktif konum onu izler', () => {
  const result = moveQueueItem([song('a'), song('b'), song('c')], 0, 0, 2);
  assert.deepEqual(result.queue.map((item) => item.id), ['b', 'c', 'a']);
  assert.equal(result.index, 2);
  assert.equal(result.queue[result.index].id, 'a');
});

test('kuyruk taşıma geçersiz veya gereksiz harekette veriyi değiştirmez', () => {
  const queue = [song('a'), song('b')];
  assert.deepEqual(moveQueueItem(queue, 0, 0, 0), { queue, index: 0, moved: false });
  assert.deepEqual(moveQueueItem(queue, 0, -1, 1), { queue, index: 0, moved: false });
  assert.deepEqual(moveQueueItem(queue, 0, 0, 2), { queue, index: 0, moved: false });
});

test('aktif parça yokken kuyruk sıralanabilir ve aktif konum -1 kalır', () => {
  const result = moveQueueItem([song('a'), song('b'), song('c')], -1, 2, 0);
  assert.deepEqual(result.queue.map((item) => item.id), ['c', 'a', 'b']);
  assert.equal(result.index, -1);
});
