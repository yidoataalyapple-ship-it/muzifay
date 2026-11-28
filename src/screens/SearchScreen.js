import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';
import SongListItem from '../components/SongListItem';
import OnlineSongItem from '../components/OnlineSongItem';
import GradientBackground from '../components/GradientBackground';
import { createDirectUrlSong, searchOnlineSongs } from '../services/onlineMusic';

const GENRES = [
  { name: 'Pop', color: ['#C2185B', '#F48FB1'] },
  { name: 'Rock', color: ['#C62828', '#EF9A9A'] },
  { name: 'Jazz', color: ['#D97706', '#FCD34D'] },
  { name: 'Electronic', color: ['#7B1FA2', '#CE93D8'] },
  { name: 'Classical', color: ['#3949AB', '#9FA8DA'] },
  { name: 'Hip Hop', color: ['#00838F', '#80DEEA'] },
  { name: 'R&B', color: ['#2E7D32', '#A5D6A7'] },
  { name: 'Indie', color: ['#D84315', '#FFAB91'] },
];

const QUICK_SEARCHES = ['Türkçe pop', 'Lo-fi', 'Rock', 'Jazz'];

const SearchScreen = () => {
  const { Colors, Gradients } = useTheme();
  const { searchSongs, songs, localSongs, downloadSong } = useMusic();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const [mode, setMode] = useState('online');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState(null);
  const [onlineResults, setOnlineResults] = useState([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [searchNonce, setSearchNonce] = useState(0);
  const [directUrl, setDirectUrl] = useState('');
  const [directTitle, setDirectTitle] = useState('');
  const [directLoading, setDirectLoading] = useState(false);

  const searchResults = searchSongs(searchQuery);
  const isSearching = searchQuery.trim().length > 0;
  const allSongs = [...songs, ...localSongs];
  const genreSongs = selectedGenre ? allSongs.filter((song) => song.genre === selectedGenre) : [];

  useEffect(() => {
    if (mode !== 'online' || searchQuery.trim().length < 2) {
      setOnlineLoading(false);
      setOnlineError('');
      setHasSearched(false);
      setOnlineResults([]);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setOnlineLoading(true);
      setOnlineError('');
      setHasSearched(true);
      try {
        const results = await searchOnlineSongs(searchQuery, controller.signal);
        setOnlineResults(results);
      } catch (error) {
        if (error.name !== 'AbortError') {
          setOnlineResults([]);
          setOnlineError(error.message || 'Çevrimiçi arama tamamlanamadı.');
        }
      } finally {
        if (!controller.signal.aborted) {setOnlineLoading(false);}
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mode, searchQuery, searchNonce]);

  const handleDirectDownload = async () => {
    setDirectLoading(true);
    try {
      const song = createDirectUrlSong(directUrl, directTitle);
      const downloaded = await downloadSong(song);
      setDirectUrl('');
      setDirectTitle('');
      Alert.alert('İndirme tamamlandı', `“${downloaded.title}” çevrimdışı kitaplığına eklendi.`);
    } catch (error) {
      Alert.alert('Bağlantı indirilemedi', error.message || 'Ses bağlantısını ve internet bağlantını kontrol et.');
    } finally {
      setDirectLoading(false);
    }
  };

  const renderLibrary = () => {
    if (isSearching) {
      return (
        <Animated.View entering={FadeIn} style={styles.resultsContainer}>
          {searchResults.length > 0 ? (
            <>
              <Text style={styles.resultsTitle}>{searchResults.length} sonuç bulundu</Text>
              {searchResults.map((song, index) => (
                <SongListItem key={song.id} song={song} index={index + 1} queue={searchResults} />
              ))}
            </>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="musical-note" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>Sonuç bulunamadı</Text>
              <Text style={styles.emptyText}>Başka bir şarkı, sanatçı veya albüm adı dene.</Text>
            </View>
          )}
        </Animated.View>
      );
    }

    if (selectedGenre) {
      return (
        <Animated.View entering={FadeIn}>
          <View style={styles.genreHeader}>
            <TouchableOpacity style={styles.backToGenres} onPress={() => setSelectedGenre(null)}>
              <Ionicons name="arrow-back" size={20} color={Colors.primary} />
              <Text style={styles.backToGenresText}>Türlere dön</Text>
            </TouchableOpacity>
            <Text style={styles.genreTitle}>{selectedGenre} şarkıları</Text>
          </View>
          {genreSongs.length ? genreSongs.map((song, index) => (
            <SongListItem key={song.id} song={song} index={index + 1} queue={genreSongs} />
          )) : (
            <View style={styles.emptyState}><Text style={styles.emptyText}>Bu türde parça bulunamadı.</Text></View>
          )}
        </Animated.View>
      );
    }

    return (
      <>
        <Text style={styles.sectionTitle}>Türlere göz at</Text>
        <View style={styles.genresGrid}>
          {GENRES.map((genre, index) => (
            <Animated.View key={genre.name} entering={FadeInUp.delay(index * 35)} style={styles.genreCardWrapper}>
              <TouchableOpacity
                style={[styles.genreCard, { backgroundColor: genre.color[0] }]}
                activeOpacity={0.8}
                onPress={() => setSelectedGenre(selectedGenre === genre.name ? null : genre.name)}
              >
                <Text style={styles.genreText}>{genre.name}</Text>
                <View style={[styles.genreAccent, { backgroundColor: genre.color[1] }]} />
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>
      </>
    );
  };

  const renderOnline = () => (
    <Animated.View entering={FadeIn.duration(180)}>
      {isSearching ? (
        <View style={styles.onlineResults}>
          <View style={styles.onlineHeadingRow}>
            <Text style={styles.sectionTitle}>İnternet sonuçları</Text>
            {onlineLoading && <ActivityIndicator size="small" color={Colors.primary} />}
          </View>
          <Text style={styles.sourceDescription}>iTunes üzerinden çalınabilir ve indirilebilir 30 saniyelik önizlemeler.</Text>
          {onlineError ? (
            <View style={styles.emptyState}>
              <Ionicons name="cloud-offline-outline" size={46} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>Arama tamamlanamadı</Text>
              <Text style={styles.emptyText}>{onlineError}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={() => setSearchNonce((value) => value + 1)}>
                <Ionicons name="refresh" size={18} color={Colors.primaryLight} />
                <Text style={styles.retryText}>Tekrar dene</Text>
              </TouchableOpacity>
            </View>
          ) : !onlineLoading && hasSearched && onlineResults.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={46} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>Önizleme bulunamadı</Text>
              <Text style={styles.emptyText}>Sanatçı adıyla birlikte daha kısa bir arama deneyebilirsin.</Text>
            </View>
          ) : (
            onlineResults.map((song) => <OnlineSongItem key={song.id} song={song} queue={onlineResults} />)
          )}
          {onlineLoading && onlineResults.length === 0 && (
            <View style={styles.loadingState}><ActivityIndicator size="large" color={Colors.primary} /><Text style={styles.emptyText}>Müzikler aranıyor…</Text></View>
          )}
        </View>
      ) : (
        <>
          <Text style={styles.sectionTitle}>Hızlı keşfet</Text>
          <View style={styles.quickSearches}>
            {QUICK_SEARCHES.map((query) => (
              <TouchableOpacity key={query} style={styles.quickChip} onPress={() => setSearchQuery(query)}>
                <Ionicons name="sparkles-outline" size={15} color={Colors.primaryLight} />
                <Text style={styles.quickChipText}>{query}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.discoveryNote}>
            <Ionicons name="globe-outline" size={25} color={Colors.primary} />
            <View style={styles.discoveryNoteText}>
              <Text style={styles.discoveryNoteTitle}>İnternetten ara, önizlemeyi çal</Text>
              <Text style={styles.discoveryNoteDescription}>En az iki harf yaz; sonuçlar otomatik gelsin. İndirilen önizlemeler çevrimdışı da çalınır.</Text>
            </View>
          </View>
        </>
      )}

      <View style={styles.directCard}>
        <View style={styles.directHeader}>
          <View style={styles.directIcon}><Ionicons name="link" size={21} color={Colors.primary} /></View>
          <View style={styles.directHeaderText}>
            <Text style={styles.directTitle}>Doğrudan ses bağlantısından indir</Text>
            <Text style={styles.directDescription}>İzinli MP3, M4A, AAC, WAV, OGG veya FLAC dosyaları</Text>
          </View>
        </View>
        <TextInput
          style={styles.directInput}
          value={directTitle}
          onChangeText={setDirectTitle}
          placeholder="Parça adı (isteğe bağlı)"
          placeholderTextColor={Colors.textMuted}
          maxLength={80}
        />
        <TextInput
          style={styles.directInput}
          value={directUrl}
          onChangeText={setDirectUrl}
          placeholder="https://ornek.com/izinli-sarki.mp3"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          multiline
        />
        <TouchableOpacity style={[styles.directButton, directLoading && styles.disabledButton]} onPress={handleDirectDownload} disabled={directLoading}>
          {directLoading ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="download-outline" size={20} color="#FFFFFF" />}
          <Text style={styles.directButtonText}>{directLoading ? 'İndiriliyor…' : 'Bağlantıyı indir'}</Text>
        </TouchableOpacity>
        <Text style={styles.copyrightText}>Yalnızca sahibi olduğun veya indirme izni verilen içerikleri kullan.</Text>
      </View>
    </Animated.View>
  );

  return (
    <GradientBackground colors={Gradients.dark}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Müziği keşfet</Text>
          <Text style={styles.subtitle}>Kitaplığında ara veya internetten yeni parçalar bul</Text>
        </View>

        <View style={styles.modeSwitch}>
          <TouchableOpacity style={[styles.modeButton, mode === 'online' && styles.modeButtonActive]} onPress={() => { setMode('online'); setSelectedGenre(null); }}>
            <Ionicons name="globe-outline" size={17} color={mode === 'online' ? '#FFFFFF' : Colors.textSecondary} />
            <Text style={[styles.modeText, mode === 'online' && styles.modeTextActive]}>İnternet</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modeButton, mode === 'library' && styles.modeButtonActive]} onPress={() => setMode('library')}>
            <Ionicons name="library-outline" size={17} color={mode === 'library' ? '#FFFFFF' : Colors.textSecondary} />
            <Text style={[styles.modeText, mode === 'library' && styles.modeTextActive]}>Kitaplığım</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={mode === 'online' ? 'İnternette şarkı veya sanatçı ara…' : 'Kitaplığında ara…'}
            placeholderTextColor={Colors.textMuted}
            value={searchQuery}
            onChangeText={(text) => { setSearchQuery(text); setSelectedGenre(null); }}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton} accessibilityLabel="Aramayı temizle">
              <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {mode === 'online' ? renderOnline() : renderLibrary()}
          <View style={styles.bottomPadding} />
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 },
  title: { color: Colors.textPrimary, fontSize: 28, fontWeight: 'bold' },
  subtitle: { color: Colors.textSecondary, fontSize: 13, marginTop: 4 },
  modeSwitch: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 12, marginHorizontal: 20, padding: 4, marginBottom: 12 },
  modeButton: { flex: 1, minHeight: 42, borderRadius: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  modeButtonActive: { backgroundColor: Colors.primaryDark },
  modeText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  modeTextActive: { color: '#FFFFFF' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 20, borderRadius: 10, paddingHorizontal: 12, marginBottom: 16, borderWidth: 1, borderColor: Colors.divider },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: 14, paddingVertical: 13 },
  clearButton: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingTop: 4 },
  sectionTitle: { color: Colors.textPrimary, fontSize: 19, fontWeight: 'bold', paddingHorizontal: 20, marginBottom: 12 },
  genresGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 12 },
  genreCardWrapper: { width: '47%' },
  genreCard: { height: 100, borderRadius: 10, padding: 16, overflow: 'hidden', position: 'relative' },
  genreText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  genreAccent: { position: 'absolute', bottom: -20, right: -20, width: 80, height: 80, borderRadius: 40, opacity: 0.55 },
  resultsContainer: { paddingTop: 4 },
  resultsTitle: { color: Colors.textSecondary, fontSize: 13, paddingHorizontal: 20, marginBottom: 10 },
  genreHeader: { paddingHorizontal: 20, marginBottom: 16 },
  backToGenres: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginBottom: 6 },
  backToGenresText: { color: Colors.primary, fontSize: 14, marginLeft: 5, fontWeight: '600' },
  genreTitle: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold' },
  onlineResults: { minHeight: 180 },
  onlineHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 20 },
  sourceDescription: { color: Colors.textMuted, fontSize: 11, lineHeight: 16, paddingHorizontal: 20, marginTop: -5, marginBottom: 10 },
  quickSearches: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, paddingHorizontal: 20 },
  quickChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.surface, borderColor: Colors.divider, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, minHeight: 40 },
  quickChipText: { color: Colors.textPrimary, fontSize: 13, fontWeight: '500' },
  discoveryNote: { flexDirection: 'row', marginHorizontal: 20, marginTop: 18, padding: 16, backgroundColor: Colors.surface, borderRadius: 12, gap: 12 },
  discoveryNoteText: { flex: 1 },
  discoveryNoteTitle: { color: Colors.textPrimary, fontSize: 14, fontWeight: '700' },
  discoveryNoteDescription: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 4 },
  directCard: { marginHorizontal: 20, marginTop: 24, padding: 16, borderRadius: 14, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.divider },
  directHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  directIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.surfaceHighlight, alignItems: 'center', justifyContent: 'center' },
  directHeaderText: { flex: 1, marginLeft: 11 },
  directTitle: { color: Colors.textPrimary, fontSize: 14, fontWeight: '700' },
  directDescription: { color: Colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  directInput: { color: Colors.textPrimary, backgroundColor: Colors.background, borderRadius: 9, borderWidth: 1, borderColor: Colors.divider, paddingHorizontal: 12, paddingVertical: 11, fontSize: 13, marginBottom: 10, minHeight: 46 },
  directButton: { minHeight: 46, borderRadius: 9, backgroundColor: Colors.primaryDark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  disabledButton: { opacity: 0.65 },
  directButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  copyrightText: { color: Colors.textMuted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 10 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 46, paddingBottom: 30, paddingHorizontal: 36 },
  emptyTitle: { color: Colors.textPrimary, fontSize: 17, fontWeight: '600', marginTop: 14 },
  emptyText: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 8, textAlign: 'center' },
  retryButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, marginTop: 12, paddingHorizontal: 14 },
  retryText: { color: Colors.primaryLight, fontSize: 13, fontWeight: '600' },
  loadingState: { alignItems: 'center', paddingTop: 42, gap: 12 },
  bottomPadding: { height: 100 },
});

export default SearchScreen;
