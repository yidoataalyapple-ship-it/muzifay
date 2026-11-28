import React, { useRef, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';

// Ekranlar
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import LibraryScreen from '../screens/LibraryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PlayerScreen from '../screens/PlayerScreen';
import LocalMusicScreen from '../screens/LocalMusicScreen';
import LikedSongsScreen from '../screens/LikedSongsScreen';
import RecentSongsScreen from '../screens/RecentSongsScreen';
import PlaylistDetailScreen from '../screens/PlaylistDetailScreen';

// Komponentler
import MiniPlayer from '../components/MiniPlayer';
import AdBanner from '../components/AdBanner';

// Hooks
import useAds from '../hooks/useAds';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const tabBarOptions = {
  tabBarStyle: {
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabBarActiveTintColor: Colors.primary,
  tabBarInactiveTintColor: Colors.tabInactive,
  tabBarLabelStyle: {
    fontSize: 11,
    fontWeight: '600',
  },
  headerShown: false,
};

const TabNavigator = () => {
  return (
    <View style={styles.container}>
      <Tab.Navigator screenOptions={tabBarOptions}>
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarLabel: 'Ana Sayfa',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Search"
          component={SearchScreen}
          options={{
            tabBarLabel: 'Ara',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="search" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="LocalMusic"
          component={LocalMusicScreen}
          options={{
            tabBarLabel: 'Cihazdan',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="folder-open" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Library"
          component={LibraryScreen}
          options={{
            tabBarLabel: 'Kitapligin',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="library" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarLabel: 'Profil',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person" size={size} color={color} />
            ),
          }}
        />
      </Tab.Navigator>
      <MiniPlayer />
      <AdBanner />
    </View>
  );
};

const AppNavigator = () => {
  const navigationRef = useNavigationContainerRef();
  const routeNameRef = useRef();
  const { showInterstitial } = useAds();
  const appOpenShown = useRef(false);

  // Uygulama acilisinda interstitial reklam goster
  useEffect(() => {
    if (!appOpenShown.current) {
      appOpenShown.current = true;
      // Kisa bir gecikle ile acilis reklamini goster
      const timer = setTimeout(() => {
        showInterstitial();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [showInterstitial]);

  // Navigation degisimlerini izle
  const handleStateChange = async () => {
    const previousRouteName = routeNameRef.current;
    const currentRouteName = navigationRef.getCurrentRoute()?.name;

    if (
      previousRouteName !== currentRouteName &&
      previousRouteName !== undefined
    ) {
      console.log(`Navigation: ${previousRouteName} -> ${currentRouteName}`);
    }

    routeNameRef.current = currentRouteName;
  };

  return (
    <NavigationContainer ref={navigationRef} onStateChange={handleStateChange}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: Colors.background },
        }}
      >
        <Stack.Screen name="Main" component={TabNavigator} />
        <Stack.Screen
          name="Player"
          component={PlayerScreen}
          options={{
            presentation: 'modal',
            animationEnabled: true,
          }}
        />
        <Stack.Screen
          name="LikedSongs"
          component={LikedSongsScreen}
          options={{
            animationEnabled: true,
          }}
        />
        <Stack.Screen
          name="RecentSongs"
          component={RecentSongsScreen}
          options={{
            animationEnabled: true,
          }}
        />
        <Stack.Screen
          name="PlaylistDetail"
          component={PlaylistDetailScreen}
          options={{
            animationEnabled: true,
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});

export default AppNavigator;
