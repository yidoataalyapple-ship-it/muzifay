import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync } from 'expo-audio';
import { getTheme, THEMES } from '../theme/themes';

const SETTINGS_KEY = '@muzifay/app-settings-v1';

export const DEFAULT_SETTINGS = {
  themeId: 'purple',
  autoplay: true,
  backgroundPlayback: true,
  duckOthers: true,
  streamOnCellular: true,
  wifiOnlyDownloads: true,
};

const SettingsContext = createContext(null);

const hydrateSettings = (stored) => {
  if (!stored || typeof stored !== 'object') {return DEFAULT_SETTINGS;}
  return Object.keys(DEFAULT_SETTINGS).reduce((result, key) => {
    if (key === 'themeId') {
      result[key] = THEMES.some((theme) => theme.id === stored[key]) ? stored[key] : DEFAULT_SETTINGS[key];
    } else {
      result[key] = typeof stored[key] === 'boolean' ? stored[key] : DEFAULT_SETTINGS[key];
    }
    return result;
  }, { ...DEFAULT_SETTINGS });
};

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isHydrated, setIsHydrated] = useState(false);
  const settingsRef = useRef(DEFAULT_SETTINGS);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((value) => {
        if (!active || !value) {return;}
        try {
          const restored = hydrateSettings(JSON.parse(value));
          settingsRef.current = restored;
          setSettings(restored);
        } catch {
          // Bozuk kayıt yerine güvenli varsayılanlar kullanılır.
        }
      })
      .catch((error) => console.warn('Ayarlar yüklenemedi:', error))
      .finally(() => { if (active) {setIsHydrated(true);} });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    // expo-audio modu: eski expo-av alan adlarinin karsiligi
    // (allowsRecordingIOS -> allowsRecording, staysActiveInBackground ->
    // shouldPlayInBackground, playsInSilentModeIOS -> playsInSilentMode,
    // shouldDuckAndroid/playThroughEarpieceAndroid -> interruptionMode /
    // shouldRouteThroughEarpiece) kullanilir.
    setAudioModeAsync({
      allowsRecording: false,
      shouldPlayInBackground: settings.backgroundPlayback,
      playsInSilentMode: true,
      interruptionMode: settings.duckOthers ? 'duckOthers' : 'doNotMix',
      interruptionModeAndroid: settings.duckOthers ? 'duckOthers' : 'doNotMix',
      shouldRouteThroughEarpiece: false,
    }).catch((error) => console.warn('Ses modu ayarlanamadı:', error));
  }, [settings.backgroundPlayback, settings.duckOthers]);

  const persistSettings = useCallback(async (nextSettings) => {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(nextSettings));
  }, []);

  const updateSetting = useCallback(async (key, value) => {
    if (!(key in DEFAULT_SETTINGS)) {return false;}
    if (key !== 'themeId' && typeof value !== 'boolean') {return false;}
    if (key === 'themeId' && !THEMES.some((theme) => theme.id === value)) {return false;}

    const previous = settingsRef.current;
    const next = { ...previous, [key]: value };
    settingsRef.current = next;
    setSettings(next);
    try {
      await persistSettings(next);
      return true;
    } catch (error) {
      settingsRef.current = previous;
      setSettings(previous);
      throw new Error('Ayar cihaza kaydedilemedi. Tekrar deneyin.');
    }
  }, [persistSettings]);

  const resetSettings = useCallback(async () => {
    const previous = settingsRef.current;
    settingsRef.current = DEFAULT_SETTINGS;
    setSettings(DEFAULT_SETTINGS);
    try {
      await persistSettings(DEFAULT_SETTINGS);
      return true;
    } catch (error) {
      settingsRef.current = previous;
      setSettings(previous);
      throw new Error('Varsayılan ayarlar kaydedilemedi. Tekrar deneyin.');
    }
  }, [persistSettings]);

  const theme = useMemo(() => getTheme(settings.themeId), [settings.themeId]);
  const value = useMemo(() => ({
    Colors: theme.colors,
    Gradients: theme.gradients,
    theme,
    themes: THEMES,
    settings,
    isHydrated,
    updateSetting,
    resetSettings,
  }), [theme, settings, isHydrated, updateSetting, resetSettings]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {throw new Error('useSettings, SettingsProvider içinde kullanılmalıdır.');}
  return context;
};

// Bileşenlerde kısa ve tutarlı tema kullanımı.
export const useTheme = useSettings;
