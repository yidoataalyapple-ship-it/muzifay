import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYBACK_RATES,
  compactFollow,
  isFollowingPodcast,
  nextPlaybackRate,
  toggleFollowPodcast,
} from '../src/services/podcasts.js';

const samplePodcast = {
  id: 'podcast-42',
  collectionId: 42,
  title: 'Gece Sohbetleri',
  author: 'Ayşe',
  artwork: 'https://x.test/a/600x600bb.jpg',
  genre: 'Sohbet',
  episodeCount: 12,
};

test('podcasti takibe ekler ve en başa koyar', () => {
  const follows = toggleFollowPodcast([], samplePodcast);
  assert.equal(follows.length, 1);
  assert.equal(follows[0].collectionId, 42);
  assert.equal(follows[0].title, 'Gece Sohbetleri');
  assert.equal(typeof follows[0].followedAt, 'number');
});

test('aynı podcast tekrar eklenince takipten çıkarır ve listeyi bozmadan döndürür', () => {
  const other = { ...samplePodcast, id: 'podcast-7', collectionId: 7, title: 'Sabah Notları' };
  const once = toggleFollowPodcast([], samplePodcast);
  const twice = toggleFollowPodcast(once, other);
  assert.deepEqual(twice.map((f) => f.collectionId), [7, 42]);
  const thrice = toggleFollowPodcast(twice, samplePodcast);
  assert.deepEqual(thrice.map((f) => f.collectionId), [7]);
  assert.equal(isFollowingPodcast(thrice, 42), false);
  assert.equal(isFollowingPodcast(thrice, 7), true);
});

test('geçersiz girdilerde güvenli davranır', () => {
  assert.deepEqual(toggleFollowPodcast(undefined, samplePodcast).length, 1);
  assert.deepEqual(toggleFollowPodcast(null, undefined), []);
  assert.equal(isFollowingPodcast(undefined, 42), false);
  const compact = compactFollow({ collectionId: 1 });
  assert.equal(compact.title, 'Adsız podcast');
  assert.equal(compact.author, 'Bilinmeyen yayıncı');
});

test('takip listesi en fazla 50 kayıt tutar', () => {
  let follows = [];
  for (let i = 0; i < 60; i += 1) {
    follows = toggleFollowPodcast(follows, { ...samplePodcast, id: `podcast-${i}`, collectionId: i });
  }
  assert.equal(follows.length, 50);
  assert.equal(follows[0].collectionId, 59);
});

test('oynatma hızını seçenekler arasında döndürür', () => {
  assert.equal(nextPlaybackRate(1), 1.25);
  assert.equal(nextPlaybackRate(2), PLAYBACK_RATES[0]);
  assert.equal(nextPlaybackRate(undefined), 1);
});
