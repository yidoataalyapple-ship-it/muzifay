export const INTERSTITIAL_MIN_INTERVAL_MS = 4 * 60 * 1000;
export const INTERSTITIAL_MAX_PER_DAY = 3;
export const INTERSTITIAL_WINDOW_MS = 24 * 60 * 60 * 1000;

export const isValidAdMobUnitId = (value) => /^ca-app-pub-\d{16}\/\d{10}$/.test(String(value || ''));

export const getInterstitialUnitId = ({ isDevelopment, platform, androidUnitId, iosUnitId }) => {
  if (isDevelopment) {return 'test-interstitial';}
  const value = platform === 'ios' ? iosUnitId : androidUnitId;
  return isValidAdMobUnitId(value) ? value : null;
};

export const shouldRequestNonPersonalizedAds = ({ gdprApplies, userChoices = {} }) => {
  if (!gdprApplies) {return false;}
  return !(userChoices.selectPersonalisedAds && userChoices.createAPersonalisedAdsProfile);
};

export const getRecentAdEvents = (events, now = Date.now()) => (
  (Array.isArray(events) ? events : [])
    .map(Number)
    .filter((timestamp) => Number.isFinite(timestamp) && timestamp > 0 && timestamp <= now)
    .filter((timestamp) => now - timestamp < INTERSTITIAL_WINDOW_MS)
    .sort((a, b) => a - b)
);

export const canShowInterstitial = ({
  isAdFree,
  adsReady,
  isLoaded,
  isPlaying = false,
  unitId,
  events = [],
  now = Date.now(),
}) => {
  if (isAdFree || !adsReady || !isLoaded || isPlaying || !unitId) {return false;}
  const recentEvents = getRecentAdEvents(events, now);
  if (recentEvents.length >= INTERSTITIAL_MAX_PER_DAY) {return false;}
  const lastShownAt = recentEvents[recentEvents.length - 1] || 0;
  return !lastShownAt || now - lastShownAt >= INTERSTITIAL_MIN_INTERVAL_MS;
};
