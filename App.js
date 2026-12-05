import React, { useCallback, useEffect } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider } from './src/context/AuthContext';
import { MusicProvider } from './src/context/MusicContext';
import { AdsProvider } from './src/context/AdsContext';
import { SettingsProvider, useTheme } from './src/context/SettingsContext';
import AppNavigator from './src/navigation/AppNavigator';
import ErrorBoundary from './src/components/ErrorBoundary';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Son care: hidrasyon ne olursa olsun splash bu sureden uzun asili kalamaz.
const SPLASH_FALLBACK_MS = 8000;

const ThemedApp = () => {
  const { Colors, theme, isHydrated } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);

  // Splash yalnizca ilk layout aninda gizlenmeye calisiliyordu.
  // Hidrasyon (AsyncStorage okuma) layout'dan sonra biterse ekran sonsuza dek
  // splash'te kaliyordu; bu da "uygulama acilmiyor / cok yavas aciliyor" sikayetine yol aciyordu.
  useEffect(() => {
    if (isHydrated) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isHydrated]);

  useEffect(() => {
    const fallback = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, SPLASH_FALLBACK_MS);
    return () => clearTimeout(fallback);
  }, []);

  const onLayoutRootView = useCallback(() => {
    if (isHydrated) {SplashScreen.hideAsync().catch(() => {});}
  }, [isHydrated]);

  return (
    <SafeAreaProvider onLayout={onLayoutRootView}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} backgroundColor={Colors.background} />
      {isHydrated && (
        <ErrorBoundary>
          <AdsProvider>
            <AuthProvider>
              <MusicProvider>
                <View style={styles.container}>
                  <AppNavigator />
                </View>
              </MusicProvider>
            </AuthProvider>
          </AdsProvider>
        </ErrorBoundary>
      )}
    </SafeAreaProvider>
  );
};

export default function App() {
  return (
    <SettingsProvider>
      <ThemedApp />
    </SettingsProvider>
  );
}

const createStyles = (Colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
