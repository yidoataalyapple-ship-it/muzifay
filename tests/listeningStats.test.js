import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyStats,
  normalizeStats,
  recordSongPlay,
  addListeningSeconds,
  getTopSongs,
  getTopArtists,
  getTopGenres,
  formatListeningTime,
  getListeningInsights,
  buildListeningShareText,
  getLocalDateKey,
} from '../src/utils/listeningStats.js';

const songA = { id: '1', title: 'Gece Modu', artist: 'Mert Demir', genre: 'Pop' };
const songB = { id: '2', title: 'Yolculuk', artist: 'Zeynep Aksu', genre: 'Rock' };
const songC = { id: '3', title: 'Şehir Işıkları', artist: 'Mert Demir', genre: 'Pop' };

test('boş istatistikle başlar ve çalmayı kaydeder', () => {
  const stats = recordSongPlay(emptyStats(), songA, 120);
  assert.equal(stats.totalPlays, 1);
  assert.equal(stats.totalSeconds, 120);
  assert.equal(stats.songs['1'].plays, 1);
  assert.equal(stats.songs['1'].seconds, 120);
  assert.equal(stats.artists['Mert Demir'].seconds, 120);
});

test('aynı parça tekrar çalındığında sayaçlar birikir', () => {
  let stats = recordSongPlay(emptyStats(), songA, 100);
  stats = recordSongPlay(stats, songA, 80);
  assert.equal(stats.totalPlays, 2);
  assert.equal(stats.songs['1'].plays, 2);
  assert.equal(stats.songs['1'].seconds, 180);
  assert.equal(stats.artists['Mert Demir'].plays, 2);
});

test('negatif süre sıfıra sabitlenir', () => {
  const stats = recordSongPlay(emptyStats(), songA, -50);
  assert.equal(stats.totalSeconds, 0);
});

test('şarkısız kayıt istatistiği değiştirmez', () => {
  const stats = recordSongPlay(emptyStats(), null, 60);
  assert.equal(stats.totalPlays, 0);
  assert.deepEqual(stats.songs, {});
});

test('top listeleri süreye göre sıralanır ve limit uygulanır', () => {
  let stats = recordSongPlay(emptyStats(), songA, 300);
  stats = recordSongPlay(stats, songB, 100);
  stats = recordSongPlay(stats, songC, 500);

  const topSongs = getTopSongs(stats, 2);
  assert.deepEqual(topSongs.map((s) => s.id), ['3', '1']);

  const topArtists = getTopArtists(stats, 1);
  assert.equal(topArtists.length, 1);
  assert.equal(topArtists[0].name, 'Mert Demir');
  assert.equal(topArtists[0].seconds, 800);
});

test('normalizeStats bozuk veriyi güvenli hale getirir', () => {
  const stats = normalizeStats({ totalSeconds: '40', songs: { x: { plays: -3, seconds: 'abc' } }, artists: { Ali: 60 } });
  assert.equal(stats.totalSeconds, 40);
  assert.equal(stats.songs.x.plays, 0);
  assert.equal(stats.songs.x.seconds, 0);
  assert.equal(stats.artists.Ali.seconds, 60);
  assert.equal(normalizeStats(null).totalPlays, 0);
  assert.equal(normalizeStats([1, 2]).totalSeconds, 0);
});

test('tür istatistikleri birikir ve süreye göre sıralanır', () => {
  let stats = recordSongPlay(emptyStats(), songA, 300);
  stats = recordSongPlay(stats, songB, 100);
  stats = recordSongPlay(stats, songC, 500);

  assert.equal(stats.genres.Pop.plays, 2);
  assert.equal(stats.genres.Pop.seconds, 800);
  assert.equal(stats.genres.Rock.seconds, 100);

  const topGenres = getTopGenres(stats, 1);
  assert.equal(topGenres.length, 1);
  assert.equal(topGenres[0].name, 'Pop');
  assert.equal(getTopGenres(stats, 5).length, 2);
});

test('tür bilgisi olmayan parça tür istatistiğine eklenmez', () => {
  const stats = recordSongPlay(emptyStats(), { id: '9', title: 'Türsüz', artist: 'X' }, 60);
  assert.deepEqual(stats.genres, {});
  assert.equal(stats.totalPlays, 1);
});

test('eski kayıtlarda genres alanı eksikse normalizeStats sıfırdan kurar', () => {
  const stats = normalizeStats({ totalSeconds: 60, songs: {}, artists: {} });
  assert.deepEqual(stats.genres, {});
  const withGenres = normalizeStats({ genres: { Pop: 120, Bozuk: { seconds: 'x', plays: -2 } } });
  assert.equal(withGenres.genres.Pop.seconds, 120);
  // Tamamen sıfırlanan (bozuk) tür kaydı — sanatçılarda olduğu gibi — elenir.
  assert.equal(withGenres.genres.Bozuk, undefined);
  assert.equal(getTopGenres(withGenres, 5).length, 1);
});

