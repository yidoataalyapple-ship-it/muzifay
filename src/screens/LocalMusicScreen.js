import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';
import GradientBackground from '../components/GradientBackground';
import SongListItem from '../components/SongListItem';

const LocalMusicScreen = () => {
  const { Colors, Gradients } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const { localSongs, playSong, importLocalSongs, removeLocalSong } = useMusic();
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const visibleSongs = localSongs.filter((song) => (
    filter === 'all' || (filter === 'downloaded' ? song.isDownload : !song.isDownload)
  ));
  const downloadedCount = localSongs.filter((song) => song.isDownload).length;

  const pickAudio = useCallback(async () => {
    try {
      setLoading(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
        multiple: true,
      });
      if (result.canceled || !result.assets?.length) {return;}

      const imported = await importLocalSongs(result.assets);
      if (imported.length) {
        await playSong(imported[0], [...localSongs, ...imported]);
        if (result.assets.length > 1) {
          Alert.alert('Parçalar eklendi', `${imported.length} ses dosyası kalıcı kitaplığınıza kopyalandı.`);
        }
      }
    } catch (error) {
      console.error('Dosya seçme hatası:', error);
      Alert.alert('Dosyalar eklenemedi', 'Seçilen ses dosyalarından biri açılamadı veya kopyalanamadı. Tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  }, [importLocalSongs, localSongs, playSong]);

  const handleRemoveSong = useCallback((songId) => {
    const song = localSongs.find((item) => item.id === songId);
    Alert.alert('Parçayı sil', `“${song?.title || 'Bu parça'}” uygulamanın kitaplığından ve cihazdaki kopyasıyla birlikte silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => removeLocalSong(songId).catch((error) => Alert.alert('Silinemedi', error.message)),
      },
    ]);
  }, [localSongs, removeLocalSong]);

  return (
    <GradientBackground colors={Gradients.dark}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Müziklerim</Text>
          <Text style={styles.subtitle}>{localSongs.length} çevrimdışı parça · {downloadedCount} internet indirmesi</Text>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Animated.View entering={FadeInUp.delay(80)} style={styles.addButtonContainer}>
            <TouchableOpacity style={styles.addButton} onPress={pickAudio} disabled={loading} activeOpacity={0.8}>
              <LinearGradient colors={Gradients.main} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addButtonGradient}>
                {loading ? (
                  <>
                    <ActivityIndicator color="#FFFFFF" size="small" />
                    <Text style={styles.addButtonText}>Dosyalar hazırlanıyor…</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="add-circle" size={32} color="#FFFFFF" />
                    <Text style={styles.addButtonText}>Parça ekle</Text>
                    <Text style={styles.addButtonSubtext}>Bir veya birden fazla ses dosyası seç</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {localSongs.length > 0 && (
            <View style={styles.filters}>
              {[
                { id: 'all', label: `Tümü ${localSongs.length}` },
                { id: 'downloaded', label: `İndirilen ${downloadedCount}` },
                { id: 'imported', label: `Cihazdan ${localSongs.length - downloadedCount}` },
              ].map((item) => (
                <TouchableOpacity key={item.id} style={[styles.filterButton, filter === item.id && styles.filterButtonActive]} onPress={() => setFilter(item.id)}>
                  <Text style={[styles.filterText, filter === item.id && styles.filterTextActive]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {visibleSongs.length === 0 ? (
            <Animated.View entering={FadeIn.delay(160)} style={styles.emptyContainer}>
              <Ionicons name={filter === 'downloaded' ? 'download-outline' : 'folder-open-outline'} size={64} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>{filter === 'downloaded' ? 'Henüz internet indirmesi yok' : filter === 'imported' ? 'Cihazdan eklenen parça yok' : 'Çevrimdışı kitaplığın boş'}</Text>
              <Text style={styles.emptyText}>{filter === 'downloaded' ? 'Keşfet ekranından iTunes önizlemelerini veya izinli doğrudan ses bağlantılarını indirebilirsin.' : 'Cihazından seçtiğin ses dosyaları uygulamanın kalıcı alanına kopyalanır ve internet olmadan çalınır.'}</Text>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInUp.delay(140)}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{filter === 'all' ? 'Çevrimdışı Parçaların' : filter === 'downloaded' ? 'İnternetten İndirilenler' : 'Cihazdan Eklenenler'}</Text>
                <TouchableOpacity style={styles.playAllButton} onPress={() => playSong(visibleSongs[0], visibleSongs)}>
                  <Ionicons name="play" size={18} color={Colors.primaryLight} />
                  <Text style={styles.playAllText}>Tümünü çal</Text>
                </TouchableOpacity>
              </View>
              {visibleSongs.map((song, index) => (
                <SongListItem
                  key={song.id}
                  song={song}
                  index={index + 1}
                  queue={visibleSongs}
                  onOptionsPress={handleRemoveSong}
                />
              ))}
            </Animated.View>
          )}
          <View style={styles.bottomPadding} />
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 18 },
  title: { color: Colors.textPrimary, fontSize: 28, fontWeight: 'bold' },
  subtitle: { color: Colors.textSecondary, fontSize: 13, marginTop: 4 },
  scrollContent: { paddingTop: 8 },
  addButtonContainer: { paddingHorizontal: 20, marginBottom: 24 },
  addButton: { borderRadius: 16, overflow: 'hidden' },
  addButtonGradient: { minHeight: 126, paddingVertical: 22, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  addButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginTop: 8 },
  addButtonSubtext: { color: '#FFFFFF', opacity: 0.85, fontSize: 13, marginTop: 4 },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 18 },
  filterButton: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.divider, paddingHorizontal: 4 },
  filterButtonActive: { backgroundColor: Colors.surfaceHighlight, borderColor: Colors.primary },
  filterText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '600' },
  filterTextActive: { color: Colors.primaryLight },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 48, paddingHorizontal: 40 },
  emptyTitle: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold', marginTop: 16 },
  emptyText: { color: Colors.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 21 },
  sectionHeader: { paddingHorizontal: 20, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold' },
  playAllButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 5 },
  playAllText: { color: Colors.primaryLight, fontSize: 13, fontWeight: '600' },
  bottomPadding: { height: 90 },
});

export default LocalMusicScreen;
