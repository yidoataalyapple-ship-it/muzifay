import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';

const OnlineSongItem = ({ song, queue }) => {
  const { Colors } = useTheme();
  const { currentSong, isPlaying, playSong, downloadSong, cancelDownload, downloadProgress, localSongs } = useMusic();
  const [working, setWorking] = useState(false);
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const progress = downloadProgress[song.id];
  const isDownloading = typeof progress === 'number';
  const isDownloaded = localSongs.some((item) => item.sourceUrl === song.url);
  const isCurrent = currentSong?.id === song.id || currentSong?.sourceUrl === song.url;

  const handleDownload = async () => {
    if (isDownloading) {
      await cancelDownload(song.id);
      return;
    }
    setWorking(true);
    try {
      const downloaded = await downloadSong(song);
      Alert.alert('İndirme tamamlandı', `“${downloaded.title}” artık İndirilenler sekmesinde ve çevrimdışı çalınabilir.`);
    } catch (error) {
      Alert.alert('İndirilemedi', error.message || 'Dosya indirilemedi. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <View style={[styles.container, isCurrent && styles.activeContainer]}>
      <TouchableOpacity style={styles.playArea} onPress={() => playSong(song, queue)} activeOpacity={0.72}>
        <View style={styles.coverContainer}>
          <Image source={song.cover ? { uri: song.cover } : require('../../assets/icon.png')} style={styles.cover} />
          {isCurrent && isPlaying && (
            <View style={styles.playingOverlay}>
              <Ionicons name="volume-high" size={20} color="#FFFFFF" />
            </View>
          )}
        </View>
        <View style={styles.info}>
          <Text style={[styles.title, isCurrent && styles.activeText]} numberOfLines={1}>{song.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{song.artist}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.source}>{song.source}</Text>
            {song.isPreview && (
              <View style={styles.previewBadge}>
                <Text style={styles.previewText}>30 sn önizleme</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.downloadButton, isDownloaded && styles.downloadedButton]}
        onPress={handleDownload}
        disabled={working || isDownloaded}
        accessibilityLabel={isDownloading ? `${song.title} indirmesini iptal et` : isDownloaded ? `${song.title} indirildi` : `${song.title} içeriğini indir`}
      >
        {working && !isDownloading ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : isDownloaded ? (
          <Ionicons name="checkmark-circle" size={23} color={Colors.success} />
        ) : isDownloading ? (
          <View style={styles.progressContent}>
            <Text style={styles.progressText}>{progress > 0 ? `%${Math.round(progress * 100)}` : '…'}</Text>
            <Ionicons name="close" size={15} color={Colors.textSecondary} />
          </View>
        ) : (
          <Ionicons name="download-outline" size={23} color={Colors.primary} />
        )}
      </TouchableOpacity>
    </View>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', minHeight: 76, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 10 },
  activeContainer: { backgroundColor: Colors.surfaceHighlight },
  playArea: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  coverContainer: { width: 54, height: 54 },
  cover: { width: 54, height: 54, borderRadius: 7, backgroundColor: Colors.surfaceHighlight },
  playingOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 7, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, marginLeft: 12, marginRight: 8 },
  title: { color: Colors.textPrimary, fontSize: 14, fontWeight: '600' },
  activeText: { color: Colors.primary },
  artist: { color: Colors.textSecondary, fontSize: 12, marginTop: 3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 5 },
  source: { color: Colors.textMuted, fontSize: 10 },
  previewBadge: { backgroundColor: Colors.surfaceHighlight, borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2 },
  previewText: { color: Colors.primaryLight, fontSize: 9, fontWeight: '600' },
  downloadButton: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center' },
  downloadedButton: { opacity: 0.8 },
  progressContent: { alignItems: 'center', justifyContent: 'center', gap: 1 },
  progressText: { color: Colors.textSecondary, fontSize: 10, fontWeight: '600' },
});

export default OnlineSongItem;
