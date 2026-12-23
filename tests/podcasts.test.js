import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchPodcastEpisodes,
  formatDuration,
  normalizeEpisode,
  normalizePodcast,
  searchPodcasts,
} from '../src/services/podcasts.js';

test('podcast kaydını normalize eder ve geçersiz feed adresini temizler', () => {
  const podcast = normalizePodcast({
    collectionId: 42,
    collectionName: '  Gece Sohbetleri ',
    artistName: 'Ayşe',
    artworkUrl100: 'https://x.test/a/100x100bb.jpg',
    feedUrl: 'file:///etc/passwd',
    trackCount: 12,
  });
  assert.equal(podcast.id, 'podcast-42');
  assert.equal(podcast.title, 'Gece Sohbetleri');
  assert.equal(podcast.artwork, 'https://x.test/a/600x600bb.jpg');
  assert.equal(podcast.feedUrl, null);
  assert.equal(podcast.episodeCount, 12);
  assert.equal(normalizePodcast({ collectionName: 'eksik id' }), null);
});

test('bölüm kaydını süre ve ses adresiyle normalize eder', () => {
  const episode = normalizeEpisode({
    kind: 'podcast-episode',
    trackId: 7,
    trackName: 'Bölüm 1',
    episodeUrl: 'https://cdn.test/ep1.mp3',
    trackTimeMillis: 1532000,
    releaseDate: '2024-03-05T10:00:00Z',
    shortDescription: 'Kısa açıklama',
  });
  assert.equal(episode.id, 'episode-7');
  assert.equal(episode.durationSec, 1532);
  assert.equal(episode.releaseDate, '2024-03-05');
  assert.equal(episode.url, 'https://cdn.test/ep1.mp3');
});

test('ses adresi olmayan ya da bölüm olmayan kayıtları eler', () => {
  assert.equal(normalizeEpisode({ kind: 'podcast-episode', episodeUrl: 'ftp://x/y.mp3' }), null);
  assert.equal(normalizeEpisode({ kind: 'podcast', episodeUrl: 'https://x.test/y.mp3' }), null);
});

test('süreyi okunabilir biçime çevirir', () => {
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3725), '1:02:05');
  assert.equal(formatDuration(-4), '0:00');
  assert.equal(formatDuration(undefined), '0:00');
});

test('kısa sorgu için ağ isteği yapmadan boş liste döner', async () => {
  assert.deepEqual(await searchPodcasts('a'), []);
  assert.deepEqual(await fetchPodcastEpisodes(null), []);
});

test('arama ve bölüm istekleri iptal sinyalini fetch katmanına iletir', async (t) => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });
  const signals = [];
  global.fetch = async (_url, options) => {
    signals.push(options.signal);
    return { ok: true, json: async () => ({ results: [] }) };
  };
  const controller = new AbortController();
  await searchPodcasts('bilim', controller.signal);
  await fetchPodcastEpisodes(42, controller.signal);
  assert.deepEqual(signals, [controller.signal, controller.signal]);
});

test('çevrimiçi podcast araması ve bölüm listesi (ağ yok ise atlanır)', async (t) => {
  try {
    const results = await searchPodcasts('tech');
    assert.ok(Array.isArray(results));
    if (results.length > 0) {
      const episodes = await fetchPodcastEpisodes(results[0].collectionId);
      assert.ok(Array.isArray(episodes));
    }
  } catch (error) {
    t.skip(`Çevrimiçi servis erişilemedi: ${error.message}`);
  }
});
