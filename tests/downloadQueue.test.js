import test from 'node:test';
import assert from 'node:assert/strict';
import { createDownloadQueue } from '../src/utils/downloadQueue.js';

const deferred = () => {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve };
};

test('varsayılan olarak işleri tek tek sırayla çalıştırır', async () => {
  const queue = createDownloadQueue();
  const gate = deferred();
  const order = [];
  const first = queue.add('a', async () => { order.push('a-start'); await gate.promise; order.push('a-end'); return 1; });
  const second = queue.add('b', async () => { order.push('b'); return 2; });
  await new Promise((r) => setImmediate(r));
  assert.equal(queue.getStatus('a'), 'running');
  assert.equal(queue.getStatus('b'), 'queued');
  assert.equal(queue.pending(), 1);
  gate.resolve();
  assert.equal(await first, 1);
  assert.equal(await second, 2);
  assert.deepEqual(order, ['a-start', 'a-end', 'b']);
  assert.equal(queue.getStatus('a'), null);
});

test('bekleyen işi iptal eder, çalışanı etkilemez', async () => {
  const queue = createDownloadQueue();
  const gate = deferred();
  const running = queue.add('x', () => gate.promise.then(() => 'ok'));
  const waiting = queue.add('y', async () => 'never');
  assert.equal(queue.cancelQueued('x'), false);
  assert.equal(queue.cancelQueued('y'), true);
  await assert.rejects(waiting, /iptal/);
  gate.resolve();
  assert.equal(await running, 'ok');
});

test('bir iş hata verirse kuyruk devam eder', async () => {
  const queue = createDownloadQueue();
  const failing = queue.add('bad', async () => { throw new Error('ağ hatası'); });
  const next = queue.add('good', async () => 'tamam');
  await assert.rejects(failing, /ağ hatası/);
  assert.equal(await next, 'tamam');
});

test('aynı kimlikle ikinci kez eklemeyi reddeder', async () => {
  const queue = createDownloadQueue();
  const gate = deferred();
  const first = queue.add('dup', () => gate.promise);
  await assert.rejects(queue.add('dup', async () => 1), /zaten kuyrukta/);
  gate.resolve();
  await first;
});
