import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useTheme } from '../context/SettingsContext';
import GradientBackground from '../components/GradientBackground';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PODCAST_FOLLOWS_KEY,
  PODCAST_PROGRESS_KEY,
  fetchPodcastEpisodes,
  formatDuration,
  isFollowingPodcast,
  nextPlaybackRate,
  resumePositionFor,
  searchPodcasts,
  shouldSaveProgress,
  toggleFollowPodcast,
} from '../services/podcasts';

const readProgress = async () => {
  try { return JSON.parse(await AsyncStorage.getItem(PODCAST_PROGRESS_KEY)) || {}; } catch { return {}; }
};

const writeProgress = async (episodeId, entry) => {
  const all = await readProgress();
  if (entry) {all[episodeId] = entry;} else {delete all[episodeId];}
  await AsyncStorage.setItem(PODCAST_PROGRESS_KEY, JSON.stringify(all));
};

const readFollows = async () => {
  try { return JSON.parse(await AsyncStorage.getItem(PODCAST_FOLLOWS_KEY)) || []; } catch { return []; }
};

const writeFollows = async (follows) => {
  await AsyncStorage.setItem(PODCAST_FOLLOWS_KEY, JSON.stringify(follows));
};

const QUICK_SEARCHES = ['Haber', 'Bilim', 'Tarih', 'Komedi'];

