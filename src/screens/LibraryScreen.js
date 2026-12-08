import React, { useState } from 'react';
import {
  Alert,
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
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';
import { useAds } from '../context/AdsContext';
import GradientBackground from '../components/GradientBackground';

const LibraryScreen = ({ navigation }) => {
  const { Colors, Gradients } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const {
    playlists,
    getLikedSongsList,
    songs,
    localSongs,
    recentSongs,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    isPlaying,
  } = useMusic();
  const { showInterstitialIfEligible } = useAds();
  const likedSongsList = getLikedSongsList();
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState(null);
  const [playlistName, setPlaylistName] = useState('');
  const [saving, setSaving] = useState(false);

  const libraryItems = [
    {
      id: 'liked',
      title: 'Beğenilen Şarkılar',
      description: `${likedSongsList.length} parça`,
      icon: 'heart',
      gradient: ['#EC4899', '#F43F5E'],
      onPress: () => navigation.navigate('LikedSongs'),
    },
    {
      id: 'recent',
      title: 'Son Çalınanlar',
      description: `${recentSongs.length} parça`,
      icon: 'time',
      gradient: ['#3B82F6', '#06B6D4'],
      onPress: () => navigation.navigate('RecentSongs'),
    },
    {
      id: 'podcasts',
      title: 'Podcastler',
      description: 'Ara, dinle',
      icon: 'mic',
      gradient: ['#F59E0B', '#EF4444'],
      onPress: () => navigation.navigate('Podcasts'),
    },
    {
      id: 'songs',
      title: 'Tüm Parçalar',
      description: `${songs.length + localSongs.length} parça`,
      icon: 'musical-note',
      gradient: Gradients.main,
      onPress: () => navigation.navigate('Home'),
    },
  ];

  const openCreate = () => {
    setEditingPlaylist(null);
    setPlaylistName('');
    setEditorVisible(true);
  };

  const openRename = (playlist) => {
    setEditingPlaylist(playlist);
    setPlaylistName(playlist.title);
    setEditorVisible(true);
  };

  const closeEditor = () => {
    setEditorVisible(false);
    setEditingPlaylist(null);
    setPlaylistName('');
  };

  const handleSave = async () => {
    if (!playlistName.trim()) {
      Alert.alert('Ad gerekli', 'Çalma listenize bir ad verin.');
      return;
    }
    setSaving(true);
    try {
      if (editingPlaylist) {
        await renamePlaylist(editingPlaylist.id, playlistName);
      } else {
        await createPlaylist(playlistName);
        closeEditor();
        showInterstitialIfEligible({ isPlaying });
        return;
      }
      closeEditor();
    } catch (error) {
      Alert.alert('Kaydedilemedi', error.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (playlist) => {
    Alert.alert('Çalma listesini sil', `“${playlist.title}” kalıcı olarak silinsin mi? Parçalar cihazınızdan silinmez.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => deletePlaylist(playlist.id).catch((error) => Alert.alert('Silinemedi', error.message)),
      },
    ]);
  };

  const showPlaylistActions = (playlist) => {
    Alert.alert(playlist.title, `${playlist.songs.length} parça`, [
      { text: 'Yeniden adlandır', onPress: () => openRename(playlist) },
      { text: 'Sil', style: 'destructive', onPress: () => confirmDelete(playlist) },
      { text: 'Vazgeç', style: 'cancel' },
    ]);
  };

  return (
    <GradientBackground colors={Gradients.dark}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Kitaplığın</Text>
            <Text style={styles.subtitle}>Koleksiyonun bu cihazda saklanır</Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={openCreate} accessibilityLabel="Çalma listesi oluştur">
            <Ionicons name="add" size={28} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.libraryList}>
            {libraryItems.map((item, index) => (
              <Animated.View key={item.id} entering={FadeInUp.delay(index * 70)}>
                <TouchableOpacity style={styles.libraryItem} onPress={item.onPress} activeOpacity={0.8}>
                  <LinearGradient colors={item.gradient} style={styles.libraryIcon}>
                    <Ionicons name={item.icon} size={24} color="#FFFFFF" />
                  </LinearGradient>
                  <View style={styles.libraryInfo}>
                    <Text style={styles.libraryTitle}>{item.title}</Text>
                    <Text style={styles.libraryDescription}>{item.description}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Çalma Listelerin</Text>
              <Text style={styles.sectionCount}>{playlists.length}</Text>
            </View>
            {playlists.length === 0 ? (
              <TouchableOpacity style={styles.emptyPlaylist} onPress={openCreate}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="add" size={28} color={Colors.primaryLight} />
                </View>
                <View style={styles.playlistInfo}>
                  <Text style={styles.playlistTitle}>İlk listeni oluştur</Text>
                  <Text style={styles.playlistDescription}>Katalogdan ve cihazından parçalar ekle</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            ) : (
              playlists.map((playlist) => (
                <View key={playlist.id} style={styles.playlistRow}>
                  <TouchableOpacity
                    style={styles.playlistMain}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('PlaylistDetail', { playlistId: playlist.id })}
                  >
                    <Image source={playlist.cover ? { uri: playlist.cover } : require('../../assets/icon.png')} style={styles.playlistCover} />
                    <View style={styles.playlistInfo}>
                      <Text style={styles.playlistTitle} numberOfLines={1}>{playlist.title}</Text>
                      <Text style={styles.playlistDescription}>{playlist.songs.length} parça</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.moreButton}
                    onPress={() => showPlaylistActions(playlist)}
                    accessibilityLabel={`${playlist.title} seçenekleri`}
                  >
                    <Ionicons name="ellipsis-horizontal" size={22} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
          <View style={styles.bottomPadding} />
        </ScrollView>

        <Modal animationType="slide" transparent visible={editorVisible} onRequestClose={closeEditor}>
          <View style={styles.modalOverlay}>
            <TouchableOpacity style={styles.modalDismiss} activeOpacity={1} onPress={closeEditor} />
            <View style={styles.modalContent}>
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>{editingPlaylist ? 'Listeyi yeniden adlandır' : 'Yeni çalma listesi'}</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Çalma listesi adı"
                placeholderTextColor={Colors.textMuted}
                value={playlistName}
                onChangeText={setPlaylistName}
                autoFocus
                maxLength={50}
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.modalCancelButton} onPress={closeEditor}>
                  <Text style={styles.modalCancelText}>İptal</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalCreateButton} onPress={handleSave} disabled={saving}>
                  <LinearGradient colors={Gradients.main} style={styles.modalCreateGradient}>
                    <Text style={styles.modalCreateText}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 18 },
  title: { color: Colors.textPrimary, fontSize: 28, fontWeight: 'bold' },
  subtitle: { color: Colors.textSecondary, fontSize: 12, marginTop: 4 },
  addButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderRadius: 22 },
  scrollContent: { paddingTop: 8 },
  libraryList: { paddingHorizontal: 20 },
  libraryItem: { flexDirection: 'row', alignItems: 'center', minHeight: 80, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  libraryIcon: { width: 54, height: 54, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  libraryInfo: { flex: 1, marginLeft: 16 },
  libraryTitle: { color: Colors.textPrimary, fontSize: 16, fontWeight: '600' },
  libraryDescription: { color: Colors.textSecondary, fontSize: 13, marginTop: 3 },
  section: { marginTop: 28, paddingHorizontal: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  sectionTitle: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold' },
  sectionCount: { color: Colors.textMuted, fontSize: 14 },
  playlistRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: 'rgba(255,255,255,0.025)', borderRadius: 12 },
  playlistMain: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 76 },
  playlistCover: { width: 60, height: 60, borderRadius: 10 },
  playlistInfo: { flex: 1, marginLeft: 14 },
  playlistTitle: { color: Colors.textPrimary, fontSize: 16, fontWeight: '600' },
  playlistDescription: { color: Colors.textSecondary, fontSize: 13, marginTop: 4 },
  moreButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  emptyPlaylist: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  emptyIcon: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  bottomPadding: { height: 90 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  modalDismiss: { flex: 1 },
  modalContent: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.divider, alignSelf: 'center', marginBottom: 20 },
  modalTitle: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
  modalInput: { backgroundColor: Colors.background, borderRadius: 12, paddingHorizontal: 16, minHeight: 52, color: Colors.textPrimary, fontSize: 16, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalCancelButton: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: Colors.divider, alignItems: 'center', justifyContent: 'center' },
  modalCancelText: { color: Colors.textSecondary, fontSize: 16, fontWeight: '600' },
  modalCreateButton: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  modalCreateGradient: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  modalCreateText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

export default LibraryScreen;
