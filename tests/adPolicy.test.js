import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canShowInterstitial,
  getInterstitialUnitId,
  getRecentAdEvents,
  INTERSTITIAL_MAX_PER_DAY,
  INTERSTITIAL_MIN_INTERVAL_MS,
  shouldRequestNonPersonalizedAds,
} from '../src/utils/adPolicy.js';

const now = new Date('2026-06-01T12:00:00Z').getTime();
const unitId = 'ca-app-pub-4492429510539065/1234567890';

test('üretim geçiş reklamı yalnızca geçerli ve platforma ait kimlikle etkinleşir', () => {
  assert.equal(getInterstitialUnitId({ isDevelopment: false, platform: 'android', androidUnitId: unitId }), unitId);
  assert.equal(getInterstitialUnitId({ isDevelopment: false, platform: 'ios', iosUnitId: unitId }), unitId);
  assert.equal(getInterstitialUnitId({ isDevelopment: false, platform: 'android', androidUnitId: 'invalid' }), null);
  assert.equal(getInterstitialUnitId({ isDevelopment: false, platform: 'android' }), null);
  assert.equal(getInterstitialUnitId({ isDevelopment: true, platform: 'android' }), 'test-interstitial');
});

test('GDPR izin seçimleri kişiselleştirme kararını belirler', () => {
  assert.equal(shouldRequestNonPersonalizedAds({ gdprApplies: false }), false);
  assert.equal(shouldRequestNonPersonalizedAds({ gdprApplies: true, userChoices: {} }), true);
  assert.equal(shouldRequestNonPersonalizedAds({ gdprApplies: true, userChoices: { selectPersonalisedAds: true, createAPersonalisedAdsProfile: true } }), false);
  assert.equal(shouldRequestNonPersonalizedAds({ gdprApplies: true, userChoices: { selectPersonalisedAds: true } }), true);
});

test('geçiş reklamı müzik, reklamsız süre ve yükleme durumunu gözetir', () => {
  const base = { isAdFree: false, adsReady: true, isLoaded: true, unitId, now, events: [] };
  assert.equal(canShowInterstitial(base), true);
  assert.equal(canShowInterstitial({ ...base, isPlaying: true }), false);
  assert.equal(canShowInterstitial({ ...base, isAdFree: true }), false);
  assert.equal(canShowInterstitial({ ...base, adsReady: false }), false);
  assert.equal(canShowInterstitial({ ...base, isLoaded: false }), false);
});

test('gösterimler arasında bekleme ve 24 saatlik üst sınır uygulanır', () => {
  const base = { isAdFree: false, adsReady: true, isLoaded: true, unitId, now };
  assert.equal(canShowInterstitial({ ...base, events: [now - INTERSTITIAL_MIN_INTERVAL_MS + 1] }), false);
  assert.equal(canShowInterstitial({ ...base, events: [now - INTERSTITIAL_MIN_INTERVAL_MS] }), true);
  const fullEvents = Array.from({ length: INTERSTITIAL_MAX_PER_DAY }, (_, index) => now - (index + 1) * 60 * 60 * 1000);
  assert.equal(canShowInterstitial({ ...base, events: fullEvents }), false);
});

test('eski ve gelecek tarihli reklam kayıtları temizlenir', () => {
  const events = [now - 25 * 60 * 60 * 1000, now + 1000, now - 60 * 60 * 1000, 'bozuk'];
  assert.deepEqual(getRecentAdEvents(events, now), [now - 60 * 60 * 1000]);
});