const PodcastsScreen = ({ navigation }) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [podcast, setPodcast] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);

  const [follows, setFollows] = useState([]);
  const [episode, setEpisode] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [rate, setRate] = useState(1);
  const soundRef = useRef(null);
  // Kaynak yuklenmeden seekTo guvenli olmadigindan hedef konum ilk
  // "yuklendi" durum guncellemesinde uygulanir.
  const pendingSeekRef = useRef(null);
  const searchTokenRef = useRef(0);
  const episodesTokenRef = useRef(0);
  const episodesControllerRef = useRef(null);
  // Durum güncellemeleri 500 ms'de bir gelir; aynı saniyede (ör. 10.0 ve 10.5)
  // birden fazla kez tetiklenen %10 kontrolünü tek yazmaya indirir.
  const lastSavedSecRef = useRef(-1);

  const unloadSound = async () => {
    const sound = soundRef.current;
    soundRef.current = null;
    pendingSeekRef.current = null;
    if (sound) {
      // expo-audio: remove() senkrondur; cift cagri guvenlidir.
      sound.remove();
    }
  };

  useEffect(() => () => {
    episodesTokenRef.current += 1;
    episodesControllerRef.current?.abort();
    unloadSound();
  }, []);

  useEffect(() => {
    let active = true;
    readFollows().then((list) => { if (active) {setFollows(Array.isArray(list) ? list : []);} }).catch(() => {});
    return () => { active = false; };
  }, []);

  const toggleFollow = async () => {
    if (!podcast) {return;}
    const next = toggleFollowPodcast(follows, podcast);
    setFollows(next);
    try { await writeFollows(next); } catch { /* Takip listesi kaydedilemedi; bellekte tutulur. */ }
  };

  useEffect(() => {
    const clean = query.trim();
    const token = ++searchTokenRef.current;
    if (clean.length < 2) {
      setResults([]);
      setError('');
      setSearching(false);
      return undefined;
    }

    const controller = new AbortController();
    setSearching(true);
    setError('');
    // Her tuşta istek göndermek yerine yazmayı kısa süre bekle; yeni sorgu
    // geldiğinde hem zamanlayıcıyı hem de devam eden eski isteği iptal et.
    const timer = setTimeout(async () => {
      try {
        const found = await searchPodcasts(clean, controller.signal);
        if (token !== searchTokenRef.current) {return;}
        setResults(found);
        if (found.length === 0) {setError('Bu aramada podcast bulunamadı.');}
      } catch (err) {
        if (token !== searchTokenRef.current || err.name === 'AbortError') {return;}
        setResults([]);
        setError(err.message || 'Arama yapılamadı.');
      } finally {
        if (token === searchTokenRef.current) {setSearching(false);}
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const onQueryChange = (text) => {
    setQuery(text);
  };

  const openPodcast = async (item) => {
    const token = ++episodesTokenRef.current;
    episodesControllerRef.current?.abort();
    const controller = new AbortController();
    episodesControllerRef.current = controller;
    setPodcast(item);
    setEpisodes([]);
    setError('');
    setLoadingEpisodes(true);
    try {
      const list = await fetchPodcastEpisodes(item.collectionId, controller.signal);
      if (token !== episodesTokenRef.current) {return;}
      setEpisodes(list);
      if (list.length === 0) {setError('Bu podcast için bölüm bulunamadı.');}
    } catch (err) {
      if (token !== episodesTokenRef.current || err.name === 'AbortError') {return;}
      setError(err.message || 'Bölümler yüklenemedi.');
    } finally {
      if (token === episodesTokenRef.current) {setLoadingEpisodes(false);}
    }
  };

  const closePodcast = () => {
    episodesTokenRef.current += 1;
    episodesControllerRef.current?.abort();
    setPodcast(null);
    setEpisodes([]);
    setLoadingEpisodes(false);
    setError('');
  };

  const playEpisode = async (item) => {
    try {
      await unloadSound();
      setEpisode(item);
      const saved = (await readProgress())[item.id];
      const startSec = resumePositionFor(saved, item.durationSec);
      setPositionSec(startSec);
      setDurationSec(item.durationSec || 0);
      setBuffering(true);
      lastSavedSecRef.current = -1;
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        allowsRecording: false,
        interruptionMode: 'doNotMix',
        interruptionModeAndroid: 'doNotMix',
        shouldRouteThroughEarpiece: false,
      });
      // expo-audio: createAudioPlayer senkron kurulur; olaylar
      // playbackStatusUpdate uzerinden gelir ve konumlar saniye cinsindendir.
      const player = createAudioPlayer({ uri: item.url }, 500);
      player.playbackRate = rate;
      pendingSeekRef.current = startSec > 0 ? startSec : null;
      player.addListener('playbackStatusUpdate', (status) => {
        if (!status.isLoaded) {
          if (status.error) {
            setPlaying(false);
            setBuffering(false);
            setError(`Bölüm çalınamadı: ${status.error}`);
          }
          return;
        }
        // Yeni kaynak yeni yüklendiğinde bekleyen konum atamasını uygula.
        if (pendingSeekRef.current !== null) {
          const target = pendingSeekRef.current;
          pendingSeekRef.current = null;
          player.seekTo(target).catch(() => {});
        }
        setBuffering(status.isBuffering && !status.playing);
        setPlaying(status.playing);
        setPositionSec(Math.floor(status.currentTime || 0));
        if (status.duration) {setDurationSec(Math.floor(status.duration));}
        const sec = Math.floor(status.currentTime || 0);
        const total = status.duration ? Math.floor(status.duration) : item.durationSec || 0;
        if (status.didJustFinish) {
          setPlaying(false);
          writeProgress(item.id, null).catch(() => {});
        } else if (
          status.playing
          && sec % 10 === 0
          && sec !== lastSavedSecRef.current
          && shouldSaveProgress(sec, total)
        ) {
          lastSavedSecRef.current = sec;
          writeProgress(item.id, { position: sec, duration: total, updatedAt: Date.now() }).catch(() => {});
        }
      });
      player.play();
      soundRef.current = player;
      setBuffering(false);
    } catch (err) {
      setBuffering(false);
      setPlaying(false);
      setError(err.message || 'Bölüm çalınamadı.');
    }
  };

  const togglePlay = async () => {
    const sound = soundRef.current;
    if (!sound) {return;}
    if (playing) {sound.pause();} else {sound.play();}
  };

  const cycleRate = async () => {
    const next = nextPlaybackRate(rate);
    setRate(next);
    const sound = soundRef.current;
    if (sound) {
      try { sound.setPlaybackRate(next, 'high'); } catch { /* Ses hazir olmayabilir; hiz yeni bolumde uygulanir. */ }
    }
  };

  const skip = async (deltaSec) => {
    const sound = soundRef.current;
    if (!sound) {return;}
    const target = Math.max(0, Math.min(durationSec || Infinity, positionSec + deltaSec));
    await sound.seekTo(target);
  };

  const renderEpisodePlayer = () => {
    if (!episode) {return null;}
    const progress = durationSec > 0 ? Math.min(1, positionSec / durationSec) : 0;
    return (
      <View style={styles.player}>
        <Text style={styles.playerTitle} numberOfLines={1}>{episode.title}</Text>
        <Text style={styles.playerMeta} numberOfLines={1}>{episode.podcastTitle || podcast?.title}</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatDuration(positionSec)}</Text>
          <Text style={styles.timeText}>{formatDuration(durationSec)}</Text>
        </View>
        <View style={styles.controls}>
          <TouchableOpacity onPress={() => skip(-15)} style={styles.controlBtn} accessibilityLabel="15 saniye geri">
            <Ionicons name="play-back" size={26} color={Colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={togglePlay} style={styles.playBtn} accessibilityLabel={playing ? 'Duraklat' : 'Oynat'}>
            {buffering
              ? <ActivityIndicator color="#FFFFFF" />
              : <Ionicons name={playing ? 'pause' : 'play'} size={30} color="#FFFFFF" />}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => skip(15)} style={styles.controlBtn} accessibilityLabel="15 saniye ileri">
            <Ionicons name="play-forward" size={26} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={cycleRate} style={styles.rateBtn} accessibilityLabel={`Oynatma hızı ${rate}x, değiştirmek için dokun`}>
          <Text style={styles.rateText}>{rate}x</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderPodcastResults = () => (
    <>
      {query.trim().length < 2 && (
        <View style={styles.chipRow}>
          {QUICK_SEARCHES.map((term) => (
            <TouchableOpacity key={term} style={styles.chip} onPress={() => setQuery(term)}>
              <Text style={styles.chipText}>{term}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {searching && <ActivityIndicator color={Colors.primary} style={styles.loader} />}
      {!!error && !searching && <Text style={styles.errorText}>{error}</Text>}
      {follows.length > 0 && (
        <View style={styles.followSection}>
          <Text style={styles.sectionTitle}>Takip Edilenler</Text>
          {follows.map((item) => (
            <TouchableOpacity key={item.id} style={styles.row} onPress={() => openPodcast(item)} activeOpacity={0.8}>
              {item.artwork
                ? <Image source={{ uri: item.artwork }} style={styles.artwork} />
                : <View style={[styles.artwork, styles.artworkFallback]}><Ionicons name="mic" size={24} color="#FFFFFF" /></View>}
              <View style={styles.rowInfo}>
                <Text style={styles.rowTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.rowSub} numberOfLines={1}>{item.author}</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  const next = toggleFollowPodcast(follows, item);
                  setFollows(next);
                  writeFollows(next).catch(() => {});
                }}
                style={styles.unfollowBtn}
                accessibilityLabel={`${item.title} takibini bırak`}
              >
                <Ionicons name="close-circle" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {results.map((item) => (
        <TouchableOpacity key={item.id} style={styles.row} onPress={() => openPodcast(item)} activeOpacity={0.8}>
          {item.artwork
            ? <Image source={{ uri: item.artwork }} style={styles.artwork} />
            : <View style={[styles.artwork, styles.artworkFallback]}><Ionicons name="mic" size={24} color="#FFFFFF" /></View>}
          <View style={styles.rowInfo}>
            <Text style={styles.rowTitle} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.rowSub} numberOfLines={1}>{item.author}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      ))}
    </>
  );

  const renderEpisodes = () => (
    <>
      <TouchableOpacity style={styles.backRow} onPress={closePodcast}>
        <Ionicons name="arrow-back" size={20} color={Colors.primary} />
        <Text style={styles.backText}>Sonuçlara dön</Text>
      </TouchableOpacity>
      <Text style={styles.podcastHeading} numberOfLines={2}>{podcast.title}</Text>
      <Text style={styles.rowSub}>{podcast.author}</Text>
      <TouchableOpacity style={styles.followToggle} onPress={toggleFollow} activeOpacity={0.8}>
        <Ionicons name={isFollowingPodcast(follows, podcast.collectionId) ? 'bookmark' : 'bookmark-outline'} size={16} color={Colors.primary} />
        <Text style={styles.followToggleText}>
          {isFollowingPodcast(follows, podcast.collectionId) ? 'Takibi Bırak' : 'Takip Et'}
        </Text>
      </TouchableOpacity>
      {loadingEpisodes && <ActivityIndicator color={Colors.primary} style={styles.loader} />}
      {!!error && !loadingEpisodes && <Text style={styles.errorText}>{error}</Text>}
      {episodes.map((item) => {
        const active = episode?.id === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.row, active && styles.rowActive]}
            onPress={() => playEpisode(item)}
            activeOpacity={0.8}
          >
            <Ionicons name={active && playing ? 'volume-high' : 'play-circle'} size={30} color={Colors.primary} />
            <View style={styles.rowInfo}>
              <Text style={styles.rowTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.rowSub} numberOfLines={1}>
                {[item.releaseDate, item.durationSec ? formatDuration(item.durationSec) : null].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn} accessibilityLabel="Geri">
            <Ionicons name="chevron-back" size={26} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Podcastler</Text>
          <View style={styles.iconBtn} />
        </View>

        {!podcast && (
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={Colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={onQueryChange}
              placeholder="Podcast ara"
              placeholderTextColor={Colors.textMuted}
              returnKeyType="search"
              autoCorrect={false}
            />
          </View>
        )}

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {podcast ? renderEpisodes() : renderPodcastResults()}
        </ScrollView>

        {renderEpisodePlayer()}
      </SafeAreaView>
    </GradientBackground>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 8,
    backgroundColor: Colors.surface, borderRadius: 12, paddingHorizontal: 12, height: 44,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, marginLeft: 8, fontSize: 16 },
  content: { paddingHorizontal: 16, paddingBottom: 180 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  chip: { backgroundColor: Colors.surface, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  chipText: { color: Colors.textPrimary, fontWeight: '600' },
  loader: { marginVertical: 16 },
  errorText: { color: Colors.textSecondary, textAlign: 'center', marginVertical: 16 },
  row: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8,
    borderRadius: 12, marginTop: 6,
  },
  rowActive: { backgroundColor: Colors.surfaceHighlight },
  artwork: { width: 56, height: 56, borderRadius: 8, marginRight: 12 },
  artworkFallback: { backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  rowInfo: { flex: 1, marginLeft: 8, marginRight: 8 },
  rowTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '600' },
  rowSub: { color: Colors.textSecondary, fontSize: 13, marginTop: 2 },
  backRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  backText: { color: Colors.primary, fontWeight: '600', marginLeft: 4 },
  followSection: { marginTop: 4 },
  sectionTitle: { color: Colors.textSecondary, fontSize: 13, fontWeight: '700', marginTop: 10, marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.5 },
  unfollowBtn: { padding: 6 },
  followToggle: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    backgroundColor: Colors.surface, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, marginTop: 8,
  },
  followToggleText: { color: Colors.primary, fontWeight: '700', fontSize: 13, marginLeft: 4 },
  podcastHeading: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold', marginTop: 4 },
  player: {
    position: 'absolute', left: 12, right: 12, bottom: 78, padding: 14,
    backgroundColor: Colors.surfaceHighlight, borderRadius: 16,
  },
  playerTitle: { color: Colors.textPrimary, fontWeight: 'bold', fontSize: 15 },
  playerMeta: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  progressTrack: { height: 4, backgroundColor: Colors.divider, borderRadius: 2, marginTop: 10, overflow: 'hidden' },
  progressFill: { height: 4, backgroundColor: Colors.primary },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  timeText: { color: Colors.textSecondary, fontSize: 11 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  controlBtn: { padding: 10, marginHorizontal: 16 },
  playBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  rateBtn: {
    alignSelf: 'center', marginTop: 4, paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 12, borderWidth: 1, borderColor: Colors.divider,
  },
  rateText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700' },
});

export default PodcastsScreen;
