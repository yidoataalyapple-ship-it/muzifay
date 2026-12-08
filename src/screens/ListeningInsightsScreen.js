import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';
import {
  buildListeningShareText,
  formatListeningTime,
  getListeningInsights,
} from '../utils/listeningStats';

const DAY_LABELS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const GENRE_COLORS = ['#A78BFA', '#22D3EE', '#FB7185', '#34D399', '#FACC15'];

const ListeningInsightsScreen = ({ navigation }) => {
  const { Colors, Gradients } = useTheme();
  const { listeningStats } = useMusic();
  const [sharing, setSharing] = useState(false);
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const insights = useMemo(() => getListeningInsights(listeningStats), [listeningStats]);
  const maxWeekSeconds = Math.max(1, ...insights.week.map((day) => day.seconds));
  const todayKey = insights.week[insights.week.length - 1]?.key;

  const handleShare = async () => {
    setSharing(true);
    try {
      await Share.share({ message: buildListeningShareText(listeningStats) });
    } catch {
      Alert.alert('Paylaşılamadı', 'Dinleme özeti şu anda paylaşılamıyor. Tekrar deneyin.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()} accessibilityLabel="Geri dön">
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Dinleme DNA’sı</Text>
          <Text style={styles.headerSubtitle}>Alışkanlıkların, ritmin ve müzik kimliğin</Text>
        </View>
        <TouchableOpacity style={styles.headerButton} onPress={handleShare} disabled={sharing} accessibilityLabel="Dinleme özetini paylaş">
          <Ionicons name="share-social-outline" size={23} color={Colors.primaryLight} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <LinearGradient colors={Gradients.main} style={styles.hero}>
          <View style={styles.heroOrbit} />
          <View style={styles.personalityIcon}>
            <Ionicons name={insights.personality.icon} size={30} color="#FFFFFF" />
          </View>
          <Text style={styles.heroEyebrow}>SENİN DİNLEYİCİ KİMLİĞİN</Text>
          <Text style={styles.personalityTitle}>{insights.personality.title}</Text>
          <Text style={styles.personalityDescription}>{insights.personality.description}</Text>
          <View style={styles.heroDivider} />
          <View style={styles.heroTotals}>
            <View style={styles.heroTotalItem}>
              <Text style={styles.heroTotalValue}>{formatListeningTime(listeningStats.totalSeconds)}</Text>
              <Text style={styles.heroTotalLabel}>Toplam dinleme</Text>
            </View>
            <View style={styles.heroTotalItem}>
              <Text style={styles.heroTotalValue}>{listeningStats.totalPlays}</Text>
              <Text style={styles.heroTotalLabel}>Çalınan parça</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.weekCard}>
          <View style={styles.sectionHeadingRow}>
            <View>
              <Text style={styles.sectionTitle}>Haftanın ritmi</Text>
              <Text style={styles.sectionSubtitle}>{formatListeningTime(insights.weekSeconds)} · {insights.weekPlays} çalma</Text>
            </View>
            {insights.previousWeekSeconds > 0 && (
              <View style={[styles.changeBadge, insights.weekChangePercent < 0 && styles.changeBadgeNegative]}>
                <Ionicons name={insights.weekChangePercent >= 0 ? 'trending-up' : 'trending-down'} size={15} color={insights.weekChangePercent >= 0 ? Colors.success : Colors.error} />
                <Text style={[styles.changeText, insights.weekChangePercent < 0 && { color: Colors.error }]}>
                  %{Math.abs(insights.weekChangePercent)}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.chart}>
            {insights.week.map((day) => {
              const height = day.seconds > 0 ? Math.max(8, Math.round((day.seconds / maxWeekSeconds) * 100)) : 3;
              const isToday = day.key === todayKey;
              return (
                <View key={day.key} style={styles.chartColumn} accessibilityLabel={`${DAY_LABELS[day.date.getDay()]}: ${formatListeningTime(day.seconds)}`}>
                  <Text style={styles.chartValue} numberOfLines={1}>{day.seconds >= 3600 ? `${Math.floor(day.seconds / 3600)}s` : day.seconds >= 60 ? `${Math.round(day.seconds / 60)}d` : ''}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, { height }, !day.seconds && styles.emptyBar, isToday && styles.todayBar]} />
                  </View>
                  <Text style={[styles.dayLabel, isToday && styles.todayLabel]}>{DAY_LABELS[day.date.getDay()]}</Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.comparisonText}>
            {insights.previousWeekSeconds > 0
              ? `Önceki yedi güne göre ${insights.weekChangePercent >= 0 ? 'artış' : 'azalış'} var.`
              : 'Bu grafik, son yedi gündeki gerçek dinleme süreni gösterir.'}
          </Text>
        </View>

        <View style={styles.metricGrid}>
          <View style={styles.metricCard}>
            <Ionicons name="flame-outline" size={24} color={Colors.warning} />
            <Text style={styles.metricValue}>{insights.currentStreak} gün</Text>
            <Text style={styles.metricLabel}>Aktif dinleme serisi</Text>
            <Text style={styles.metricFootnote}>Rekorun: {insights.bestStreak} gün</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="time-outline" size={24} color={Colors.primaryLight} />
            <Text style={styles.metricValueSmall}>{insights.peakHourLabel}</Text>
            <Text style={styles.metricLabel}>En aktif saat</Text>
            <Text style={styles.metricFootnote}>Tüm dinleme geçmişin</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="calendar-outline" size={24} color={Colors.success} />
            <Text style={styles.metricValue}>{insights.activeDays}</Text>
            <Text style={styles.metricLabel}>Aktif gün</Text>
            <Text style={styles.metricFootnote}>En az bir parça çalınan</Text>
          </View>
        </View>

        {insights.genreDistribution.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Tür pusulan</Text>
            <Text style={styles.sectionSubtitle}>Dinleme sürene göre dağılım</Text>
            <View style={styles.genreList}>
              {insights.genreDistribution.map((genre, index) => (
                <View key={genre.name} style={styles.genreRow}>
                  <View style={styles.genreLabelRow}>
                    <Text style={styles.genreName}>{genre.name}</Text>
                    <Text style={styles.genrePercentage}>%{genre.percentage}</Text>
                  </View>
                  <View style={styles.genreTrack}>
                    <View style={[styles.genreFill, { width: `${Math.max(2, genre.percentage)}%`, backgroundColor: GENRE_COLORS[index % GENRE_COLORS.length] }]} />
                  </View>
                  <Text style={styles.genreMeta}>{formatListeningTime(genre.seconds)} · {genre.plays} çalma</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {insights.topArtists.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Sanatçı zirven</Text>
            <Text style={styles.sectionSubtitle}>En çok zaman ayırdıkların</Text>
            {insights.topArtists.map((artist, index) => (
              <View key={artist.name} style={styles.rankRow}>
                <View style={styles.rankBadge}><Text style={styles.rankText}>{index + 1}</Text></View>
                <View style={styles.rankCopy}>
                  <Text style={styles.rankTitle} numberOfLines={1}>{artist.name}</Text>
                  <Text style={styles.rankSubtitle}>{artist.plays} çalma</Text>
                </View>
                <Text style={styles.rankValue}>{formatListeningTime(artist.seconds)}</Text>
              </View>
            ))}
          </View>
        )}

        {insights.topSongs.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Tekrarlananlar</Text>
            <Text style={styles.sectionSubtitle}>Dönmekten vazgeçemediğin parçalar</Text>
            {insights.topSongs.map((song, index) => (
              <View key={song.id} style={styles.rankRow}>
                <View style={styles.rankBadge}><Text style={styles.rankText}>{index + 1}</Text></View>
                <View style={styles.rankCopy}>
                  <Text style={styles.rankTitle} numberOfLines={1}>{song.title}</Text>
                  <Text style={styles.rankSubtitle} numberOfLines={1}>{song.artist} · {song.plays} çalma</Text>
                </View>
                <Text style={styles.rankValue}>{formatListeningTime(song.seconds)}</Text>
              </View>
            ))}
          </View>
        )}

        {!listeningStats.totalPlays && (
          <View style={styles.emptyCard}>
            <Ionicons name="headset-outline" size={32} color={Colors.primaryLight} />
            <Text style={styles.emptyTitle}>İlk notanı bekliyoruz</Text>
            <Text style={styles.emptyText}>Parça çalmaya başladığında haftalık grafiğin, serin ve kişisel dinleyici kimliğin burada oluşacak.</Text>
          </View>
        )}

        <View style={styles.privacyNote}>
          <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} />
          <Text style={styles.privacyText}>Dinleme DNA’n yalnızca bu cihazda saklanır. Paylaşım yalnızca sen izin verdiğinde yapılır.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.divider },
  headerButton: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1 },
  headerTitle: { color: Colors.textPrimary, fontSize: 21, fontWeight: '800' },
  headerSubtitle: { color: Colors.textSecondary, fontSize: 11, marginTop: 2 },
  content: { padding: 18, paddingBottom: 44 },
  hero: { borderRadius: 24, padding: 22, overflow: 'hidden', marginBottom: 18 },
  heroOrbit: { position: 'absolute', width: 210, height: 210, borderRadius: 105, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', right: -70, top: -90 },
  personalityIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.17)', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  heroEyebrow: { color: '#FFFFFF', opacity: 0.8, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  personalityTitle: { color: '#FFFFFF', fontSize: 32, fontWeight: '900', letterSpacing: -0.8, marginTop: 5 },
  personalityDescription: { color: '#FFFFFF', opacity: 0.9, fontSize: 13, lineHeight: 20, marginTop: 7, maxWidth: '90%' },
  heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 18 },
  heroTotals: { flexDirection: 'row' },
  heroTotalItem: { flex: 1 },
  heroTotalValue: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  heroTotalLabel: { color: '#FFFFFF', opacity: 0.76, fontSize: 11, marginTop: 4 },
  weekCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 18, marginBottom: 16 },
  sectionHeadingRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  sectionTitle: { color: Colors.textPrimary, fontSize: 18, fontWeight: '800' },
  sectionSubtitle: { color: Colors.textSecondary, fontSize: 12, marginTop: 4 },
  changeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.surfaceHighlight, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6 },
  changeBadgeNegative: { backgroundColor: Colors.surfaceHighlight },
  changeText: { color: Colors.success, fontSize: 11, fontWeight: '700' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 156, marginTop: 18, gap: 7 },
  chartColumn: { flex: 1, alignItems: 'center', height: '100%' },
  chartValue: { color: Colors.textMuted, fontSize: 9, height: 16 },
  barTrack: { flex: 1, width: '70%', justifyContent: 'flex-end', borderRadius: 8, overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: Colors.primary, borderRadius: 8 },
  emptyBar: { opacity: 0.35 },
  todayBar: { backgroundColor: Colors.primaryLight },
  dayLabel: { color: Colors.textMuted, fontSize: 10, marginTop: 8 },
  todayLabel: { color: Colors.primaryLight, fontWeight: '800' },
  comparisonText: { color: Colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 14 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  metricCard: { flex: 1, minWidth: '30%', backgroundColor: Colors.surface, borderRadius: 17, padding: 14, minHeight: 142 },
  metricValue: { color: Colors.textPrimary, fontSize: 23, fontWeight: '800', marginTop: 13 },
  metricValueSmall: { color: Colors.textPrimary, fontSize: 15, fontWeight: '800', marginTop: 18 },
  metricLabel: { color: Colors.textSecondary, fontSize: 11, lineHeight: 15, marginTop: 4 },
  metricFootnote: { color: Colors.textMuted, fontSize: 9, lineHeight: 13, marginTop: 7 },
  sectionCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 18, marginBottom: 16 },
  genreList: { marginTop: 18, gap: 17 },
  genreLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  genreName: { color: Colors.textPrimary, fontSize: 13, fontWeight: '700' },
  genrePercentage: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700' },
  genreTrack: { height: 7, borderRadius: 4, backgroundColor: Colors.progressBarBackground, marginTop: 8, overflow: 'hidden' },
  genreFill: { height: '100%', borderRadius: 4 },
  genreMeta: { color: Colors.textMuted, fontSize: 10, marginTop: 5 },
  rankRow: { flexDirection: 'row', alignItems: 'center', minHeight: 62, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.divider, gap: 11 },
  rankBadge: { width: 29, height: 29, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceHighlight },
  rankText: { color: Colors.primaryLight, fontSize: 12, fontWeight: '800' },
  rankCopy: { flex: 1 },
  rankTitle: { color: Colors.textPrimary, fontSize: 13, fontWeight: '700' },
  rankSubtitle: { color: Colors.textMuted, fontSize: 10, marginTop: 3 },
  rankValue: { color: Colors.textSecondary, fontSize: 11, marginLeft: 5 },
  emptyCard: { alignItems: 'center', backgroundColor: Colors.surface, borderRadius: 20, padding: 24, marginBottom: 16 },
  emptyTitle: { color: Colors.textPrimary, fontSize: 17, fontWeight: '800', marginTop: 12 },
  emptyText: { color: Colors.textSecondary, fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 7 },
  privacyNote: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 7, paddingHorizontal: 14 },
  privacyText: { color: Colors.textMuted, fontSize: 10, lineHeight: 16, flex: 1 },
});

export default ListeningInsightsScreen;
