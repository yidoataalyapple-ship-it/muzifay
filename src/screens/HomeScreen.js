import React, { useMemo } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';
import SongListItem from '../components/SongListItem';
import AlbumCard from '../components/AlbumCard';
import GradientBackground from '../components/GradientBackground';
import SmartMixCard from '../components/SmartMixCard';
import { recommendSongs } from '../utils/recommendations';
import { buildSmartMixes } from '../utils/smartMixes';

const HomeScreen = ({ navigation }) => {
  const { Colors, Gradients, theme } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const {
    songs,
    albums,
    localSongs,
    currentSong,
    playSong,
    getLikedSongsList,
    recentSongs,
    listeningStats,
  } = useMusic();

  const recentSongsList = recentSongs.length ? recentSongs.slice(0, 6) : songs.slice(0, 6);
  const likedSongsList = useMemo(() => getLikedSongsList(), [getLikedSongsList]);
  const catalog = useMemo(() => [...songs, ...localSongs], [songs, localSongs]);
  const smartMixes = useMemo(() => buildSmartMixes({
    songs: catalog,
    likedSongs: likedSongsList,
    recentSongs,
    listeningStats,
  }), [catalog, likedSongsList, recentSongs, listeningStats]);
  const suggestions = useMemo(() => recommendSongs({
    songs: catalog,
    likedIds: likedSongsList.map((song) => song.id),
    recentIds: recentSongs.map((song) => song.id),
    limit: 5,
  }), [catalog, likedSongsList, recentSongs]);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) {return 'Günaydın';}
    if (hour < 18) {return 'İyi günler';}
    return 'İyi akşamlar';
  };

  const handleAlbumPress = (album) => {
    const albumSongs = songs.filter((song) => album.songs.includes(song.id));
    if (albumSongs.length) {playSong(albumSongs[0], albumSongs);}
  };

  const handleMixPress = (mix, openPlayer = false) => {
    if (!mix.songs.length) {return;}
    playSong(mix.songs[0], mix.songs);
    if (openPlayer) {navigation.navigate('Player');}
  };

  return (
    <GradientBackground colors={Gradients.dark}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} backgroundColor={Colors.background} />
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.greeting}>{greeting()}</Text>
            <Text style={styles.subtitle}>Bugün kulağına iyi gelecekler burada.</Text>
          </View>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
            accessibilityLabel="Ayarları aç"
          >
            <Ionicons name="settings-outline" size={23} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {smartMixes.length > 0 && (
            <Animated.View entering={FadeInUp.duration(280)} style={styles.featuredMix}>
              <View style={styles.personalizedLabel}>
                <View style={styles.liveDot} />
                <Text style={styles.personalizedText}>SENİN İÇİN HER GÜN YENİLENİR</Text>
              </View>
              <SmartMixCard mix={smartMixes[0]} featured onPress={() => handleMixPress(smartMixes[0], true)} />
            </Animated.View>
          )}

          <Animated.View entering={FadeIn.delay(80)}>
            <View style={styles.quickAccess}>
              {recentSongsList.map((song) => (
                <TouchableOpacity
                  key={song.id}
                  style={[styles.quickItem, currentSong?.id === song.id && styles.quickItemActive]}
                  onPress={() => playSong(song, recentSongsList)}
                  activeOpacity={0.75}
                >
                  <View style={styles.quickItemContent}>
                    <Ionicons
                      name={currentSong?.id === song.id ? 'volume-medium' : 'musical-note'}
                      size={14}
                      color={currentSong?.id === song.id ? Colors.primary : Colors.textSecondary}
                      style={styles.quickIcon}
                    />
                    <Text style={styles.quickItemText} numberOfLines={1}>{song.title}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>

          {smartMixes.length > 1 && (
            <Animated.View entering={FadeInUp.delay(100)} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Moduna göre</Text>
                  <Text style={styles.sectionCaption}>Tek dokunuşla kesintisiz bir akış başlat.</Text>
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
                {smartMixes.slice(1).map((mix) => (
                  <SmartMixCard key={mix.id} mix={mix} onPress={() => handleMixPress(mix)} />
                ))}
              </ScrollView>
            </Animated.View>
          )}

          {recentSongs.length > 0 && (
            <Animated.View entering={FadeInUp.delay(140)} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Yakında çalınan</Text>
                <TouchableOpacity onPress={() => navigation.navigate('RecentSongs')} style={styles.seeAllButton}>
                  <Text style={styles.seeAll}>Tümü</Text>
                  <Ionicons name="chevron-forward" size={15} color={Colors.primaryLight} />
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
                {recentSongs.slice(0, 10).map((song) => (
                  <TouchableOpacity
                    key={`recent-${song.id}`}
                    style={styles.recentCard}
                    onPress={() => playSong(song, recentSongs)}
                    activeOpacity={0.8}
                  >
                    <Image source={{ uri: song.cover }} style={styles.recentCover} />
                    <Text style={styles.recentCardTitle} numberOfLines={1}>{song.title}</Text>
                    <Text style={styles.recentCardArtist} numberOfLines={1}>{song.artist}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </Animated.View>
          )}

          <Animated.View entering={FadeInUp.delay(170)} style={styles.section}>
            <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Albümler</Text></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
              {albums.map((album) => <AlbumCard key={album.id} album={album} onPress={handleAlbumPress} />)}
            </ScrollView>
          </Animated.View>

          {suggestions.length > 0 && (
            <Animated.View entering={FadeInUp.delay(200)} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Sana özel öneriler</Text>
                  <Text style={styles.sectionCaption}>Beğendiğin sanatçılardan yeni bir adım.</Text>
                </View>
              </View>
              {suggestions.map((song, index) => (
                <SongListItem key={song.id} song={song} index={index + 1} queue={suggestions} />
              ))}
            </Animated.View>
          )}

          {likedSongsList.length > 0 && (
            <Animated.View entering={FadeInUp.delay(220)} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Beğenilen şarkılar</Text>
                <TouchableOpacity onPress={() => navigation.navigate('LikedSongs')} style={styles.seeAllButton}>
                  <Text style={styles.seeAll}>Tümü</Text>
                  <Ionicons name="chevron-forward" size={15} color={Colors.primaryLight} />
                </TouchableOpacity>
              </View>
              {likedSongsList.slice(0, 4).map((song, index) => (
                <SongListItem key={song.id} song={song} index={index + 1} queue={likedSongsList} />
              ))}
            </Animated.View>
          )}

          <Animated.View entering={FadeInUp.delay(240)} style={styles.section}>
            <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Tüm şarkılar</Text></View>
            {songs.map((song, index) => (
              <SongListItem key={song.id} song={song} index={index + 1} queue={songs} />
            ))}
          </Animated.View>
          <View style={styles.bottomPadding} />
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 },
  headerCopy: { flex: 1, paddingRight: 12 },
  greeting: { color: Colors.textPrimary, fontSize: 27, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { color: Colors.textSecondary, fontSize: 13, marginTop: 4 },
  settingsButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  scrollContent: { paddingTop: 8 },
  featuredMix: { paddingHorizontal: 20, marginBottom: 22 },
  personalizedLabel: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 7 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primaryLight },
  personalizedText: { color: Colors.primaryLight, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  quickAccess: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 8, marginBottom: 26 },
  quickItem: { width: '48%', backgroundColor: Colors.surface, borderRadius: 7, overflow: 'hidden' },
  quickItemActive: { backgroundColor: Colors.surfaceHighlight },
  quickItemContent: { minHeight: 46, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  quickIcon: { marginRight: 8 },
  quickItemText: { color: Colors.textPrimary, fontSize: 12, fontWeight: '600', flex: 1 },
  section: { marginBottom: 27 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 13 },
  sectionTitle: { color: Colors.textPrimary, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  sectionCaption: { color: Colors.textMuted, fontSize: 11, marginTop: 3 },
  seeAllButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', paddingLeft: 12 },
  seeAll: { color: Colors.primaryLight, fontSize: 12, fontWeight: '700' },
  horizontalList: { paddingHorizontal: 20 },
  recentCard: { width: 132, marginRight: 13 },
  recentCover: { width: 132, height: 132, borderRadius: 14, backgroundColor: Colors.surfaceHighlight, marginBottom: 9 },
  recentCardTitle: { color: Colors.textPrimary, fontSize: 13, fontWeight: '700' },
  recentCardArtist: { color: Colors.textSecondary, fontSize: 11, marginTop: 3 },
  bottomPadding: { height: 90 },
});

export default HomeScreen;
