import React, { useCallback } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider } from './src/context/AuthContext';
import { MusicProvider } from './src/context/MusicContext';
import { AdsProvider } from './src/context/AdsContext';
import { SettingsProvider, useTheme } from './src/context/SettingsContext';
import AppNavigator from './src/navigation/AppNavigator';

SplashScreen.preventAutoHideAsync().catch(() => {});

const ThemedApp = () => {
  const { Colors, theme, isHydrated } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);

  const onLayoutRootView = useCallback(() => {
    if (isHydrated) {SplashScreen.hideAsync().catch(() => {});}
  }, [isHydrated]);

  return (
    <SafeAreaProvider onLayout={onLayoutRootView}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} backgroundColor={Colors.background} />
      {isHydrated && (
        <AdsProvider>
          <AuthProvider>
            <MusicProvider>
              <View style={styles.container}>
                <AppNavigator />
              </View>
            </MusicProvider>
          </AuthProvider>
        </AdsProvider>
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
