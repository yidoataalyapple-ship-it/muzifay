import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Alert, AppState } from 'react-native';
import { createAudioPlayer } from 'expo-audio';
import * as FileSystem from 'expo-file-system';
import * as Network from 'expo-network';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getQueueThroughCurrent, insertSongNext, moveQueueItem as reorderQueue } from '../utils/queue';
import { createDownloadQueue } from '../utils/downloadQueue';
import { addListeningSeconds, emptyStats, normalizeStats, recordSongPlay } from '../utils/listeningStats';
import { buildLibraryBackup, mergeLibraryBackup, parseLibraryBackup } from '../utils/libraryBackup';
import {
  buildPlaybackSession,
  parsePlaybackSession,
  PLAYBACK_SESSION_SAVE_INTERVAL_MS,
} from '../utils/playbackSession';
import { useSettings } from './SettingsContext';

const MusicContext = createContext({});

const STORAGE_KEYS = {
  liked: 'likedSongs',
  recent: 'recentSongs',
  local: 'localSongs',
  playlists: 'userPlaylists',
  preferences: 'playbackPreferences',
  stats: 'listeningStats',
  playbackSession: 'playbackSession',
};

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

const DEMO_SONGS = [
  { id: '1', title: 'Gece Modu', artist: 'Mert Demir', album: 'İstanbul Geceleri', duration: 184, cover: 'https://picsum.photos/400/400?random=1', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', genre: 'Pop', year: '2024' },
  { id: '2', title: 'Yolculuk', artist: 'Zeynep Aksu', album: 'Yolculuk Albümü', duration: 226, cover: 'https://picsum.photos/400/400?random=2', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', genre: 'Rock', year: '2024' },
  { id: '3', title: 'Rüya', artist: 'Can Yılmaz', album: 'Rüyalar', duration: 195, cover: 'https://picsum.photos/400/400?random=3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', genre: 'Electronic', year: '2023' },
  { id: '4', title: 'Deniz Kenarı', artist: 'Elif Günay', album: 'Yaz Şarkıları', duration: 210, cover: 'https://picsum.photos/400/400?random=4', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', genre: 'Pop', year: '2024' },
  { id: '5', title: 'Fırtına', artist: 'Kaya Erdem', album: 'Doğanın Sesi', duration: 245, cover: 'https://picsum.photos/400/400?random=5', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', genre: 'Rock', year: '2023' },
  { id: '6', title: 'Şehir Işıkları', artist: 'Mert Demir', album: 'İstanbul Geceleri', duration: 198, cover: 'https://picsum.photos/400/400?random=6', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3', genre: 'Electronic', year: '2024' },
  { id: '7', title: 'Güneş Doğuşu', artist: 'Ayşe Kaya', album: 'Sabahlar', duration: 175, cover: 'https://picsum.photos/400/400?random=7', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3', genre: 'Jazz', year: '2024' },
  { id: '8', title: 'Kardelen', artist: 'Burak Yılmaz', album: 'Kış Şarkıları', duration: 230, cover: 'https://picsum.photos/400/400?random=8', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3', genre: 'Classical', year: '2023' },
];

const DEMO_ALBUMS = [
  { id: '1', title: 'İstanbul Geceleri', artist: 'Mert Demir', cover: 'https://picsum.photos/400/400?random=10', year: '2024', songs: ['1', '6'] },
  { id: '2', title: 'Yolculuk Albümü', artist: 'Zeynep Aksu', cover: 'https://picsum.photos/400/400?random=11', year: '2024', songs: ['2'] },
  { id: '3', title: 'Rüyalar', artist: 'Can Yılmaz', cover: 'https://picsum.photos/400/400?random=12', year: '2023', songs: ['3'] },
  { id: '4', title: 'Yaz Şarkıları', artist: 'Elif Günay', cover: 'https://picsum.photos/400/400?random=13', year: '2024', songs: ['4'] },
];

const parseArray = (value) => {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const parseObject = (value) => {
  try {
    const parsed = JSON.parse(value || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const persist = async (key, value) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`${key} kaydedilemedi:`, error);
    throw new Error('Değişiklik cihaza kaydedilemedi. Tekrar deneyin.');
  }
};

export const MusicProvider = ({ children }) => {
  const { settings } = useSettings();
  const [songs] = useState(DEMO_SONGS);
  const [albums] = useState(DEMO_ALBUMS);
  const [playlists, setPlaylists] = useState([]);
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [likedSongs, setLikedSongs] = useState([]);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [shuffleMode, setShuffleMode] = useState(false);
  const [repeatMode, setRepeatMode] = useState('none');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [recentSongs, setRecentSongs] = useState([]);
  const [localSongs, setLocalSongs] = useState([]);
  const [sleepTimerEnd, setSleepTimerEnd] = useState(null);
  const [downloadProgress, setDownloadProgress] = useState({});
  const [listeningStats, setListeningStats] = useState(emptyStats());
  const [isHydrated, setIsHydrated] = useState(false);

  const soundRef = useRef(null);
  const currentSongRef = useRef(null);
  const queueRef = useRef([]);
  const queueIndexRef = useRef(-1);
  const repeatModeRef = useRef('none');
  const shuffleModeRef = useRef(false);
  const playbackRateRef = useRef(1);
  const recentSongsRef = useRef([]);
  const localSongsRef = useRef([]);
  const playlistsRef = useRef([]);
  const likedSongsRef = useRef([]);
  const allSongsRef = useRef(DEMO_SONGS);
  const playRequestRef = useRef(0);
  // expo-audio: kaynak henuz yuklenmeden seekTo cagrisi guvenli olmadigindan
  // hedef konum, ilk "yuklendi" durum guncellemesinde uygulanir.
  const pendingSeekRef = useRef(null);
  // Parça doğal olarak bittiğinde didJustFinish kaydı yapar; playSong'daki
  // eski-ses kaldırma adımının aynı oturumu ikinci kez saymasını engeller.
  const finishRecordedRef = useRef(false);
  const playNextRef = useRef(null);
  const sleepTimerRef = useRef(null);
  const positionRef = useRef(0);
  const durationRef = useRef(0);
  const settingsRef = useRef(settings);
  const downloadTasksRef = useRef(new Map());
  const downloadQueueRef = useRef(createDownloadQueue({ concurrency: 1 }));
  const statsRef = useRef(emptyStats());
  const isHydratedRef = useRef(false);
  const lastSessionSaveRef = useRef(0);
  const sessionWriteRef = useRef(Promise.resolve());

  useEffect(() => { settingsRef.current = settings; }, [settings]);

  const savePlaybackSession = useCallback((force = false) => {
    if (!isHydratedRef.current) {return false;}
    const now = Date.now();
    if (!force && now - lastSessionSaveRef.current < PLAYBACK_SESSION_SAVE_INTERVAL_MS) {return false;}
    lastSessionSaveRef.current = now;

    const session = buildPlaybackSession({
      currentSong: currentSongRef.current,
      queue: queueRef.current,
      queueIndex: queueIndexRef.current,
      position: positionRef.current,
      duration: durationRef.current,
    }, now);
    const serialized = session ? JSON.stringify(session) : null;

    // Yazmalar sıraya alınır; eski bir anlık görüntü yenisinin üzerine yazılamaz.
    sessionWriteRef.current = sessionWriteRef.current
      .catch(() => {})
      .then(() => (
        serialized
          ? AsyncStorage.setItem(STORAGE_KEYS.playbackSession, serialized)
          : AsyncStorage.removeItem(STORAGE_KEYS.playbackSession)
      ))
      .catch(() => {
        // Oturum kaydedilemese bile oynatma kesilmez.
      });
    return true;
  }, []);

  const updateQueue = useCallback((nextQueue, nextIndex) => {
    queueRef.current = nextQueue;
    queueIndexRef.current = nextIndex;
    setQueue(nextQueue);
    setQueueIndex(nextIndex);
  }, []);

  useEffect(() => {
    allSongsRef.current = [...songs, ...localSongs];
  }, [songs, localSongs]);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const [liked, recent, local, savedPlaylists, preferences, stats, savedSession] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.liked),
          AsyncStorage.getItem(STORAGE_KEYS.recent),
          AsyncStorage.getItem(STORAGE_KEYS.local),
          AsyncStorage.getItem(STORAGE_KEYS.playlists),
          AsyncStorage.getItem(STORAGE_KEYS.preferences),
          AsyncStorage.getItem(STORAGE_KEYS.stats),
          AsyncStorage.getItem(STORAGE_KEYS.playbackSession),
        ]);
        if (!active) {return;}

        const likedList = parseArray(liked);
        const recentList = parseArray(recent);
        const localList = parseArray(local);
        const playlistList = parseArray(savedPlaylists);
        const prefs = parseObject(preferences);
        const restoredStats = normalizeStats(stats ? parseObject(stats) : null);
        const restoredSession = savedSession ? parsePlaybackSession(savedSession) : null;

        likedSongsRef.current = likedList;
        recentSongsRef.current = recentList;
        localSongsRef.current = localList;
        playlistsRef.current = playlistList;
        statsRef.current = restoredStats;
        allSongsRef.current = [...DEMO_SONGS, ...localList];
        repeatModeRef.current = ['none', 'all', 'one'].includes(prefs.repeatMode) ? prefs.repeatMode : 'none';
        shuffleModeRef.current = Boolean(prefs.shuffleMode);
        playbackRateRef.current = PLAYBACK_RATES.includes(prefs.playbackRate) ? prefs.playbackRate : 1;

        if (restoredSession) {
          // Yalnızca arayüz ve referanslar geri yüklenir; ses nesnesi kullanıcı
          // oynat düğmesine dokunana kadar oluşturulmaz, böylece otomatik çalmaz.
          currentSongRef.current = restoredSession.currentSong;
          queueRef.current = restoredSession.queue;
          queueIndexRef.current = restoredSession.queueIndex;
          positionRef.current = restoredSession.position;
          durationRef.current = restoredSession.duration;
          setCurrentSong(restoredSession.currentSong);
          setQueue(restoredSession.queue);
          setQueueIndex(restoredSession.queueIndex);
          setPosition(restoredSession.position);
          setDuration(restoredSession.duration);
          setIsPlaying(false);
          setIsBuffering(false);
        }

        setLikedSongs(likedList);
        setRecentSongs(recentList);
        setLocalSongs(localList);
        setPlaylists(playlistList);
        setListeningStats(restoredStats);
        setRepeatMode(repeatModeRef.current);
        setShuffleMode(shuffleModeRef.current);
        setPlaybackRate(playbackRateRef.current);
      } catch (error) {
        console.error('Müzik verileri yüklenemedi:', error);
      } finally {
        if (active) {
          isHydratedRef.current = true;
          setIsHydrated(true);
        }
      }
    };
    hydrate();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (isHydrated) {savePlaybackSession(true);}
  }, [currentSong, isHydrated, isPlaying, queue, queueIndex, savePlaybackSession]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {savePlaybackSession(true);}
    });
    return () => subscription.remove();
  }, [savePlaybackSession]);

  const recordListening = useCallback((song, playedSeconds = 0) => {
    if (!song?.id) {return;}
    const nextStats = recordSongPlay(statsRef.current, song, playedSeconds);
    statsRef.current = nextStats;
    setListeningStats(nextStats);
    AsyncStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(nextStats)).catch(() => {
      // İstatistik kaydı başarısız olsa bile oynatma devam eder.
    });
  }, []);

  // Parça zaten 'çalındı' olarak sayıldığı için burada çalma sayısı artmaz;
  // yalnızca dinlenen süre istatistiğe eklenir.
  const recordListeningSeconds = useCallback((song, playedSeconds = 0) => {
    if (!song?.id) {return;}
    const nextStats = addListeningSeconds(statsRef.current, song, playedSeconds);
    statsRef.current = nextStats;
    setListeningStats(nextStats);
    AsyncStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(nextStats)).catch(() => {});
  }, []);

  const addToRecent = useCallback(async (song) => {
    const nextRecent = [song, ...recentSongsRef.current.filter((item) => item.id !== song.id)].slice(0, 30);
    recentSongsRef.current = nextRecent;
    setRecentSongs(nextRecent);
    try {
      await persist(STORAGE_KEYS.recent, nextRecent);
    } catch {
      // Oynatma, geçmiş kaydı başarısız olsa bile devam eder.
    }
  }, []);

  const handlePlaybackStatus = useCallback((status, requestId) => {
    if (requestId !== playRequestRef.current) {return;}
    if (!status.isLoaded) {
      if (status.error) {
        setIsPlaying(false);
        setIsBuffering(false);
        Alert.alert('Parça açılamadı', 'Ses dosyasına erişilemiyor. Bağlantınızı veya dosyayı kontrol edin.');
      }
      return;
    }

    // Yeni kaynak yeni yüklendiğinde bekleyen konum atamasını uygula.
    if (pendingSeekRef.current !== null) {
      const target = pendingSeekRef.current;
      pendingSeekRef.current = null;
      soundRef.current?.seekTo(target).catch(() => {});
    }

    // expo-audio durum alanları saniye cinsinden gelir (eski expo-av milisaniyeydi).
    const nextPosition = status.currentTime || 0;
    const nextDuration = status.duration || 0;
    positionRef.current = nextPosition;
    durationRef.current = nextDuration;
    setPosition(nextPosition);
    setDuration(nextDuration);
    setIsPlaying(Boolean(status.playing));
    setIsBuffering(Boolean(status.isBuffering));
    savePlaybackSession();

    if (status.didJustFinish) {
      const finishedSong = currentSongRef.current;
      const listenedSeconds = status.duration || status.currentTime || 0;
      if (finishedSong && listenedSeconds > 3) {
        // Parça başında zaten 1 çalma kaydı düşüldü; burada yalnızca süre eklenir.
        // İkinci bir recordSongPlay çağrısı parçayı iki kez çalınmış sayardı.
        recordListeningSeconds(finishedSong, listenedSeconds);
        finishRecordedRef.current = true;
      }
      if (repeatModeRef.current === 'one') {
        const player = soundRef.current;
        if (player) {
          player.seekTo(0)
            .then(() => player.play())
            .catch(() => setIsPlaying(false));
        }
      } else {
        playNextRef.current?.(true);
      }
    }
  }, [recordListeningSeconds, savePlaybackSession]);

  const ensureNetworkAllowed = useCallback(async (isDownload = false) => {
    const network = await Network.getNetworkStateAsync();
    if (network.isInternetReachable === false) {
      throw new Error('İnternet bağlantısı bulunamadı. Bağlantını kontrol edip tekrar dene.');
    }
    const isCellular = network.type === Network.NetworkStateType.CELLULAR;
    if (isDownload && isCellular && settingsRef.current.wifiOnlyDownloads) {
      throw new Error('Yalnızca Wi-Fi ile indirme açık. Wi-Fi’ya bağlan veya Ayarlar’dan bu tercihi değiştir.');
    }
    if (!isDownload && isCellular && !settingsRef.current.streamOnCellular) {
      throw new Error('Hücresel veriyle oynatma kapalı. Wi-Fi’ya bağlan veya Ayarlar’dan bu tercihi değiştir.');
    }
  }, []);

  const playSong = useCallback(async (song, songQueue = null, options = {}) => {
    if (!song?.url) {
      Alert.alert('Parça çalınamadı', 'Geçerli bir ses dosyası bulunamadı.');
      return false;
    }

    const requestedStartPosition = Number.isFinite(options.startPosition)
      ? Math.max(0, options.startPosition)
      : 0;
    const startPosition = song.duration > 0 && requestedStartPosition >= song.duration
      ? 0
      : requestedStartPosition;
    const isSessionResume = options.resumeSession === true;

    // İsteği ağ kontrolünden önce sıraya al: yavaş kalan eski bir kontrol,
    // kullanıcının daha sonra seçtiği parçayı yeniden başlatamamalı.
    const requestId = ++playRequestRef.current;
    setIsBuffering(true);

    if (/^https?:\/\//i.test(song.url)) {
      try {
        await ensureNetworkAllowed(false);
      } catch (error) {
        if (requestId === playRequestRef.current) {
          setIsBuffering(false);
          Alert.alert('Çevrimiçi oynatma kullanılamıyor', error.message || 'Ağ bağlantısı doğrulanamadı.');
        }
        return false;
      }
    }

    if (requestId !== playRequestRef.current) {return false;}
    try {
      const previousSound = soundRef.current;
      soundRef.current = null;
      if (previousSound) {
        if (!finishRecordedRef.current && currentSongRef.current && positionRef.current > 3) {
          // Bu parça başında zaten 1 çalma olarak kayıtlı; geçişte yalnızca süre eklenir.
          recordListeningSeconds(currentSongRef.current, positionRef.current);
        }
        finishRecordedRef.current = false;
        previousSound.remove();
      }

      const requestedQueue = songQueue?.length ? songQueue : allSongsRef.current;
      const nextQueue = requestedQueue.some((item) => item.id === song.id)
        ? requestedQueue
        : [song, ...requestedQueue];
      const nextIndex = nextQueue.findIndex((item) => item.id === song.id);
      updateQueue(nextQueue, nextIndex);

      // expo-audio: createAudioPlayer senkron kurulum yapar; yukleme olaylari
      // playbackStatusUpdate uzerinden gelir (bkz. handlePlaybackStatus).
      const player = createAudioPlayer({ uri: song.url }, 500);
      player.addListener('playbackStatusUpdate', (status) => handlePlaybackStatus(status, requestId));
      player.shouldCorrectPitch = true;
      player.playbackRate = playbackRateRef.current;
      soundRef.current = player;
      pendingSeekRef.current = startPosition > 0 ? startPosition : null;
      player.play();

      if (requestId !== playRequestRef.current) {
        player.remove();
        return false;
      }

      currentSongRef.current = song;
      positionRef.current = startPosition;
      durationRef.current = song.duration || 0;
      setCurrentSong(song);
      setPosition(startPosition);
      setDuration(song.duration || 0);
      setIsPlaying(true);
      setIsBuffering(false);
      addToRecent(song);
      if (!isSessionResume) {recordListening(song, 0);}
      savePlaybackSession(true);
      return true;
    } catch (error) {
      if (requestId === playRequestRef.current) {
        console.error('Şarkı çalma hatası:', error);
        setIsPlaying(false);
        setIsBuffering(false);
        Alert.alert('Parça çalınamadı', 'Ses kaynağına ulaşılamadı. İnternet bağlantınızı veya yerel dosyayı kontrol edin.');
      }
      return false;
    }
  }, [addToRecent, ensureNetworkAllowed, handlePlaybackStatus, updateQueue, recordListening, recordListeningSeconds, savePlaybackSession]);

  const playNext = useCallback(async (automatic = false) => {
    if (automatic && !settingsRef.current.autoplay) {
      setIsPlaying(false);
      setIsBuffering(false);
      return false;
    }
    const activeQueue = queueRef.current.length ? queueRef.current : allSongsRef.current;
    if (!activeQueue.length) {return false;}

    let nextIndex;
    if (shuffleModeRef.current && activeQueue.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * activeQueue.length);
      } while (nextIndex === queueIndexRef.current);
    } else {
      nextIndex = queueIndexRef.current + 1;
      if (nextIndex >= activeQueue.length) {
        if (repeatModeRef.current === 'all' || !automatic) {
          nextIndex = 0;
        } else {
          setIsPlaying(false);
          setIsBuffering(false);
          return false;
        }
      }
    }
    return playSong(activeQueue[nextIndex], activeQueue);
  }, [playSong]);

  useEffect(() => { playNextRef.current = playNext; }, [playNext]);

  const playPrevious = useCallback(async () => {
    if (positionRef.current > 3 && soundRef.current) {
      await soundRef.current.seekTo(0);
      return true;
    }
    const activeQueue = queueRef.current.length ? queueRef.current : allSongsRef.current;
    if (!activeQueue.length) {return false;}
    const previousIndex = queueIndexRef.current <= 0 ? activeQueue.length - 1 : queueIndexRef.current - 1;
    return playSong(activeQueue[previousIndex], activeQueue);
  }, [playSong]);

  const togglePlay = useCallback(async () => {
    try {
      if (!soundRef.current) {
        if (currentSongRef.current) {
          return await playSong(currentSongRef.current, queueRef.current, {
            startPosition: positionRef.current,
            resumeSession: true,
          });
        }
        if (queueRef.current.length) {return await playSong(queueRef.current[0], queueRef.current);}
        if (allSongsRef.current.length) {return await playSong(allSongsRef.current[0]);}
        return false;
      }
      if (isPlaying) {
        soundRef.current.pause();
        setIsPlaying(false);
      } else {
        soundRef.current.play();
        setIsPlaying(true);
      }
      return true;
    } catch (error) {
      console.error('Oynatma durumu değiştirilemedi:', error);
      Alert.alert('Oynatma hatası', 'İşlem tamamlanamadı. Parçayı yeniden seçmeyi deneyin.');
      return false;
    }
  }, [isPlaying, playSong]);

  const seekTo = useCallback(async (seconds) => {
    if (!soundRef.current && !currentSongRef.current) {return false;}
    const requestedPosition = Math.max(0, Number(seconds) || 0);
    const safePosition = durationRef.current > 0
      ? Math.min(requestedPosition, durationRef.current)
      : requestedPosition;
    if (soundRef.current) {await soundRef.current.seekTo(safePosition);}
    positionRef.current = safePosition;
    setPosition(safePosition);
    savePlaybackSession(true);
    return true;
  }, [savePlaybackSession]);

  const replayCurrent = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.seekTo(0);
      soundRef.current.play();
      return true;
    }
    if (currentSongRef.current) {
      return playSong(currentSongRef.current, queueRef.current, { startPosition: 0 });
    }
    return false;
  }, [playSong]);

  const toggleLike = useCallback(async (songId) => {
    const previousLiked = likedSongsRef.current;
    const nextLiked = previousLiked.includes(songId)
      ? previousLiked.filter((id) => id !== songId)
      : [...previousLiked, songId];
    likedSongsRef.current = nextLiked;
    setLikedSongs(nextLiked);
    try {
      await persist(STORAGE_KEYS.liked, nextLiked);
      return true;
    } catch {
      likedSongsRef.current = previousLiked;
      setLikedSongs(previousLiked);
      Alert.alert('Kaydedilemedi', 'Beğeni değişikliği cihaza kaydedilemedi. Tekrar deneyin.');
      return false;
    }
  }, []);

  const isLiked = useCallback((songId) => likedSongs.includes(songId), [likedSongs]);
  const getLikedSongsList = useCallback(() => {
    const catalog = [
      ...songs,
      ...localSongs,
      ...recentSongs,
      ...playlists.flatMap((playlist) => playlist.songs || []),
    ];
    const uniqueCatalog = [...new Map(catalog.map((song) => [song.id, song])).values()];
    return uniqueCatalog.filter((song) => likedSongs.includes(song.id));
  }, [songs, localSongs, recentSongs, playlists, likedSongs]);

  const toggleShuffle = useCallback(() => {
    const next = !shuffleModeRef.current;
    shuffleModeRef.current = next;
    setShuffleMode(next);
    persist(STORAGE_KEYS.preferences, {
      shuffleMode: next,
      repeatMode: repeatModeRef.current,
      playbackRate: playbackRateRef.current,
    }).catch(() => {});
  }, []);

  const toggleRepeat = useCallback(() => {
    const modes = ['none', 'all', 'one'];
    const next = modes[(modes.indexOf(repeatModeRef.current) + 1) % modes.length];
    repeatModeRef.current = next;
    setRepeatMode(next);
    persist(STORAGE_KEYS.preferences, {
      shuffleMode: shuffleModeRef.current,
      repeatMode: next,
      playbackRate: playbackRateRef.current,
    }).catch(() => {});
  }, []);

  const changePlaybackRate = useCallback(async (rate) => {
    if (!PLAYBACK_RATES.includes(rate)) {return false;}
    const previousRate = playbackRateRef.current;
    if (rate === previousRate) {return true;}

    playbackRateRef.current = rate;
    setPlaybackRate(rate);
    try {
      if (soundRef.current) {soundRef.current.setPlaybackRate(rate, 'high');}
      await persist(STORAGE_KEYS.preferences, {
        shuffleMode: shuffleModeRef.current,
        repeatMode: repeatModeRef.current,
        playbackRate: rate,
      });
      return true;
    } catch (error) {
      console.error('Oynatma hızı değiştirilemedi:', error);
      playbackRateRef.current = previousRate;
      setPlaybackRate(previousRate);
      if (soundRef.current) {soundRef.current.setPlaybackRate(previousRate, 'high');}
      Alert.alert('Hız değiştirilemedi', 'Oynatma hızı ayarı uygulanamadı veya cihaza kaydedilemedi. Tekrar deneyin.');
      return false;
    }
  }, []);

  const savePlaylists = useCallback(async (nextPlaylists) => {
    await persist(STORAGE_KEYS.playlists, nextPlaylists);
    playlistsRef.current = nextPlaylists;
    setPlaylists(nextPlaylists);
  }, []);

  const createPlaylist = useCallback(async (title) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {throw new Error('Çalma listesi adı boş olamaz.');}
    const playlist = {
      id: `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: cleanTitle,
      songs: [],
      createdAt: new Date().toISOString(),
      cover: 'https://picsum.photos/400/400?random=30',
    };
    await savePlaylists([...playlistsRef.current, playlist]);
    return playlist;
  }, [savePlaylists]);

  const renamePlaylist = useCallback(async (playlistId, title) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {throw new Error('Çalma listesi adı boş olamaz.');}
    const next = playlistsRef.current.map((playlist) => (
      playlist.id === playlistId ? { ...playlist, title: cleanTitle } : playlist
    ));
    await savePlaylists(next);
  }, [savePlaylists]);

  const deletePlaylist = useCallback(async (playlistId) => {
    await savePlaylists(playlistsRef.current.filter((playlist) => playlist.id !== playlistId));
  }, [savePlaylists]);

  const addSongToPlaylist = useCallback(async (playlistId, song) => {
    const target = playlistsRef.current.find((playlist) => playlist.id === playlistId);
    if (!target) {throw new Error('Çalma listesi bulunamadı.');}
    if (target.songs.some((item) => item.id === song.id)) {return false;}
    const next = playlistsRef.current.map((playlist) => (
      playlist.id === playlistId
        ? { ...playlist, songs: [...playlist.songs, song], cover: playlist.songs.length ? playlist.cover : song.cover }
        : playlist
    ));
    await savePlaylists(next);
    return true;
  }, [savePlaylists]);

  const removeSongFromPlaylist = useCallback(async (playlistId, songId) => {
    const next = playlistsRef.current.map((playlist) => (
      playlist.id === playlistId
        ? { ...playlist, songs: playlist.songs.filter((song) => song.id !== songId) }
        : playlist
    ));
    await savePlaylists(next);
  }, [savePlaylists]);

  const playQueueIndex = useCallback((index) => {
    const song = queueRef.current[index];
    return song ? playSong(song, queueRef.current) : Promise.resolve(false);
  }, [playSong]);

  const addToQueue = useCallback((song) => {
    if (!song || queueRef.current.some((item) => item.id === song.id)) {return false;}
    const nextQueue = [...queueRef.current, song];
    updateQueue(nextQueue, queueIndexRef.current);
    return true;
  }, [updateQueue]);

  const playNextInQueue = useCallback((song) => {
    if (!song || currentSongRef.current?.id === song.id) {return false;}
    const hasActiveSongWithoutQueue = !queueRef.current.length && currentSongRef.current;
    const activeQueue = hasActiveSongWithoutQueue ? [currentSongRef.current] : queueRef.current;
    const activeIndex = hasActiveSongWithoutQueue ? 0 : queueIndexRef.current;
    const result = insertSongNext(activeQueue, activeIndex, song);
    if (!result.added) {return false;}
    updateQueue(result.queue, result.index);
    return true;
  }, [updateQueue]);

  const clearUpcomingQueue = useCallback(() => {
    const nextQueue = getQueueThroughCurrent(queueRef.current, queueIndexRef.current);
    if (nextQueue.length === queueRef.current.length) {return false;}
    updateQueue(nextQueue, nextQueue.length ? queueIndexRef.current : -1);
    return true;
  }, [updateQueue]);

  const moveQueueItem = useCallback((fromIndex, toIndex) => {
    const result = reorderQueue(queueRef.current, queueIndexRef.current, fromIndex, toIndex);
    if (!result.moved) {return false;}
    updateQueue(result.queue, result.index);
    savePlaybackSession(true);
    return true;
  }, [savePlaybackSession, updateQueue]);

  const removeFromQueue = useCallback(async (songId) => {
    const activeQueue = queueRef.current;
    const removedIndex = activeQueue.findIndex((song) => song.id === songId);
    if (removedIndex < 0) {return false;}
    const nextQueue = activeQueue.filter((song) => song.id !== songId);

    if (currentSongRef.current?.id === songId) {
      if (!nextQueue.length) {
        ++playRequestRef.current;
        soundRef.current?.remove();
        soundRef.current = null;
        currentSongRef.current = null;
        positionRef.current = 0;
        durationRef.current = 0;
        setCurrentSong(null);
        setPosition(0);
        setDuration(0);
        setIsPlaying(false);
        updateQueue([], -1);
        return true;
      }
      const nextSong = nextQueue[Math.min(removedIndex, nextQueue.length - 1)];
      return playSong(nextSong, nextQueue);
    }

    const nextIndex = removedIndex < queueIndexRef.current ? queueIndexRef.current - 1 : queueIndexRef.current;
    updateQueue(nextQueue, nextIndex);
    return true;
  }, [playSong, updateQueue]);

  const importLocalSongs = useCallback(async (assets) => {
    const imported = [];
    const directory = `${FileSystem.documentDirectory}music/`;
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });

    for (let index = 0; index < assets.length; index += 1) {
      const asset = assets[index];
      const safeName = (asset.name || `sarki-${Date.now()}.mp3`).replace(/[^a-zA-Z0-9ğüşöçıİĞÜŞÖÇ._-]/g, '_');
      const destination = `${directory}${Date.now()}-${index}-${safeName}`;
      await FileSystem.copyAsync({ from: asset.uri, to: destination });
      imported.push({
        id: `local-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
        title: (asset.name || 'Bilinmeyen Şarkı').replace(/\.[^/.]+$/, ''),
        artist: 'Yerel Dosya',
        album: 'Cihazdan',
        duration: 0,
        cover: 'https://picsum.photos/400/400?random=99',
        url: destination,
        genre: 'Yerel',
        isLocal: true,
        size: asset.size || 0,
      });
    }

    const nextLocal = [...localSongsRef.current, ...imported];
    await persist(STORAGE_KEYS.local, nextLocal);
    localSongsRef.current = nextLocal;
    allSongsRef.current = [...songs, ...nextLocal];
    setLocalSongs(nextLocal);
    return imported;
  }, [songs]);

  const runDownload = useCallback(async (song) => {
    const sourceUrl = song?.url;
    if (!sourceUrl || !/^https?:\/\//i.test(sourceUrl)) {
      throw new Error('İndirilecek geçerli bir internet ses bağlantısı bulunamadı.');
    }
    if (localSongsRef.current.some((item) => item.sourceUrl === sourceUrl)) {
      throw new Error('Bu içerik zaten indirilenler kitaplığında bulunuyor.');
    }
    if (downloadTasksRef.current.has(song.id)) {
      throw new Error('Bu içerik şu anda indiriliyor.');
    }

    await ensureNetworkAllowed(true);
    const directory = `${FileSystem.documentDirectory}music/`;
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
    const extensionMatch = sourceUrl.split(/[?#]/)[0].match(/\.([a-zA-Z0-9]+)$/);
    const extension = extensionMatch ? extensionMatch[1].toLowerCase().replace(/[^a-z0-9]/g, '') : 'm4a';
    const safeId = String(song.id).replace(/[^a-zA-Z0-9_-]/g, '_');
    const destination = `${directory}${Date.now()}-${safeId}.${extension || 'm4a'}`;

    setDownloadProgress((current) => ({ ...current, [song.id]: 0 }));
    const task = FileSystem.createDownloadResumable(
      sourceUrl,
      destination,
      {},
      ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
        const progress = totalBytesExpectedToWrite > 0
          ? Math.min(1, totalBytesWritten / totalBytesExpectedToWrite)
          : 0;
        setDownloadProgress((current) => ({ ...current, [song.id]: progress }));
      },
    );
    downloadTasksRef.current.set(song.id, task);

    try {
      const result = await task.downloadAsync();
      if (!result?.uri || (result.status && result.status >= 400)) {
        throw new Error(`Ses dosyası indirilemedi${result?.status ? ` (${result.status})` : ''}.`);
      }
      const fileInfo = await FileSystem.getInfoAsync(result.uri);
      if (!fileInfo.exists || fileInfo.size === 0) {throw new Error('İndirilen ses dosyası boş veya erişilemez.');}

      const downloaded = {
        ...song,
        id: `download-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: result.uri,
        sourceUrl,
        isLocal: true,
        isOnline: false,
        isDownload: true,
        downloadedAt: new Date().toISOString(),
        size: fileInfo.size || 0,
      };
      const nextLocal = [...localSongsRef.current, downloaded];
      await persist(STORAGE_KEYS.local, nextLocal);
      localSongsRef.current = nextLocal;
      allSongsRef.current = [...songs, ...nextLocal];
      setLocalSongs(nextLocal);
      return downloaded;
    } catch (error) {
      await FileSystem.deleteAsync(destination, { idempotent: true }).catch(() => {});
      if (error?.message?.toLowerCase().includes('cancel')) {throw new Error('İndirme iptal edildi.');}
      throw error;
    } finally {
      downloadTasksRef.current.delete(song.id);
      setDownloadProgress((current) => {
        const next = { ...current };
        delete next[song.id];
        return next;
      });
    }
  }, [ensureNetworkAllowed, songs]);

  // İndirmeler sıraya girer; aynı anda tek indirme çalışır, kalanlar 'sırada' bekler.
  const downloadSong = useCallback(
    (song) => downloadQueueRef.current.add(song.id, () => runDownload(song)),
    [runDownload],
  );

  const cancelDownload = useCallback(async (songId) => {
    if (downloadQueueRef.current.cancelQueued(songId)) {return true;}
    const task = downloadTasksRef.current.get(songId);
    if (!task) {return false;}
    await task.cancelAsync();
    downloadTasksRef.current.delete(songId);
    return true;
  }, []);

  const removeLocalSong = useCallback(async (songId) => {
    const target = localSongsRef.current.find((song) => song.id === songId);
    if (!target) {return;}
    const nextLocal = localSongsRef.current.filter((song) => song.id !== songId);
    await persist(STORAGE_KEYS.local, nextLocal);
    localSongsRef.current = nextLocal;
    allSongsRef.current = [...songs, ...nextLocal];
    setLocalSongs(nextLocal);

    const nextLiked = likedSongsRef.current.filter((id) => id !== songId);
    likedSongsRef.current = nextLiked;
    setLikedSongs(nextLiked);
    await persist(STORAGE_KEYS.liked, nextLiked);
    const nextRecent = recentSongsRef.current.filter((song) => song.id !== songId);
    recentSongsRef.current = nextRecent;
    setRecentSongs(nextRecent);
    await persist(STORAGE_KEYS.recent, nextRecent);
    const nextPlaylists = playlistsRef.current.map((playlist) => ({
      ...playlist,
      songs: playlist.songs.filter((song) => song.id !== songId),
    }));
    await savePlaylists(nextPlaylists);

    if (currentSongRef.current?.id === songId) {
      ++playRequestRef.current;
      soundRef.current?.remove();
      soundRef.current = null;
      currentSongRef.current = null;
      positionRef.current = 0;
      durationRef.current = 0;
      setCurrentSong(null);
      setPosition(0);
      setDuration(0);
      setIsPlaying(false);
    }
    const nextQueue = queueRef.current.filter((song) => song.id !== songId);
    const nextQueueIndex = currentSongRef.current
      ? nextQueue.findIndex((song) => song.id === currentSongRef.current.id)
      : -1;
    updateQueue(nextQueue, nextQueueIndex);
    if (target.url.startsWith(FileSystem.documentDirectory)) {
      await FileSystem.deleteAsync(target.url, { idempotent: true });
    }
  }, [savePlaylists, songs, updateQueue]);

  const clearDownloadedSongs = useCallback(async () => {
    const downloadedIds = localSongsRef.current.filter((song) => song.isDownload).map((song) => song.id);
    for (const songId of downloadedIds) {
      await removeLocalSong(songId);
    }
    return downloadedIds.length;
  }, [removeLocalSong]);

  const setSleepTimer = useCallback((minutes) => {
    if (sleepTimerRef.current) {clearTimeout(sleepTimerRef.current);}
    sleepTimerRef.current = null;
    if (!minutes) {
      setSleepTimerEnd(null);
      return;
    }
    const end = Date.now() + minutes * 60 * 1000;
    setSleepTimerEnd(end);
    sleepTimerRef.current = setTimeout(() => {
      soundRef.current?.pause();
      setIsPlaying(false);
      setSleepTimerEnd(null);
      sleepTimerRef.current = null;
    }, minutes * 60 * 1000);
  }, []);

  const exportLibraryBackup = useCallback(() => buildLibraryBackup({
    likedSongs: likedSongsRef.current,
    recentSongs: recentSongsRef.current,
    playlists: playlistsRef.current,
    listeningStats: statsRef.current,
    playbackPreferences: {
      shuffleMode: shuffleModeRef.current,
      repeatMode: repeatModeRef.current,
      playbackRate: playbackRateRef.current,
    },
  }), []);

  const restoreLibraryBackup = useCallback(async (text) => {
    const imported = parseLibraryBackup(text);
    const merged = mergeLibraryBackup({
      likedSongs: likedSongsRef.current,
      recentSongs: recentSongsRef.current,
      playlists: playlistsRef.current,
      listeningStats: statsRef.current,
      playbackPreferences: {
        shuffleMode: shuffleModeRef.current,
        repeatMode: repeatModeRef.current,
        playbackRate: playbackRateRef.current,
      },
    }, imported);

    await Promise.all([
      persist(STORAGE_KEYS.liked, merged.likedSongs),
      persist(STORAGE_KEYS.recent, merged.recentSongs),
      persist(STORAGE_KEYS.playlists, merged.playlists),
      persist(STORAGE_KEYS.stats, merged.listeningStats),
      persist(STORAGE_KEYS.preferences, merged.playbackPreferences),
    ]);

    likedSongsRef.current = merged.likedSongs;
    recentSongsRef.current = merged.recentSongs;
    playlistsRef.current = merged.playlists;
    statsRef.current = merged.listeningStats;
    repeatModeRef.current = merged.playbackPreferences.repeatMode;
    shuffleModeRef.current = merged.playbackPreferences.shuffleMode;
    playbackRateRef.current = merged.playbackPreferences.playbackRate;

    setLikedSongs(merged.likedSongs);
    setRecentSongs(merged.recentSongs);
    setPlaylists(merged.playlists);
    setListeningStats(merged.listeningStats);
    setRepeatMode(merged.playbackPreferences.repeatMode);
    setShuffleMode(merged.playbackPreferences.shuffleMode);
    setPlaybackRate(merged.playbackPreferences.playbackRate);
    if (soundRef.current) {
      soundRef.current.setPlaybackRate(merged.playbackPreferences.playbackRate, 'high');
    }
    return merged.summary;
  }, []);

  useEffect(() => () => {
    savePlaybackSession(true);
    isHydratedRef.current = false;
    ++playRequestRef.current;
    if (sleepTimerRef.current) {clearTimeout(sleepTimerRef.current);}
    downloadTasksRef.current.forEach((task) => task.cancelAsync().catch(() => {}));
    soundRef.current?.remove();
  }, [savePlaybackSession]);

  const getSongsByAlbum = useCallback((albumId) => {
    const album = albums.find((item) => item.id === albumId);
    return album ? songs.filter((song) => album.songs.includes(song.id)) : [];
  }, [albums, songs]);

  const getSongsByArtist = useCallback((artistName) => (
    [...songs, ...localSongs].filter((song) => song.artist === artistName)
  ), [songs, localSongs]);

  const searchSongs = useCallback((query) => {
    if (!query.trim()) {return [];}
    const normalizedQuery = query.toLocaleLowerCase('tr-TR');
    return [...songs, ...localSongs].filter((song) => (
      [song.title, song.artist, song.album, song.genre]
        .filter(Boolean)
        .some((value) => value.toLocaleLowerCase('tr-TR').includes(normalizedQuery))
    ));
  }, [songs, localSongs]);

  const formatTime = useCallback((seconds) => {
    const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const mins = Math.floor(safeSeconds / 60);
    const secs = Math.floor(safeSeconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const value = {
    songs,
    albums,
    playlists,
    currentSong,
    isPlaying,
    isBuffering,
    isHydrated,
    position,
    duration,
    likedSongs,
    shuffleMode,
    repeatMode,
    playbackRate,
    queue,
    queueIndex,
    recentSongs,
    localSongs,
    listeningStats,
    sleepTimerEnd,
    downloadProgress,
    playSong,
    togglePlay,
    playNext,
    playPrevious,
    replayCurrent,
    seekTo,
    toggleLike,
    isLiked,
    getLikedSongsList,
    toggleShuffle,
    toggleRepeat,
    changePlaybackRate,
    formatTime,
    getSongsByAlbum,
    getSongsByArtist,
    searchSongs,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist,
    playQueueIndex,
    addToQueue,
    playNextInQueue,
    clearUpcomingQueue,
    removeFromQueue,
    moveQueueItem,
    importLocalSongs,
    removeLocalSong,
    downloadSong,
    cancelDownload,
    clearDownloadedSongs,
    setSleepTimer,
    exportLibraryBackup,
    restoreLibraryBackup,
  };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
};

export const useMusic = () => useContext(MusicContext);
