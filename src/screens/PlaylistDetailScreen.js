import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/SettingsContext';
import { Share } from 'react-native';
import { useMusic } from '../context/MusicContext';
import { buildPlaylistExport } from '../utils/playlistTransfer';
import GradientBackground from '../components/GradientBackground';
import SongListItem from '../components/SongListItem';

const PlaylistDetailScreen = ({ navigation, route }) => {
  const { Colors, Gradients } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const { playlistId } = route.params;
  const {
    playlists,
    songs,
    localSongs,
    playSong,
    addSongToPlaylist,
    removeSongFromPlaylist,
  } = useMusic();
  const [pickerVisible, setPickerVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [addingId, setAddingId] = useState(null);

  const playlist = playlists.find((item) => item.id === playlistId);
  const playlistSongs = useMemo(() => playlist?.songs || [], [playlist]);
  const availableSongs = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('tr-TR');
    return [...songs, ...localSongs].filter((song) => {
      const alreadyAdded = playlistSongs.some((item) => item.id === song.id);
      const matches = !normalized || [song.title, song.artist, song.album]
        .filter(Boolean)
        .some((value) => value.toLocaleLowerCase('tr-TR').includes(normalized));
      return !alreadyAdded && matches;
    });
  }, [songs, localSongs, playlistSongs, query]);

  if (!playlist) {
    return (
      <GradientBackground colors={Gradients.dark}>
        <SafeAreaView style={styles.missingContainer}>
          <Text style={styles.emptyTitle}>Çalma listesi bulunamadı</Text>
          <TouchableOpacity style={styles.missingButton} onPress={() => navigation.goBack()}>
            <Text style={styles.missingButtonText}>Kitaplığa dön</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  const handleAdd = async (song) => {
    setAddingId(song.id);
    try {
      await addSongToPlaylist(playlistId, song);
    } catch (error) {
      Alert.alert('Eklenemedi', error.message);
    } finally {
      setAddingId(null);
    }
  };

  const handleRemove = (song) => {
    Alert.alert('Parçayı çıkar', `“${song.title}” bu listeden çıkarılsın mı?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkar',
        style: 'destructive',
        onPress: () => removeSongFromPlaylist(playlistId, song.id).catch((error) => Alert.alert('Hata', error.message)),
      },
    ]);
  };

  const handleShuffle = () => {
    if (!playlistSongs.length) {return;}
    const shuffled = [...playlistSongs].sort(() => Math.random() - 0.5);
    playSong(shuffled[0], shuffled);
  };

  return (
    <GradientBackground colors={Gradients.dark}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={28} color={Colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerActions}>
            {playlist ? (
              <TouchableOpacity
                style={styles.addHeaderButton}
                onPress={() => Share.share({ title: playlist.title, message: buildPlaylistExport(playlist) }).catch(() => {})}
                accessibilityLabel="Çalma listesini dışa aktar"
              >
                <Ionicons name="share-outline" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity style={styles.addHeaderButton} onPress={() => setPickerVisible(true)}>
              <Ionicons name="add" size={24} color={Colors.textPrimary} />
              <Text style={styles.addHeaderText}>Parça ekle</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.coverSection}>
            <LinearGradient colors={Gradients.main} style={styles.coverBorder}>
              <Image source={playlist.cover ? { uri: playlist.cover } : require('../../assets/icon.png')} style={styles.cover} />
            </LinearGradient>
            <Text style={styles.title}>{playlist.title}</Text>
            <Text style={styles.count}>{playlistSongs.length} parça</Text>
          </View>

          {playlistSongs.length > 0 && (
            <View style={styles.buttons}>
              <TouchableOpacity
                style={styles.playButton}
                onPress={() => playSong(playlistSongs[0], playlistSongs)}
              >
                <LinearGradient colors={Gradients.main} style={styles.playGradient}>
                  <Ionicons name="play" size={22} color="#FFFFFF" />
                  <Text style={styles.playText}>Oynat</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity style={styles.shuffleButton} onPress={handleShuffle}>
                <Ionicons name="shuffle" size={22} color={Colors.primary} />
                <Text style={styles.shuffleText}>Karıştır</Text>
              </TouchableOpacity>
            </View>
          )}

          {playlistSongs.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="musical-notes-outline" size={58} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>Bu liste henüz boş</Text>
              <Text style={styles.emptyText}>Katalogdan veya cihazınızdaki parçalardan ekleyin.</Text>
              <TouchableOpacity style={styles.emptyAddButton} onPress={() => setPickerVisible(true)}>
                <Text style={styles.emptyAddText}>İlk parçayı ekle</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.songList}>
              {playlistSongs.map((song, index) => (
                <SongListItem
                  key={song.id}
                  song={song}
                  index={index + 1}
                  queue={playlistSongs}
                  onOptionsPress={() => handleRemove(song)}
                />
              ))}
            </View>
          )}
          <View style={styles.bottomPadding} />
        </ScrollView>

        <Modal
          visible={pickerVisible}
          animationType="slide"
          onRequestClose={() => setPickerVisible(false)}
        >
          <GradientBackground colors={Gradients.dark}>
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>Parça ekle</Text>
                <TouchableOpacity style={styles.iconButton} onPress={() => setPickerVisible(false)}>
                  <Ionicons name="close" size={28} color={Colors.textPrimary} />
                </TouchableOpacity>
              </View>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={20} color={Colors.textSecondary} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Parça veya sanatçı ara"
                  placeholderTextColor={Colors.textMuted}
                  value={query}
                  onChangeText={setQuery}
                  autoCorrect={false}
                />
                {query.length > 0 && (
                  <TouchableOpacity onPress={() => setQuery('')} style={styles.clearButton}>
                    <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>
              <FlatList
                data={availableSongs}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.pickerList}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.availableSong}
                    onPress={() => handleAdd(item)}
                    disabled={addingId !== null}
                  >
                    <Image source={item.cover ? { uri: item.cover } : require('../../assets/icon.png')} style={styles.availableCover} />
                    <View style={styles.availableInfo}>
                      <Text style={styles.availableTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={styles.availableArtist} numberOfLines={1}>{item.artist}</Text>
                    </View>
                    <Ionicons
                      name={addingId === item.id ? 'hourglass-outline' : 'add-circle-outline'}
                      size={26}
                      color={Colors.primary}
                    />
                  </TouchableOpacity>
                )}
                ListEmptyComponent={(
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>Eklenebilecek başka parça bulunamadı.</Text>
                  </View>
                )}
              />
            </SafeAreaView>
          </GradientBackground>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerActions: { flexDirection: 'row' },
  addHeaderButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 4 },
  addHeaderText: { color: Colors.textPrimary, fontSize: 14, fontWeight: '600' },
  content: { paddingBottom: 30 },
  coverSection: { alignItems: 'center', paddingVertical: 18, paddingHorizontal: 24 },
  coverBorder: { padding: 3, borderRadius: 18, marginBottom: 18 },
  cover: { width: 150, height: 150, borderRadius: 15 },
  title: { color: Colors.textPrimary, fontSize: 26, fontWeight: 'bold', textAlign: 'center' },
  count: { color: Colors.textSecondary, fontSize: 14, marginTop: 6 },
  buttons: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginBottom: 22 },
  playButton: { flex: 1, borderRadius: 24, overflow: 'hidden' },
  playGradient: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  playText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  shuffleButton: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  shuffleText: { color: Colors.primary, fontSize: 16, fontWeight: '600' },
  songList: { marginTop: 4 },
  emptyContainer: { alignItems: 'center', paddingHorizontal: 40, paddingTop: 48 },
  emptyTitle: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold', marginTop: 14, textAlign: 'center' },
  emptyText: { color: Colors.textSecondary, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8 },
  emptyAddButton: { marginTop: 20, minHeight: 44, justifyContent: 'center', paddingHorizontal: 20 },
  emptyAddText: { color: Colors.primaryLight, fontSize: 15, fontWeight: '600' },
  pickerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  pickerTitle: { color: Colors.textPrimary, fontSize: 24, fontWeight: 'bold', marginLeft: 8 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: 12, paddingHorizontal: 14, marginHorizontal: 20, marginBottom: 12 },
  searchInput: { flex: 1, minHeight: 48, color: Colors.textPrimary, fontSize: 15, marginLeft: 10 },
  clearButton: { padding: 8 },
  pickerList: { paddingHorizontal: 20, paddingBottom: 30 },
  availableSong: { flexDirection: 'row', alignItems: 'center', minHeight: 68, paddingVertical: 8 },
  availableCover: { width: 48, height: 48, borderRadius: 6 },
  availableInfo: { flex: 1, marginHorizontal: 12 },
  availableTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '500' },
  availableArtist: { color: Colors.textSecondary, fontSize: 13, marginTop: 3 },
  missingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  missingButton: { marginTop: 20, paddingHorizontal: 20, paddingVertical: 12, backgroundColor: Colors.surface, borderRadius: 20 },
  missingButtonText: { color: Colors.textPrimary },
  bottomPadding: { height: 80 },
});

export default PlaylistDetailScreen;
