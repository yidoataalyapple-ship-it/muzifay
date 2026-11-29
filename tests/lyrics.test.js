import test from 'node:test';
import assert from 'node:assert/strict';
import { activeLyricIndex, parseLrc } from '../src/services/lyrics.js';

const SAMPLE = `[00:01.50] İlk satır
[00:05.00] İkinci satır
[00:04.5] Ara satır
[01:02.250] Sonraki
bozuk satır
[00:09] `;

test('LRC satırlarını zamana göre sıralı ayrıştırır', () => {
  const lines = parseLrc(SAMPLE);
  assert.deepEqual(lines.map((l) => l.text), ['İlk satır', 'Ara satır', 'İkinci satır', 'Sonraki']);
  assert.equal(lines[0].time, 1.5);
  assert.equal(lines[1].time, 4.5);
  assert.equal(lines[3].time, 62.25);
});

test('boş ya da geçersiz girdide boş liste döner', () => {
  assert.deepEqual(parseLrc(''), []);
  assert.deepEqual(parseLrc(null), []);
  assert.deepEqual(parseLrc('düz metin'), []);
});

test('oynatma konumuna göre aktif satırı bulur', () => {
  const lines = parseLrc(SAMPLE);
  assert.equal(activeLyricIndex(lines, 0), -1);
  assert.equal(activeLyricIndex(lines, 2), 0);
  assert.equal(activeLyricIndex(lines, 4.5), 1);
  assert.equal(activeLyricIndex(lines, 100), 3);
});
