import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';
import * as Sharing from 'expo-sharing';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/SettingsContext';
import { PLAYBACK_RATES, useMusic } from '../context/MusicContext';
import PlayerControls from '../components/PlayerControls';
import { activeLyricIndex, fetchLyrics } from '../services/lyrics';
import GradientBackground from '../components/GradientBackground';

const { width } = Dimensions.get('window');
const COVER_SIZE = Math.min(width * 0.67, 320);
const TIMER_OPTIONS = [5, 15, 30, 45, 60];

const PlayerScreen = () => {
  const { Colors, Gradients } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const navigation = useNavigation();
  const {
    currentSong,
    isPlaying,
    position,
    duration,
    isLiked,
    toggleLike,
    seekTo,
    formatTime,
    queue,
    queueIndex,
    playQueueIndex,
    removeFromQueue,
    moveQueueItem,
    clearUpcomingQueue,
    sleepTimerEnd,
    setSleepTimer,
    playbackRate,
    changePlaybackRate,
    playlists,
    addSongToPlaylist,
  } = useMusic();
  const [queueVisible, setQueueVisible] = useState(false);
  const [timerVisible, setTimerVisible] = useState(false);
  const [speedVisible, setSpeedVisible] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [seekPreview, setSeekPreview] = useState(null);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [lyrics, setLyrics] = useState(null); // { synced, plain } | null
  const [lyricsState, setLyricsState] = useState('idle'); // idle | loading | ready | none | error

  // Şarkı değişince önceki sözleri sıfırla.
  useEffect(() => {
    setLyrics(null);
    setLyricsState('idle');
  }, [currentSong?.id]);

  // Sözler açıkken, parça başına bir kez yükle.
  useEffect(() => {
    if (!lyricsOpen || !currentSong) {return undefined;}
    const controller = new AbortController();
    setLyricsState('loading');
    fetchLyrics(currentSong, controller.signal)
      .then((result) => {
        setLyrics(result);
        setLyricsState(result ? 'ready' : 'none');
      })
      .catch((error) => {
        if (error.name === 'AbortError') {return;}
        setLyricsState('error');
      });
    return () => controller.abort();
  }, [lyricsOpen, currentSong]);

  const activeLyric = lyrics?.synced?.length ? activeLyricIndex(lyrics.synced, position) : -1;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!sleepTimerEnd) {return undefined;}
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, [sleepTimerEnd]);

  if (!currentSong) {
    return (
      <GradientBackground colors={Gradients.player}>
        <SafeAreaView style={styles.container}>
          <View style={styles.emptyContainer}>
            <Ionicons name="musical-note" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Şarkı seçilmedi</Text>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Text style={styles.backButtonText}>Geri Dön</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  const remainingMinutes = sleepTimerEnd ? Math.max(0, Math.ceil((sleepTimerEnd - now) / 60000)) : 0;
  const upcomingCount = Math.max(0, queue.length - queueIndex - 1);

  const handleShare = async () => {
    try {
      if (currentSong.isLocal && await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(currentSong.url, {
          dialogTitle: `${currentSong.title} parçasını paylaş`,
          mimeType: 'audio/*',
        });
      } else {
        await Share.share({
          title: currentSong.title,
          message: `${currentSong.title} — ${currentSong.artist}\n${currentSong.url}`,
        });
      }
    } catch (error) {
      if (error?.message && !error.message.toLowerCase().includes('cancel')) {
        Alert.alert('Paylaşılamadı', 'Paylaşım menüsü açılamadı. Tekrar deneyin.');
      }
    }
  };

  const handleSeek = async (value) => {
    setSeekPreview(null);
    await seekTo(value);
  };

  const handlePlaybackRate = async (rate) => {
    const changed = await changePlaybackRate(rate);
    if (changed) {setSpeedVisible(false);}
  };

  const handleAddToPlaylist = async (playlist) => {
    try {
      const added = await addSongToPlaylist(playlist.id, currentSong);
      setOptionsVisible(false);
      Alert.alert(added ? 'Listeye eklendi' : 'Zaten listede', `${currentSong.title} · ${playlist.title}`);
    } catch (error) {
      Alert.alert('Eklenemedi', error.message);
    }
  };

  const handleRemoveFromQueue = (song) => {
    if (queue.length === 1) {
      Alert.alert('Kuyruktaki son parça', 'Bu parça kaldırılırsa oynatma duracak.', [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Kaldır', style: 'destructive', onPress: () => removeFromQueue(song.id) },
      ]);
      return;
    }
    removeFromQueue(song.id);
  };

  const handleClearUpcoming = () => {
    Alert.alert('Sonraki parçaları temizle', `${upcomingCount} parça kuyruktan çıkarılsın mı? Şu an çalan parça etkilenmez.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Temizle', style: 'destructive', onPress: clearUpcomingQueue },
    ]);
  };

  return (
    <GradientBackground colors={Gradients.player}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton} accessibilityLabel="Oynatıcıyı kapat">
            <Ionicons name="chevron-down" size={28} color={Colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Şimdi Çalıyor</Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>{queue.length} parçalık kuyruk</Text>
          </View>
          <TouchableOpacity style={styles.headerButton} onPress={() => setOptionsVisible(true)} accessibilityLabel="Parça seçenekleri">
            <Ionicons name="ellipsis-horizontal" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} bounces={false}>
          <Animated.View entering={FadeIn.duration(250)} style={styles.coverContainer}>
            <LinearGradient colors={Gradients.main} style={styles.coverGradient}>
              <Image source={currentSong.cover ? { uri: currentSong.cover } : require('../../assets/icon.png')} style={styles.cover} resizeMode="cover" />
            </LinearGradient>
          </Animated.View>

          <Animated.View entering={FadeInUp.duration(250)} style={styles.infoContainer}>
            <View style={styles.titleRow}>
              <View style={styles.titleContainer}>
                <Text style={styles.title} numberOfLines={2}>{currentSong.title}</Text>
                <Text style={styles.artist} numberOfLines={1}>{currentSong.artist}</Text>
              </View>
              <TouchableOpacity onPress={() => toggleLike(currentSong.id)} style={styles.likeButton} accessibilityLabel="Parçayı beğen">
                <Ionicons
                  name={isLiked(currentSong.id) ? 'heart' : 'heart-outline'}
                  size={28}
                  color={isLiked(currentSong.id) ? Colors.primary : Colors.textPrimary}
                />
              </TouchableOpacity>
            </View>
          </Animated.View>

          <View style={styles.progressContainer}>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={Math.max(duration, 1)}
              value={seekPreview ?? Math.min(position, Math.max(duration, 1))}
              minimumTrackTintColor={Colors.primary}
              maximumTrackTintColor={Colors.progressBarBackground}
              thumbTintColor={Colors.textPrimary}
              onValueChange={setSeekPreview}
              onSlidingComplete={handleSeek}
              disabled={!duration}
              accessibilityLabel="Parça konumu"
            />
            <View style={styles.timeContainer}>
              <Text style={styles.timeText}>{formatTime(seekPreview ?? position)}</Text>
              <Text style={styles.timeText}>{formatTime(duration)}</Text>
            </View>
          </View>

          <Animated.View entering={FadeInUp.delay(80)} style={styles.controlsContainer}>
            <PlayerControls size="large" />
          </Animated.View>

          {lyricsOpen && (
            <View style={styles.lyricsBox}>
              {lyricsState === 'loading' && <ActivityIndicator color={Colors.primary} />}
              {lyricsState === 'none' && <Text style={styles.lyricsEmpty}>Bu parça için şarkı sözü bulunamadı.</Text>}
              {lyricsState === 'error' && <Text style={styles.lyricsEmpty}>Şarkı sözleri yüklenemedi.</Text>}
              {lyricsState === 'ready' && lyrics?.synced?.length > 0 && lyrics.synced.map((line, index) => (
                <Text key={`${index}-${line.time}`} style={[styles.lyricLine, index === activeLyric && styles.lyricActive]}>
                  {line.text}
                </Text>
              ))}
              {lyricsState === 'ready' && !lyrics?.synced?.length && lyrics?.plain?.map((text, index) => (
                <Text key={index} style={styles.lyricLine}>{text}</Text>
              ))}
            </View>
          )}

          <View style={styles.footerButtons}>
            <TouchableOpacity style={styles.footerButton} onPress={handleShare}>
              <Ionicons name="share-outline" size={22} color={Colors.textSecondary} />
              <Text style={styles.footerText}>Paylaş</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.footerButton} onPress={() => setQueueVisible(true)}>
              <Ionicons name="list-outline" size={22} color={Colors.textSecondary} />
              <Text style={styles.footerText}>Kuyruk</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.footerButton} onPress={() => setLyricsOpen((open) => !open)} accessibilityLabel="Şarkı sözlerini göster">
              <Ionicons name="text-outline" size={22} color={lyricsOpen ? Colors.primary : Colors.textSecondary} />
              <Text style={[styles.footerText, lyricsOpen && styles.activeFooterText]}>Sözler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.footerButton} onPress={() => setTimerVisible(true)}>
              <View style={styles.timerIcon}>
                <Ionicons name="timer-outline" size={22} color={sleepTimerEnd ? Colors.primary : Colors.textSecondary} />
                {sleepTimerEnd ? <View style={styles.timerDot} /> : null}
              </View>
              <Text style={[styles.footerText, sleepTimerEnd && styles.activeFooterText]}>
                {sleepTimerEnd ? `${remainingMinutes} dk` : 'Zamanlayıcı'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.footerButton}
              onPress={() => setSpeedVisible(true)}
              accessibilityLabel="Oynatma hızını değiştir"
            >
              <Ionicons
                name="speedometer-outline"
                size={22}
                color={playbackRate !== 1 ? Colors.primary : Colors.textSecondary}
              />
              <Text style={[styles.footerText, playbackRate !== 1 && styles.activeFooterText]}>
                {playbackRate === 1 ? 'Hız' : `${playbackRate}x`}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <Modal visible={queueVisible} animationType="slide" transparent onRequestClose={() => setQueueVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableOpacity style={styles.modalDismiss} activeOpacity={1} onPress={() => setQueueVisible(false)} />
            <View style={styles.sheet}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={styles.sheetTitle}>Çalma Kuyruğu</Text>
                  <Text style={styles.sheetSubtitle}>{queue.length} parça</Text>
                </View>
                <View style={styles.sheetHeaderActions}>
                  {upcomingCount > 0 ? (
                    <TouchableOpacity style={styles.clearQueueButton} onPress={handleClearUpcoming}>
                      <Text style={styles.clearQueueText}>Sonrakileri temizle</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity style={styles.closeButton} onPress={() => setQueueVisible(false)} accessibilityLabel="Kuyruğu kapat">
                    <Ionicons name="close" size={24} color={Colors.textPrimary} />
                  </TouchableOpacity>
                </View>
              </View>
              <FlatList
                data={queue}
                keyExtractor={(item, index) => `${item.id}-${index}`}
                style={styles.queueList}
                renderItem={({ item, index }) => (
                  <View style={[styles.queueRow, index === queueIndex && styles.activeQueueRow]}>
                    <TouchableOpacity style={styles.queueMain} onPress={() => playQueueIndex(index)}>
                      <View style={styles.queueIndex}>
                        <Ionicons
                          name={index === queueIndex && isPlaying ? 'volume-medium' : 'musical-note-outline'}
                          size={18}
                          color={index === queueIndex ? Colors.primary : Colors.textSecondary}
                        />
                      </View>
                      <View style={styles.queueInfo}>
                        <Text style={[styles.queueTitle, index === queueIndex && styles.activeQueueText]} numberOfLines={1}>{item.title}</Text>
                        <Text style={styles.queueArtist} numberOfLines={1}>{item.artist}</Text>
                      </View>
                    </TouchableOpacity>
                    <View style={styles.queueReorderActions}>
                      <TouchableOpacity
                        style={styles.queueMoveButton}
                        onPress={() => moveQueueItem(index, index - 1)}
                        disabled={index === 0}
                        accessibilityRole="button"
                        accessibilityLabel={`${item.title} parçasını yukarı taşı`}
                        accessibilityState={{ disabled: index === 0 }}
                      >
                        <Ionicons name="chevron-up" size={20} color={index === 0 ? Colors.divider : Colors.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.queueMoveButton}
                        onPress={() => moveQueueItem(index, index + 1)}
                        disabled={index === queue.length - 1}
                        accessibilityRole="button"
                        accessibilityLabel={`${item.title} parçasını aşağı taşı`}
                        accessibilityState={{ disabled: index === queue.length - 1 }}
                      >
                        <Ionicons name="chevron-down" size={20} color={index === queue.length - 1 ? Colors.divider : Colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity style={styles.queueRemove} onPress={() => handleRemoveFromQueue(item)} accessibilityLabel={`${item.title} parçasını kuyruktan çıkar`}>
                      <Ionicons name="remove-circle-outline" size={22} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                )}
              />
            </View>
          </View>
        </Modal>

        <Modal visible={timerVisible} animationType="fade" transparent onRequestClose={() => setTimerVisible(false)}>
          <View style={styles.centeredOverlay}>
            <TouchableOpacity style={styles.modalDismiss} activeOpacity={1} onPress={() => setTimerVisible(false)} />
            <View style={styles.timerSheet}>
              <Text style={styles.sheetTitle}>Uyku Zamanlayıcısı</Text>
              <Text style={styles.timerDescription}>Süre dolduğunda müzik otomatik olarak duraklatılır.</Text>
              {sleepTimerEnd ? (
                <TouchableOpacity style={styles.cancelTimerButton} onPress={() => { setSleepTimer(null); setTimerVisible(false); }}>
                  <Ionicons name="close-circle-outline" size={22} color={Colors.error} />
                  <Text style={styles.cancelTimerText}>Zamanlayıcıyı kapat · {remainingMinutes} dk kaldı</Text>
                </TouchableOpacity>
              ) : null}
              <View style={styles.timerGrid}>
                {TIMER_OPTIONS.map((minutes) => (
                  <TouchableOpacity
                    key={minutes}
                    style={styles.timerOption}
                    onPress={() => { setSleepTimer(minutes); setTimerVisible(false); }}
                  >
                    <Text style={styles.timerOptionNumber}>{minutes}</Text>
                    <Text style={styles.timerOptionUnit}>dakika</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity style={styles.simpleCloseButton} onPress={() => setTimerVisible(false)}>
                <Text style={styles.simpleCloseText}>Vazgeç</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={speedVisible} animationType="fade" transparent onRequestClose={() => setSpeedVisible(false)}>
          <View style={styles.centeredOverlay}>
            <TouchableOpacity style={styles.modalDismiss} activeOpacity={1} onPress={() => setSpeedVisible(false)} />
            <View style={styles.timerSheet}>
              <Text style={styles.sheetTitle}>Oynatma Hızı</Text>
              <Text style={styles.timerDescription}>Seçimin mevcut ve sonraki parçalara uygulanır; uygulama yeniden açıldığında da korunur.</Text>
              <View style={styles.timerGrid}>
                {PLAYBACK_RATES.map((rate) => (
                  <TouchableOpacity
                    key={rate}
                    style={[styles.timerOption, playbackRate === rate && styles.speedOptionActive]}
                    onPress={() => handlePlaybackRate(rate)}
                    accessibilityLabel={`${rate} kat oynatma hızı`}
                  >
                    <Text style={[styles.timerOptionNumber, playbackRate === rate && styles.activeFooterText]}>{rate}x</Text>
                    <Text style={styles.timerOptionUnit}>{rate === 1 ? 'Normal' : 'Oynatma'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity style={styles.simpleCloseButton} onPress={() => setSpeedVisible(false)}>
                <Text style={styles.simpleCloseText}>Vazgeç</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={optionsVisible} animationType="slide" transparent onRequestClose={() => setOptionsVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableOpacity style={styles.modalDismiss} activeOpacity={1} onPress={() => setOptionsVisible(false)} />
            <View style={styles.optionsSheet}>
              <View style={styles.sheetHandle} />
              <View style={styles.optionSong}>
                <Image source={currentSong.cover ? { uri: currentSong.cover } : require('../../assets/icon.png')} style={styles.optionCover} />
                <View style={styles.queueInfo}>
                  <Text style={styles.queueTitle} numberOfLines={1}>{currentSong.title}</Text>
                  <Text style={styles.queueArtist}>{currentSong.artist}</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.shareOption} onPress={() => { setOptionsVisible(false); handleShare(); }}>
                <Ionicons name="share-outline" size={22} color={Colors.textPrimary} />
                <Text style={styles.shareOptionText}>Parçayı paylaş</Text>
              </TouchableOpacity>
              <Text style={styles.addToLabel}>Çalma listesine ekle</Text>
              {playlists.length === 0 ? (
                <View style={styles.noPlaylistBox}>
                  <Text style={styles.noPlaylistText}>Önce Kitaplığın sekmesinden bir çalma listesi oluşturun.</Text>
                  <TouchableOpacity
                    style={styles.goLibraryButton}
                    onPress={() => { setOptionsVisible(false); navigation.navigate('Main', { screen: 'Library' }); }}
                  >
                    <Text style={styles.goLibraryText}>Kitaplığa git</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <ScrollView style={styles.playlistOptions}>
                  {playlists.map((playlist) => (
                    <TouchableOpacity key={playlist.id} style={styles.playlistOption} onPress={() => handleAddToPlaylist(playlist)}>
                      <Ionicons name="list" size={20} color={Colors.primaryLight} />
                      <Text style={styles.playlistOptionText} numberOfLines={1}>{playlist.title}</Text>
                      <Ionicons name="add" size={22} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
              <TouchableOpacity style={styles.simpleCloseButton} onPress={() => setOptionsVisible(false)}>
                <Text style={styles.simpleCloseText}>Kapat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'space-between', paddingBottom: 8 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: Colors.textSecondary, fontSize: 18, marginTop: 16 },
  backButton: { marginTop: 24, paddingHorizontal: 24, minHeight: 44, justifyContent: 'center', backgroundColor: Colors.surface, borderRadius: 24 },
  backButtonText: { color: Colors.textPrimary, fontSize: 14, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 6 },
  headerButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, alignItems: 'center' },
  headerTitle: { color: Colors.textSecondary, fontSize: 11, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase' },
  headerSubtitle: { color: Colors.textMuted, fontSize: 11, marginTop: 3 },
  coverContainer: { alignItems: 'center', marginTop: 6, marginBottom: 18 },
  coverGradient: { padding: 3, borderRadius: 18 },
  cover: { width: COVER_SIZE, height: COVER_SIZE, borderRadius: 15 },
  infoContainer: { paddingHorizontal: 30, marginBottom: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  titleContainer: { flex: 1 },
  title: { color: Colors.textPrimary, fontSize: 22, fontWeight: 'bold', lineHeight: 28 },
  artist: { color: Colors.textSecondary, fontSize: 16, marginTop: 4 },
  likeButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  progressContainer: { paddingHorizontal: 24 },
  slider: { width: '100%', height: 40 },
  timeContainer: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, marginTop: -4 },
  timeText: { color: Colors.textSecondary, fontSize: 11 },
  controlsContainer: { alignItems: 'center', marginVertical: 8 },
  footerButtons: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: 8 },
  footerButton: { minWidth: 64, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 5 },
  footerText: { color: Colors.textSecondary, fontSize: 11 },
  lyricsBox: { marginHorizontal: 20, marginTop: 12, padding: 16, borderRadius: 16, backgroundColor: Colors.surface, minHeight: 120, alignItems: 'center' },
  lyricsEmpty: { color: Colors.textSecondary, textAlign: 'center' },
  lyricLine: { color: Colors.textSecondary, fontSize: 15, textAlign: 'center', paddingVertical: 5 },
  lyricActive: { color: Colors.textPrimary, fontWeight: 'bold', fontSize: 17 },
  activeFooterText: { color: Colors.primary },
  timerIcon: { position: 'relative' },
  timerDot: { position: 'absolute', right: -3, top: -2, width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  modalDismiss: { flex: 1 },
  sheet: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, maxHeight: '76%' },
  sheetHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: Colors.divider, alignSelf: 'center', marginBottom: 18 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { color: Colors.textPrimary, fontSize: 21, fontWeight: 'bold' },
  sheetSubtitle: { color: Colors.textSecondary, fontSize: 13, marginTop: 4 },
  sheetHeaderActions: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  clearQueueButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  clearQueueText: { color: Colors.primaryLight, fontSize: 12, fontWeight: '600' },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  queueList: { flexGrow: 0 },
  queueRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, minHeight: 62 },
  activeQueueRow: { backgroundColor: Colors.surfaceHighlight },
  queueMain: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 62 },
  queueIndex: { width: 34, alignItems: 'center' },
  queueInfo: { flex: 1, marginLeft: 10 },
  queueTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '500' },
  queueArtist: { color: Colors.textSecondary, fontSize: 12, marginTop: 3 },
  activeQueueText: { color: Colors.primary },
  queueReorderActions: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 2 },
  queueMoveButton: { width: 38, height: 44, alignItems: 'center', justifyContent: 'center' },
  queueRemove: { width: 42, height: 46, alignItems: 'center', justifyContent: 'center' },
  centeredOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.76)', justifyContent: 'center', padding: 24 },
  timerSheet: { backgroundColor: Colors.surface, borderRadius: 22, padding: 24 },
  timerDescription: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 8, marginBottom: 18 },
  timerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  timerOption: { width: '30%', flexGrow: 1, backgroundColor: Colors.background, borderRadius: 12, minHeight: 70, alignItems: 'center', justifyContent: 'center' },
  timerOptionNumber: { color: Colors.textPrimary, fontSize: 22, fontWeight: 'bold' },
  timerOptionUnit: { color: Colors.textSecondary, fontSize: 11, marginTop: 2 },
  speedOptionActive: { borderWidth: 1, borderColor: Colors.primary, backgroundColor: Colors.surfaceHighlight },
  cancelTimerButton: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginBottom: 14 },
  cancelTimerText: { color: Colors.error, fontSize: 13, flex: 1 },
  simpleCloseButton: { minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  simpleCloseText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },
  optionsSheet: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 22, maxHeight: '78%' },
  optionSong: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  optionCover: { width: 48, height: 48, borderRadius: 7 },
  shareOption: { flexDirection: 'row', alignItems: 'center', minHeight: 50, gap: 12, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  shareOptionText: { color: Colors.textPrimary, fontSize: 15 },
  addToLabel: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 18, marginBottom: 8 },
  playlistOptions: { flexGrow: 0 },
  playlistOption: { flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 12 },
  playlistOptionText: { flex: 1, color: Colors.textPrimary, fontSize: 15 },
  noPlaylistBox: { paddingVertical: 8 },
  noPlaylistText: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20 },
  goLibraryButton: { minHeight: 44, justifyContent: 'center' },
  goLibraryText: { color: Colors.primaryLight, fontSize: 14, fontWeight: '600' },
});

export default PlayerScreen;
