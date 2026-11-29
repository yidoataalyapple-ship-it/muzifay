import test from 'node:test';
import assert from 'node:assert/strict';
import { recommendSongs } from '../src/utils/recommendations.js';

const songs = [
  { id: 1, title: 'A', artist: 'Ali' },
  { id: 2, title: 'B', artist: 'Ali' },
  { id: 3, title: 'C', artist: 'Veli' },
  { id: 4, title: 'D', artist: 'Ali' },
  { id: 5, title: 'E', artist: 'Ayşe' },
];

test('beğenilen sanatçının diğer parçalarını önerir, dinlenenleri atlar', () => {
  const result = recommendSongs({ songs, likedIds: [1], recentIds: [2], limit: 10 });
  assert.deepEqual(result.map((s) => s.id), [4]);
});

test('eşleşme yoksa boş liste döner', () => {
  assert.deepEqual(recommendSongs({ songs, likedIds: [], recentIds: [] }), []);
});

test('limit uygulanır', () => {
  const result = recommendSongs({ songs, likedIds: [1], recentIds: [], limit: 1 });
  assert.equal(result.length, 1);
  assert.equal(result[0].artist, 'Ali');
});
