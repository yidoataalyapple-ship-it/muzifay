import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlaylistExport, parsePlaylistImport } from '../src/utils/playlistTransfer.js';

test('dışa aktarımda yerel dosya yolu yer almaz', () => {
  const json = buildPlaylistExport({
    title: 'Yol',
    songs: [
      { title: 'A', artist: 'X', url: 'file:///data/a.m4a', sourceUrl: 'https://cdn.example/a.mp3', duration: 200 },
      { title: 'B', artist: 'Y', url: 'file:///data/b.m4a' },
    ],
  });
  const data = JSON.parse(json);
  assert.equal(data.songs[0].url, 'https://cdn.example/a.mp3');
  assert.equal(data.songs[1].url, null);
  assert.ok(!json.includes('file://'));
});

test('dışa aktarılan dosya içe aktarılabilir', () => {
  const json = buildPlaylistExport({ title: 'Liste', songs: [{ title: 'Şarkı', artist: 'Sanatçı', url: 'https://x.y/s.mp3', duration: 90 }] });
  const parsed = parsePlaylistImport(json);
  assert.equal(parsed.title, 'Liste');
  assert.deepEqual(parsed.songs, [{ title: 'Şarkı', artist: 'Sanatçı', url: 'https://x.y/s.mp3', duration: 90 }]);
});

test('geçersiz dosyayı reddeder', () => {
  assert.throws(() => parsePlaylistImport('{bozuk'), /JSON/);
  assert.throws(() => parsePlaylistImport('{"format":"baska","songs":[]}'), /Müzifay/);
});
