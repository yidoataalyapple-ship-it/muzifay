import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import mobileAds, {
  AdEventType,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';

const AdsContext = createContext({});
const AD_FREE_KEY = 'adFreeUntil';
const REWARD_DURATION = 30 * 60 * 1000;
// Google Mobile Ads SDK baslatmasi agir bir islem; ilk cizimi (cold start)
// engellememesi icin uygulama acildiktan bir sure sonra calistirilir.
const ADS_INIT_DELAY_MS = 3000;
const REWARDED_UNIT_ID = __DEV__
  ? TestIds.REWARDED
  : 'ca-app-pub-4492429510539065/18990893';

export const AdsProvider = ({ children }) => {
  const [rewardedLoaded, setRewardedLoaded] = useState(false);
  const [adFreeUntil, setAdFreeUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const rewardedRef = useRef(null);
  const adFreeUntilRef = useRef(0);

  useEffect(() => {
    AsyncStorage.getItem(AD_FREE_KEY).then((value) => {
      const until = Number(value) || 0;
      if (until > Date.now()) {
        adFreeUntilRef.current = until;
        setAdFreeUntil(until);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!adFreeUntil) {return undefined;}
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, [adFreeUntil]);

  useEffect(() => {
    let active = true;
    const unsubscribers = [];

    const prepareRewardedAd = async () => {
      try {
        await mobileAds().initialize();
        if (!active) {return;}
        const rewarded = RewardedAd.createForAdRequest(REWARDED_UNIT_ID, {
          requestNonPersonalizedAdsOnly: true,
        });
        rewardedRef.current = rewarded;

        unsubscribers.push(rewarded.addAdEventListener(AdEventType.LOADED, () => {
          if (active) {setRewardedLoaded(true);}
        }));
        unsubscribers.push(rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
          const until = Math.max(Date.now(), adFreeUntilRef.current) + REWARD_DURATION;
          adFreeUntilRef.current = until;
          setAdFreeUntil(until);
          setNow(Date.now());
          AsyncStorage.setItem(AD_FREE_KEY, String(until)).catch(() => {});
        }));
        unsubscribers.push(rewarded.addAdEventListener(AdEventType.CLOSED, () => {
          if (!active) {return;}
          setRewardedLoaded(false);
          rewarded.load();
        }));
        unsubscribers.push(rewarded.addAdEventListener(AdEventType.ERROR, () => {
          if (active) {setRewardedLoaded(false);}
        }));
        rewarded.load();
      } catch (error) {
        console.warn('Reklam hizmeti başlatılamadı:', error);
        if (active) {setRewardedLoaded(false);}
      }
    };

    const initTimer = setTimeout(prepareRewardedAd, ADS_INIT_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(initTimer);
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      rewardedRef.current = null;
    };
  }, []);

  const showRewarded = () => {
    if (!rewardedRef.current || !rewardedLoaded) {return false;}
    rewardedRef.current.show();
    return true;
  };

  const isAdFree = adFreeUntil > now;
  const adFreeMinutes = isAdFree ? Math.ceil((adFreeUntil - now) / 60000) : 0;

  const value = {
    rewardedLoaded,
    showRewarded,
    isAdFree,
    adFreeUntil,
    adFreeMinutes,
  };

  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
};

export const useAds = () => useContext(AdsContext);