test('tamamlanan parça tek çalma sayılır, bitişte yalnızca süre eklenir', () => {
  // Parça başlangıcında 1 çalma kaydı düşülür (0 sn)...
  let stats = recordSongPlay(emptyStats(), songA, 0);
  assert.equal(stats.totalPlays, 1);
  // ...parça doğal bitince ikinci bir çalma sayılmaz, süre eklenir.
  stats = addListeningSeconds(stats, songA, 184);
  assert.equal(stats.totalPlays, 1);
  assert.equal(stats.songs['1'].plays, 1);
  assert.equal(stats.songs['1'].seconds, 184);
  assert.equal(stats.totalSeconds, 184);
  assert.equal(stats.artists['Mert Demir'].plays, 1);
  assert.equal(stats.artists['Mert Demir'].seconds, 184);
  assert.equal(stats.genres.Pop.seconds, 184);
});

test('ara geçişte çalma sayısı artmaz, kısmi süre eklenir', () => {
  let stats = recordSongPlay(emptyStats(), songA, 0);
  stats = addListeningSeconds(stats, songA, 45);
  assert.equal(stats.totalPlays, 1);
  assert.equal(stats.songs['1'].seconds, 45);
});

test('addListeningSeconds bilinmeyen parçada kayıt açar ama çalma saymaz', () => {
  const stats = addListeningSeconds(emptyStats(), { id: '7', title: 'Yeni', artist: 'X', genre: 'Pop' }, 30);
  assert.equal(stats.totalPlays, 0);
  assert.equal(stats.songs['7'].seconds, 30);
  assert.equal(stats.songs['7'].plays, 0);
  assert.equal(stats.genres.Pop.seconds, 30);
});

test('formatListeningTime saat, dakika ve saniye formatlar', () => {
  assert.equal(formatListeningTime(9600), '2 sa 40 dk');
  assert.equal(formatListeningTime(300), '5 dk');
  assert.equal(formatListeningTime(45), '45 sn');
  assert.equal(formatListeningTime(-5), '0 sn');
});
test('günlük ve saatlik dinleme kayıtları oluşturulur', () => {
  const at = new Date(2026, 3, 10, 22, 15);
  let stats = recordSongPlay(emptyStats(), songA, 30, at);
  stats = addListeningSeconds(stats, songA, 90, at);
  assert.equal(getLocalDateKey(at), '2026-04-10');
  assert.equal(stats.daily['2026-04-10'].plays, 1);
  assert.equal(stats.daily['2026-04-10'].seconds, 120);
  assert.equal(stats.hourly[22].plays, 1);
  assert.equal(stats.hourly[22].seconds, 120);
});

test('eski v1 istatistikleri kaybolmadan v2 yapısına taşınır', () => {
  const old = { version: 1, totalSeconds: 500, totalPlays: 4, songs: {}, artists: {}, genres: {} };
  const stats = normalizeStats(old);
  assert.equal(stats.version, 2);
  assert.equal(stats.totalSeconds, 500);
  assert.equal(stats.totalPlays, 4);
  assert.equal(stats.hourly.length, 24);
  assert.deepEqual(stats.daily, {});
});

test('haftalık karşılaştırma ve aktif saat hesaplanır', () => {
  const now = new Date(2026, 3, 10, 12);
  let stats = recordSongPlay(emptyStats(), songA, 600, new Date(2026, 3, 9, 21));
  stats = recordSongPlay(stats, songB, 300, new Date(2026, 3, 10, 8));
  stats = recordSongPlay(stats, songC, 200, new Date(2026, 3, 3, 8));
  const insights = getListeningInsights(stats, now);
  assert.equal(insights.weekSeconds, 900);
  assert.equal(insights.previousWeekSeconds, 200);
  assert.equal(insights.weekChangePercent, 350);
  assert.equal(insights.peakHour, 21);
  assert.equal(insights.week.length, 7);
});

test('dinleme serisi bugün henüz çalma yoksa dünden devam eder', () => {
  const now = new Date(2026, 3, 10, 12);
  let stats = recordSongPlay(emptyStats(), songA, 60, new Date(2026, 3, 8, 12));
  stats = recordSongPlay(stats, songA, 60, new Date(2026, 3, 9, 12));
  const insights = getListeningInsights(stats, now);
  assert.equal(insights.currentStreak, 2);
  assert.equal(insights.bestStreak, 2);
  assert.equal(insights.activeDays, 2);
});

test('kişisel dinleyici profili ve paylaşım metni gerçek veriden üretilir', () => {
  const now = new Date(2026, 3, 10, 12);
  const stats = recordSongPlay(emptyStats(), songA, 60, new Date(2026, 3, 10, 23));
  const insights = getListeningInsights(stats, now);
  assert.equal(insights.personality.title, 'Gece Kuşu');
  const shareText = buildListeningShareText(stats, now);
  assert.match(shareText, /Gece Kuşu/);
  assert.match(shareText, /Mert Demir/);
  assert.match(shareText, /Pop/);
});
