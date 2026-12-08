import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/SettingsContext';
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import LibraryScreen from '../screens/LibraryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PlayerScreen from '../screens/PlayerScreen';
import LocalMusicScreen from '../screens/LocalMusicScreen';
import LikedSongsScreen from '../screens/LikedSongsScreen';
import RecentSongsScreen from '../screens/RecentSongsScreen';
import PlaylistDetailScreen from '../screens/PlaylistDetailScreen';
import SettingsScreen from '../screens/SettingsScreen';
import PodcastsScreen from '../screens/PodcastsScreen';
import ListeningInsightsScreen from '../screens/ListeningInsightsScreen';
import MiniPlayer from '../components/MiniPlayer';
import AdBanner from '../components/AdBanner';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const TabNavigator = () => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const screenOptions = React.useMemo(() => ({
    tabBarStyle: {
      backgroundColor: Colors.background,
      borderTopWidth: 1,
      borderTopColor: Colors.divider,
      height: 62,
      paddingBottom: 8,
      paddingTop: 8,
    },
    tabBarActiveTintColor: Colors.primary,
    tabBarInactiveTintColor: Colors.tabInactive,
    tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
    headerShown: false,
  }), [Colors]);

  return (
    <View style={styles.container}>
      <Tab.Navigator screenOptions={screenOptions}>
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarLabel: 'Ana Sayfa',
            tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="Search"
          component={SearchScreen}
          options={{
            tabBarLabel: 'Keşfet',
            tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="LocalMusic"
          component={LocalMusicScreen}
          options={{
            tabBarLabel: 'İndirilenler',
            tabBarIcon: ({ color, size }) => <Ionicons name="download" size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="Library"
          component={LibraryScreen}
          options={{
            tabBarLabel: 'Kitaplığın',
            tabBarIcon: ({ color, size }) => <Ionicons name="library" size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarLabel: 'Profil',
            tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
          }}
        />
      </Tab.Navigator>
      <MiniPlayer />
      <AdBanner />
    </View>
  );
};

const AppNavigator = () => {
  const { Colors, theme } = useTheme();
  const navigationTheme = React.useMemo(() => ({
    dark: theme.isDark,
    colors: {
      primary: Colors.primary,
      background: Colors.background,
      card: Colors.surface,
      text: Colors.textPrimary,
      border: Colors.divider,
      notification: Colors.primary,
    },
  }), [Colors, theme.isDark]);

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false, cardStyle: { backgroundColor: Colors.background } }}>
        <Stack.Screen name="Main" component={TabNavigator} />
        <Stack.Screen name="Player" component={PlayerScreen} options={{ presentation: 'modal', animationEnabled: true }} />
        <Stack.Screen name="LikedSongs" component={LikedSongsScreen} options={{ animationEnabled: true }} />
        <Stack.Screen name="RecentSongs" component={RecentSongsScreen} options={{ animationEnabled: true }} />
        <Stack.Screen name="PlaylistDetail" component={PlaylistDetailScreen} options={{ animationEnabled: true }} />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ animationEnabled: true }} />
        <Stack.Screen name="Podcasts" component={PodcastsScreen} options={{ animationEnabled: true }} />
        <Stack.Screen name="ListeningInsights" component={ListeningInsightsScreen} options={{ animationEnabled: true }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});

export default AppNavigator;
