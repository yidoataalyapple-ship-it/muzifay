import test from 'node:test';
import assert from 'node:assert/strict';
import { resumePositionFor, shouldSaveProgress } from '../src/services/podcasts.js';

test('çok başta ya da bitmeye yakın konumdan devam etmez', () => {
  assert.equal(resumePositionFor({ position: 2 }, 600), 0);
  assert.equal(resumePositionFor({ position: 595 }, 600), 0);
  assert.equal(resumePositionFor(null, 600), 0);
});

test('ortadaki konumdan devam eder', () => {
  assert.equal(resumePositionFor({ position: 312 }, 600), 312);
  assert.equal(resumePositionFor({ position: 312 }, 0), 312);
});

test('ilerleme kaydı yalnızca anlamlı konumlarda yazılır', () => {
  assert.equal(shouldSaveProgress(3, 600), false);
  assert.equal(shouldSaveProgress(300, 600), true);
  assert.equal(shouldSaveProgress(598, 600), false);
});
