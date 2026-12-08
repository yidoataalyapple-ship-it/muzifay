import React, { useState } from 'react';
import {
  Alert,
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
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { useMusic } from '../context/MusicContext';
import { useAds } from '../context/AdsContext';
import { formatListeningTime, getTopArtists, getTopGenres, getTopSongs } from '../utils/listeningStats';
import { version as appVersion } from '../../package.json';
import GradientBackground from '../components/GradientBackground';

const ProfileScreen = ({ navigation }) => {
  const { Colors, Gradients, theme } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const { user, logout, updateDisplayName, displayName } = useAuth();
  const { songs, localSongs, likedSongs, playlists, recentSongs, listeningStats } = useMusic();
  const { rewardedLoaded, showRewarded, isAdFree, adFreeMinutes } = useAds();
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [saving, setSaving] = useState(false);

  const localBytes = localSongs.reduce((total, song) => total + (song.size || 0), 0);
  const localSize = localBytes >= 1024 * 1024
    ? `${(localBytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(0, Math.round(localBytes / 1024))} KB`;

  const openProfileEditor = () => {
    setDraftName(displayName === 'Misafir Kullanıcı' ? '' : displayName);
    setEditModalVisible(true);
  };

  const menuItems = [
    {
      id: 'account',
      title: 'Hesap ve görünür ad',
      description: user?.email || 'Misafir adı bu cihazda saklanır',
      icon: 'person-outline',
      onPress: openProfileEditor,
    },
    {
      id: 'settings',
      title: 'Ayarlar ve temalar',
      description: `${theme.name} · Oynatma, veri ve indirme tercihleri`,
      icon: 'settings-outline',
      onPress: () => navigation.navigate('Settings'),
    },
    {
      id: 'liked',
      title: 'Beğenilen Şarkılar',
      description: `${likedSongs.length} beğenilen parçayı aç`,
      icon: 'heart-outline',
      onPress: () => navigation.navigate('LikedSongs'),
    },
    {
      id: 'storage',
      title: 'Depolama',
      description: `${localSongs.length} yerel parça · ${localSize}`,
      icon: 'save-outline',
      onPress: () => Alert.alert(
        'Depolama Bilgisi',
        `Katalog parçaları: ${songs.length}\nYerel parçalar: ${localSongs.length} (${localSize})\nSon çalınanlar: ${recentSongs.length}\nBeğenilenler: ${likedSongs.length}\nÇalma listeleri: ${playlists.length}`,
        [{ text: 'Tamam' }],
      ),
    },
    {
      id: 'about',
      title: 'Hakkında',
      description: `Müzifay v${appVersion} · React Native + Expo`,
      icon: 'information-circle-outline',
      onPress: () => Alert.alert(
        'Müzifay',
        `Müzik kataloğunu ve cihazındaki ses dosyalarını çal; beğeniler, geçmiş ve çalma listeleri cihazında saklanır.\n\nSürüm: ${appVersion}`,
        [{ text: 'Tamam' }],
      ),
    },
  ];

  const handleSaveProfile = async () => {
    if (!draftName.trim()) {
      Alert.alert('Ad gerekli', 'Lütfen görünür bir ad girin.');
      return;
    }
    setSaving(true);
    try {
      await updateDisplayName(draftName);
      setEditModalVisible(false);
      Alert.alert('Kaydedildi', user ? 'Hesap adınız güncellendi.' : 'Misafir adınız bu cihazda saklandı.');
    } catch (error) {
      Alert.alert('Güncellenemedi', error.message || 'Profil adı kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Çıkış Yap', 'Hesabınızdan çıkış yapmak istediğinize emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      { text: 'Çıkış Yap', style: 'destructive', onPress: () => logout().catch((error) => Alert.alert('Hata', error.message)) },
    ]);
  };

  const handleShowRewardedAd = () => {
    if (!showRewarded()) {
      Alert.alert('Reklam hazır değil', 'Reklam yükleniyor veya şu anda kullanılamıyor. Biraz sonra tekrar deneyin.');
    }
  };

  return (
    <GradientBackground colors={Gradients.dark}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Animated.View entering={FadeIn.duration(220)} style={styles.profileHeader}>
            <LinearGradient colors={Gradients.main} style={styles.avatarContainer}>
              <Text style={styles.avatarText}>{displayName.charAt(0).toLocaleUpperCase('tr-TR')}</Text>
            </LinearGradient>
            <Text style={styles.displayName}>{displayName}</Text>
            <Text style={styles.email}>{user?.email || 'Misafir · Veriler bu cihazda saklanır'}</Text>
            <TouchableOpacity style={styles.editButton} onPress={openProfileEditor}>
              <Ionicons name="pencil-outline" size={16} color={Colors.primaryLight} />
              <Text style={styles.editButtonText}>Adı düzenle</Text>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(80)} style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{songs.length + localSongs.length}</Text>
              <Text style={styles.statLabel}>Parça</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{likedSongs.length}</Text>
              <Text style={styles.statLabel}>Beğenilen</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{playlists.length}</Text>
              <Text style={styles.statLabel}>Liste</Text>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(100)} style={styles.listeningCard}>
            <View style={styles.listeningHeader}>
              <Ionicons name="bar-chart-outline" size={20} color={Colors.primaryLight} />
              <Text style={styles.listeningTitle}>Dinleme İstatistikleri</Text>
              <TouchableOpacity style={styles.listeningDetailsButton} onPress={() => navigation.navigate('ListeningInsights')}>
                <Text style={styles.listeningDetailsText}>DNA’nı keşfet</Text>
                <Ionicons name="chevron-forward" size={15} color={Colors.primaryLight} />
              </TouchableOpacity>
            </View>
            <View style={styles.listeningSummary}>
              <View style={styles.listeningSummaryItem}>
                <Text style={styles.listeningSummaryValue}>{formatListeningTime(listeningStats.totalSeconds)}</Text>
                <Text style={styles.listeningSummaryLabel}>Toplam dinleme</Text>
              </View>
              <View style={styles.listeningSummaryItem}>
                <Text style={styles.listeningSummaryValue}>{listeningStats.totalPlays}</Text>
                <Text style={styles.listeningSummaryLabel}>Parça çalınma</Text>
              </View>
            </View>
            {getTopArtists(listeningStats, 3).length > 0 && (
              <View style={styles.listeningSection}>
                <Text style={styles.listeningSectionTitle}>En çok dinlenen sanatçılar</Text>
                {getTopArtists(listeningStats, 3).map((artist, index) => (
                  <View key={artist.name} style={styles.listeningRow}>
                    <Text style={styles.listeningRank}>{index + 1}</Text>
                    <Text style={styles.listeningName} numberOfLines={1}>{artist.name}</Text>
                    <Text style={styles.listeningValue}>{formatListeningTime(artist.seconds)}</Text>
                  </View>
                ))}
              </View>
            )}
            {getTopGenres(listeningStats, 3).length > 0 && (
              <View style={styles.listeningSection}>
                <Text style={styles.listeningSectionTitle}>En çok dinlenen türler</Text>
                {getTopGenres(listeningStats, 3).map((genre, index) => (
                  <View key={genre.name} style={styles.listeningRow}>
                    <Text style={styles.listeningRank}>{index + 1}</Text>
                    <Text style={styles.listeningName} numberOfLines={1}>{genre.name}</Text>
                    <Text style={styles.listeningValue}>{formatListeningTime(genre.seconds)}</Text>
                  </View>
                ))}
              </View>
            )}
            {getTopSongs(listeningStats, 3).length > 0 && (
              <View style={styles.listeningSection}>
                <Text style={styles.listeningSectionTitle}>En çok dinlenen parçalar</Text>
                {getTopSongs(listeningStats, 3).map((song, index) => (
                  <View key={song.id} style={styles.listeningRow}>
                    <Text style={styles.listeningRank}>{index + 1}</Text>
                    <View style={styles.listeningSongInfo}>
                      <Text style={styles.listeningName} numberOfLines={1}>{song.title}</Text>
                      <Text style={styles.listeningArtist} numberOfLines={1}>{song.artist}</Text>
                    </View>
                    <Text style={styles.listeningValue}>{formatListeningTime(song.seconds)}</Text>
                  </View>
                ))}
              </View>
            )}
            {listeningStats.totalPlays === 0 && (
              <Text style={styles.listeningEmpty}>Henüz istatistik yok. Bir parça çaldıkça burada görünür.</Text>
            )}
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(120)} style={styles.rewardedContainer}>
            <TouchableOpacity style={styles.rewardedButton} onPress={handleShowRewardedAd} activeOpacity={0.8}>
              <LinearGradient colors={isAdFree ? ['#059669', '#10B981'] : ['#D97706', '#F59E0B']} style={styles.rewardedGradient}>
                <Ionicons name={isAdFree ? 'checkmark-circle-outline' : 'gift-outline'} size={26} color="#FFFFFF" />
                <View style={styles.rewardedTextContainer}>
                  <Text style={styles.rewardedTitle}>{isAdFree ? 'Reklamsız süre aktif' : '30 dakika reklamsız kullan'}</Text>
                  <Text style={styles.rewardedSubtitle}>
                    {isAdFree
                      ? `${adFreeMinutes} dk kaldı · Yeni ödül süreyi uzatır`
                      : rewardedLoaded ? 'Ödüllü reklamı tamamla, banner’ları kapat' : 'Reklam yükleniyor…'}
                  </Text>
                </View>
                <Ionicons name={rewardedLoaded ? 'play-circle' : 'time-outline'} size={28} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(160)} style={styles.menuContainer}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.menuItem, index === menuItems.length - 1 && styles.menuItemLast]}
                activeOpacity={0.7}
                onPress={item.onPress}
              >
                <View style={styles.menuIconContainer}>
                  <Ionicons name={item.icon} size={22} color={Colors.primaryLight} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>{item.title}</Text>
                  <Text style={styles.menuDescription} numberOfLines={2}>{item.description}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(200)}>
            <TouchableOpacity style={styles.themeContainer} onPress={() => navigation.navigate('Settings')}>
              <View style={styles.themeInfo}>
                <Ionicons name="color-palette" size={20} color={Colors.primary} />
                <View style={styles.themeTextContainer}>
                  <Text style={styles.themeTitle}>{theme.name}</Text>
                  <Text style={styles.themeDescription}>Temayı ve uygulama ayarlarını değiştir</Text>
                </View>
              </View>
              <View style={styles.themeBadge}>
                <Text style={styles.themeBadgeText}>Değiştir</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>

          {user && (
            <Animated.View entering={FadeInUp.delay(240)}>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
                <Ionicons name="log-out-outline" size={20} color={Colors.error} />
                <Text style={styles.logoutText}>Çıkış Yap</Text>
              </TouchableOpacity>
            </Animated.View>
          )}
          <View style={styles.bottomPadding} />
        </ScrollView>

        <Modal animationType="slide" transparent visible={editModalVisible} onRequestClose={() => setEditModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableOpacity style={styles.modalDismiss} activeOpacity={1} onPress={() => setEditModalVisible(false)} />
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Görünür adı düzenle</Text>
              <Text style={styles.modalDescription}>{user ? 'Firebase hesabınızda güncellenir.' : 'Yalnızca bu cihazda saklanır.'}</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Görünür adınız"
                placeholderTextColor={Colors.textMuted}
                value={draftName}
                onChangeText={setDraftName}
                autoFocus
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={handleSaveProfile}
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.modalCancelButton} onPress={() => setEditModalVisible(false)}>
                  <Text style={styles.modalCancelText}>İptal</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalCreateButton} onPress={handleSaveProfile} disabled={saving}>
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
  scrollContent: { paddingTop: 20 },
  profileHeader: { alignItems: 'center', paddingVertical: 18, paddingHorizontal: 24 },
  avatarContainer: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  avatarText: { color: '#FFFFFF', fontSize: 35, fontWeight: 'bold' },
  displayName: { color: Colors.textPrimary, fontSize: 23, fontWeight: 'bold', textAlign: 'center' },
  email: { color: Colors.textSecondary, fontSize: 13, marginTop: 5, textAlign: 'center' },
  editButton: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, marginTop: 6, paddingHorizontal: 12 },
  editButtonText: { color: Colors.primaryLight, fontSize: 13, fontWeight: '600' },
  statsContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 20, borderRadius: 14, paddingVertical: 16, marginTop: 8 },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 30, backgroundColor: Colors.divider },
  statNumber: { color: Colors.primary, fontSize: 20, fontWeight: 'bold' },
  statLabel: { color: Colors.textSecondary, fontSize: 12, marginTop: 4 },
  listeningCard: { backgroundColor: Colors.surface, marginHorizontal: 20, borderRadius: 14, marginTop: 20, padding: 16 },
  listeningHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  listeningTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '600', flex: 1 },
  listeningDetailsButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', paddingLeft: 8 },
  listeningDetailsText: { color: Colors.primaryLight, fontSize: 11, fontWeight: '700' },
  listeningSummary: { flexDirection: 'row', gap: 12, marginBottom: 4 },
  listeningSummaryItem: { flex: 1, backgroundColor: Colors.surfaceHighlight, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 14 },
  listeningSummaryValue: { color: Colors.primary, fontSize: 17, fontWeight: 'bold' },
  listeningSummaryLabel: { color: Colors.textSecondary, fontSize: 11, marginTop: 3 },
  listeningSection: { marginTop: 14 },
  listeningSectionTitle: { color: Colors.textMuted, fontSize: 12, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  listeningRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, gap: 10 },
  listeningRank: { color: Colors.primaryLight, fontSize: 13, fontWeight: 'bold', width: 18 },
  listeningSongInfo: { flex: 1 },
  listeningName: { color: Colors.textPrimary, fontSize: 14, fontWeight: '500' },
  listeningArtist: { color: Colors.textMuted, fontSize: 11, marginTop: 1 },
  listeningValue: { color: Colors.textSecondary, fontSize: 12 },
  listeningEmpty: { color: Colors.textMuted, fontSize: 12, lineHeight: 17, marginTop: 6 },
  rewardedContainer: { marginHorizontal: 20, marginTop: 20 },
  rewardedButton: { borderRadius: 14, overflow: 'hidden' },
  rewardedGradient: { flexDirection: 'row', alignItems: 'center', minHeight: 80, paddingVertical: 14, paddingHorizontal: 18, gap: 12 },
  rewardedTextContainer: { flex: 1 },
  rewardedTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  rewardedSubtitle: { color: '#FFFFFF', opacity: 0.88, fontSize: 12, lineHeight: 17, marginTop: 3 },
  menuContainer: { backgroundColor: Colors.surface, marginHorizontal: 20, borderRadius: 14, marginTop: 24, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', minHeight: 72, paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  menuItemLast: { borderBottomWidth: 0 },
  menuIconContainer: { width: 36, alignItems: 'center' },
  menuInfo: { flex: 1, marginLeft: 12, marginRight: 8 },
  menuTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '500' },
  menuDescription: { color: Colors.textMuted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  themeContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.surface, marginHorizontal: 20, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16, marginTop: 20 },
  themeInfo: { flexDirection: 'row', alignItems: 'center' },
  themeTextContainer: { marginLeft: 12 },
  themeTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '500' },
  themeDescription: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  themeBadge: { borderRadius: 12, backgroundColor: Colors.surfaceHighlight, paddingHorizontal: 12, paddingVertical: 6 },
  themeBadgeText: { color: Colors.primaryLight, fontSize: 11, fontWeight: '600' },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, marginHorizontal: 20, borderRadius: 14, minHeight: 50, marginTop: 20, gap: 8 },
  logoutText: { color: Colors.error, fontSize: 15, fontWeight: '600' },
  bottomPadding: { height: 100 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  modalDismiss: { flex: 1 },
  modalContent: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { color: Colors.textPrimary, fontSize: 20, fontWeight: 'bold' },
  modalDescription: { color: Colors.textSecondary, fontSize: 13, marginTop: 6, marginBottom: 16 },
  modalInput: { backgroundColor: Colors.background, borderRadius: 12, paddingHorizontal: 16, minHeight: 52, color: Colors.textPrimary, fontSize: 16, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalCancelButton: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: Colors.divider, alignItems: 'center', justifyContent: 'center' },
  modalCancelText: { color: Colors.textSecondary, fontSize: 16, fontWeight: '600' },
  modalCreateButton: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  modalCreateGradient: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  modalCreateText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

export default ProfileScreen;
