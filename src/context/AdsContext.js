import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import mobileAds, {
  AdEventType,
  AdsConsent,
  AppOpenAd,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import {
  canShowInterstitial,
  getInterstitialUnitId,
  getRecentAdEvents,
  shouldRequestNonPersonalizedAds,
} from '../utils/adPolicy';

const AdsContext = createContext({});
const AD_FREE_KEY = 'adFreeUntil';
const INTERSTITIAL_EVENTS_KEY = 'interstitialAdEventsV1';
const REWARD_DURATION = 30 * 60 * 1000;
const ADS_INIT_DELAY_MS = 3000;
const REWARDED_UNIT_ID = __DEV__
  ? TestIds.REWARDED
  : 'ca-app-pub-4492429510539065/3632023478';
const DEFAULT_INTERSTITIAL_UNIT_ID = 'ca-app-pub-4492429510539065/8884350154';
const INTERSTITIAL_UNIT_ID = getInterstitialUnitId({
  isDevelopment: __DEV__,
  platform: Platform.OS,
  androidUnitId: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID || DEFAULT_INTERSTITIAL_UNIT_ID,
  iosUnitId: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS || DEFAULT_INTERSTITIAL_UNIT_ID,
});
const APP_OPEN_UNIT_ID = __DEV__
  ? TestIds.APP_OPEN
  : 'ca-app-pub-4492429510539065/2454673178';

export const AdsProvider = ({ children }) => {
  const [rewardedLoaded, setRewardedLoaded] = useState(false);
  const [interstitialLoaded, setInterstitialLoaded] = useState(false);
  const [appOpenLoaded, setAppOpenLoaded] = useState(false);
  const [adsReady, setAdsReady] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);
  const [adRequestOptions, setAdRequestOptions] = useState({ requestNonPersonalizedAdsOnly: true });
  const [consentRevision, setConsentRevision] = useState(0);
  const [adFreeUntil, setAdFreeUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const rewardedRef = useRef(null);
  const interstitialRef = useRef(null);
  const appOpenRef = useRef(null);
  // LOADED olayı state güncellemesinden önce senkron okunabilsin diye ref yedeği tutulur.
  const appOpenLoadedRef = useRef(false);
  // Uygulama soğuk açılışında App Open reklamı yüklenir yüklemez gösterilir.
  const coldStartPendingRef = useRef(true);
  const adFreeUntilRef = useRef(0);
  const interstitialEventsRef = useRef([]);
  const sdkInitializedRef = useRef(false);
  // App Open reklamı AppState/LOADED olaylarından çağrılır; güncel kapanışı tutmak için ref.
  const showAppOpenRef = useRef(() => {});

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(AD_FREE_KEY),
      AsyncStorage.getItem(INTERSTITIAL_EVENTS_KEY),
    ]).then(([adFreeValue, eventsValue]) => {
      const until = Number(adFreeValue) || 0;
      if (until > Date.now()) {
        adFreeUntilRef.current = until;
        setAdFreeUntil(until);
      }
      try {interstitialEventsRef.current = getRecentAdEvents(JSON.parse(eventsValue || '[]'));} catch {interstitialEventsRef.current = [];}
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
    setAdsReady(false);
    setRewardedLoaded(false);
    setInterstitialLoaded(false);
    setAppOpenLoaded(false);
    appOpenLoadedRef.current = false;

    const prepareRewardedAd = (requestOptions) => {
      const rewarded = RewardedAd.createForAdRequest(REWARDED_UNIT_ID, requestOptions);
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
    };

    const prepareInterstitialAd = (requestOptions) => {
      if (!INTERSTITIAL_UNIT_ID) {return;}
      const interstitial = InterstitialAd.createForAdRequest(INTERSTITIAL_UNIT_ID, requestOptions);
      interstitialRef.current = interstitial;
      unsubscribers.push(interstitial.addAdEventListener(AdEventType.LOADED, () => {
        if (active) {setInterstitialLoaded(true);}
      }));
      unsubscribers.push(interstitial.addAdEventListener(AdEventType.CLOSED, () => {
        if (!active) {return;}
        setInterstitialLoaded(false);
        interstitial.load();
      }));
      unsubscribers.push(interstitial.addAdEventListener(AdEventType.ERROR, () => {
        if (active) {setInterstitialLoaded(false);}
      }));
      interstitial.load();
    };

    const prepareAppOpenAd = (requestOptions) => {
      const appOpen = AppOpenAd.createForAdRequest(APP_OPEN_UNIT_ID, requestOptions);
      appOpenRef.current = appOpen;
      unsubscribers.push(appOpen.addAdEventListener(AdEventType.LOADED, () => {
        if (!active) {return;}
        appOpenLoadedRef.current = true;
        setAppOpenLoaded(true);
        if (coldStartPendingRef.current) {
          coldStartPendingRef.current = false;
          showAppOpenRef.current();
        }
      }));
      unsubscribers.push(appOpen.addAdEventListener(AdEventType.CLOSED, () => {
        if (!active) {return;}
        appOpenLoadedRef.current = false;
        setAppOpenLoaded(false);
        appOpen.load();
      }));
      unsubscribers.push(appOpen.addAdEventListener(AdEventType.ERROR, () => {
        if (!active) {return;}
        appOpenLoadedRef.current = false;
        setAppOpenLoaded(false);
      }));
      appOpen.load();
    };

    const prepareAds = async () => {
      let consentInfo;
      try {
        consentInfo = await AdsConsent.gatherConsent();
      } catch (error) {
        // Önceki oturumdaki izin, resmî UMP akışına uygun olarak yedek durumdur.
        console.warn('Reklam izni güncellenemedi:', error);
        try {consentInfo = await AdsConsent.getConsentInfo();} catch {return;}
      }
      if (!active || !consentInfo?.canRequestAds) {return;}

      let gdprApplies = false;
      try {gdprApplies = await AdsConsent.getGdprApplies();} catch {gdprApplies = false;}
      let userChoices = {};
      if (gdprApplies) {
        try {userChoices = await AdsConsent.getUserChoices();} catch {userChoices = {};}
      }
      const requestOptions = {
        requestNonPersonalizedAdsOnly: shouldRequestNonPersonalizedAds({ gdprApplies, userChoices }),
      };
      if (!active) {return;}
      setAdRequestOptions(requestOptions);
      setPrivacyOptionsRequired(consentInfo.privacyOptionsRequirementStatus === 'REQUIRED');

      try {
        if (!sdkInitializedRef.current) {
          await mobileAds().initialize();
          sdkInitializedRef.current = true;
        }
        if (!active) {return;}
        // İzin öncesi gönderilen banner isteği olmaması için önce requestOptions
        // state'inin bir sonraki çizime uygulanmasını bekleriz.
        setTimeout(() => {
          if (!active) {return;}
          setAdsReady(true);
          prepareRewardedAd(requestOptions);
          prepareInterstitialAd(requestOptions);
          prepareAppOpenAd(requestOptions);
        }, 0);
      } catch (error) {
        console.warn('Reklam hizmeti başlatılamadı:', error);
      }
    };

    const initTimer = setTimeout(prepareAds, ADS_INIT_DELAY_MS);
    // Uygulama arka plandan ön plana geldiğinde (hot start) App Open reklamı göster.
    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {showAppOpenRef.current();}
    });
    return () => {
      active = false;
      clearTimeout(initTimer);
      appStateSubscription.remove();
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      rewardedRef.current = null;
      interstitialRef.current = null;
      appOpenRef.current = null;
    };
  }, [consentRevision]);

  const showRewarded = useCallback(() => {
    if (!rewardedRef.current || !rewardedLoaded) {return false;}
    rewardedRef.current.show().catch(() => setRewardedLoaded(false));
    return true;
  }, [rewardedLoaded]);

  const isAdFree = adFreeUntil > now;
  const adFreeMinutes = isAdFree ? Math.ceil((adFreeUntil - now) / 60000) : 0;

  const showInterstitialIfEligible = useCallback(({ isPlaying = false } = {}) => {
    const timestamp = Date.now();
    if (!canShowInterstitial({
      isAdFree,
      adsReady,
      isLoaded: interstitialLoaded,
      isPlaying,
      unitId: INTERSTITIAL_UNIT_ID,
      events: interstitialEventsRef.current,
      now: timestamp,
    })) {return false;}

    const events = [...getRecentAdEvents(interstitialEventsRef.current, timestamp), timestamp];
    interstitialEventsRef.current = events;
    AsyncStorage.setItem(INTERSTITIAL_EVENTS_KEY, JSON.stringify(events)).catch(() => {});
    setInterstitialLoaded(false);
    interstitialRef.current.show().catch(() => setInterstitialLoaded(false));
    return true;
  }, [adsReady, interstitialLoaded, isAdFree]);

  const showAppOpenIfEligible = useCallback(() => {
    const timestamp = Date.now();
    if (!canShowInterstitial({
      isAdFree,
      adsReady,
      isLoaded: appOpenLoadedRef.current,
      isPlaying: false,
      unitId: APP_OPEN_UNIT_ID,
      events: interstitialEventsRef.current,
      now: timestamp,
    })) {return false;}

    const events = [...getRecentAdEvents(interstitialEventsRef.current, timestamp), timestamp];
    interstitialEventsRef.current = events;
    AsyncStorage.setItem(INTERSTITIAL_EVENTS_KEY, JSON.stringify(events)).catch(() => {});
    appOpenLoadedRef.current = false;
    setAppOpenLoaded(false);
    appOpenRef.current.show().catch(() => setAppOpenLoaded(false));
    return true;
  }, [adsReady, isAdFree]);

  showAppOpenRef.current = showAppOpenIfEligible;

  const managePrivacy = useCallback(async () => {
    const info = await AdsConsent.showPrivacyOptionsForm();
    setPrivacyOptionsRequired(info.privacyOptionsRequirementStatus === 'REQUIRED');
    setConsentRevision((revision) => revision + 1);
    return info;
  }, []);

  const value = {
    rewardedLoaded,
    showRewarded,
    showInterstitialIfEligible,
    appOpenLoaded,
    showAppOpenIfEligible,
    managePrivacy,
    privacyOptionsRequired,
    adsReady,
    adRequestOptions,
    interstitialConfigured: Boolean(INTERSTITIAL_UNIT_ID),
    isAdFree,
    adFreeUntil,
    adFreeMinutes,
  };

  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
};

export const useAds = () => useContext(AdsContext);
