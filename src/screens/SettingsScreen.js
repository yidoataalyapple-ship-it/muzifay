import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { parseLibraryBackup } from '../utils/libraryBackup';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';
import { useAds } from '../context/AdsContext';
import { version as appVersion } from '../../package.json';

const formatBytes = (bytes) => {
  if (bytes >= 1024 * 1024 * 1024) {return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;}
  if (bytes >= 1024 * 1024) {return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;}
  return `${Math.max(0, Math.round(bytes / 1024))} KB`;
};

const SettingsScreen = ({ navigation }) => {
  const { Colors, theme, themes, settings, updateSetting, resetSettings } = useTheme();
  const { localSongs, clearDownloadedSongs, exportLibraryBackup, restoreLibraryBackup } = useMusic();
  const { managePrivacy, privacyOptionsRequired } = useAds();
  const [clearing, setClearing] = useState(false);
  const [backupBusy, setBackupBusy] = useState(null);
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const downloadedSongs = localSongs.filter((song) => song.isDownload);
  const downloadedBytes = downloadedSongs.reduce((total, song) => total + (song.size || 0), 0);

  const handleSetting = async (key, value) => {
    try {
      await updateSetting(key, value);
    } catch (error) {
      Alert.alert('Ayar kaydedilemedi', error.message);
    }
  };

  const handleClearDownloads = () => {
    if (!downloadedSongs.length) {
      Alert.alert('İndirilen parça yok', 'Önce Keşfet ekranından izinli bir ses içeriği indirebilirsin.');
      return;
    }
    Alert.alert(
      'İndirilenler temizlensin mi?',
      `${downloadedSongs.length} indirilen parça ve ${formatBytes(downloadedBytes)} dosya cihazdan silinecek. Cihazdan içe aktardığın parçalar etkilenmez.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Temizle',
          style: 'destructive',
          onPress: async () => {
            setClearing(true);
            try {
              await clearDownloadedSongs();
              Alert.alert('Temizlendi', 'İndirilen parçalar cihazdan kaldırıldı.');
            } catch (error) {
              Alert.alert('Temizlenemedi', error.message || 'Bazı dosyalar silinemedi. Tekrar deneyin.');
            } finally {
              setClearing(false);
            }
          },
        },
      ],
    );
  };

  const handleExportBackup = async () => {
    setBackupBusy('export');
    try {
      const backup = exportLibraryBackup();
      const date = new Date().toISOString().slice(0, 10);
      const uri = `${FileSystem.cacheDirectory}muzifay-yedek-${date}.json`;
      await FileSystem.writeAsStringAsync(uri, backup);
      if (!await Sharing.isAvailableAsync()) {throw new Error('Bu cihazda sistem paylaşımı kullanılamıyor.');}
      await Sharing.shareAsync(uri, {
        mimeType: 'application/json',
        dialogTitle: 'Müzifay kitaplık yedeğini kaydet veya paylaş',
        UTI: 'public.json',
      });
    } catch (error) {
      Alert.alert('Yedek oluşturulamadı', error.message || 'Dosya hazırlanırken bir sorun oluştu.');
    } finally {
      setBackupBusy(null);
    }
  };

  const handleImportBackup = async () => {
    setBackupBusy('import');
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (result.canceled || result.type === 'cancel') {return;}
      const asset = result.assets?.[0] || result;
      if (!asset.uri) {throw new Error('Seçilen dosyaya erişilemedi.');}
      const info = await FileSystem.getInfoAsync(asset.uri);
      if (info.size && info.size > 5 * 1024 * 1024) {throw new Error('Yedek dosyası 5 MB sınırını aşıyor.');}
      const text = await FileSystem.readAsStringAsync(asset.uri);
      const parsed = parseLibraryBackup(text);
      Alert.alert(
        'Yedek içe aktarılsın mı?',
        `${parsed.playlists.length} çalma listesi, ${parsed.recentSongs.length} geçmiş parçası ve ${parsed.likedSongs.length} beğeni bulundu. Mevcut içeriklerin silinmez; eşleşen parçalar birleştirilir.`,
        [
          { text: 'Vazgeç', style: 'cancel' },
          {
            text: 'Birleştir',
            onPress: async () => {
              setBackupBusy('import');
              try {
                const summary = await restoreLibraryBackup(text);
                Alert.alert('Kitaplığın güncellendi', `${summary.playlistsAdded} yeni liste ve ${summary.songsAdded} yeni liste parçası eklendi. Dinleme DNA’n ve oynatma tercihlerin geri yüklendi.`);
              } catch (error) {
                Alert.alert('İçe aktarılamadı', error.message || 'Yedek geri yüklenirken bir sorun oluştu.');
              } finally {
                setBackupBusy(null);
              }
            },
          },
        ],
      );
    } catch (error) {
      Alert.alert('Yedek okunamadı', error.message || 'Geçerli bir Müzifay yedeği seçin.');
    } finally {
      setBackupBusy(null);
    }
  };

  const handleManagePrivacy = async () => {
    if (!privacyOptionsRequired) {
      Alert.alert('Reklam ve gizlilik', 'Bulunduğun bölge için şu anda ek bir gizlilik seçeneği gerekmiyor. İzin gerektiğinde seçenek burada görünür.');
      return;
    }
    try {
      await managePrivacy();
    } catch {
      Alert.alert('Seçenekler açılamadı', 'Google gizlilik formu şu anda kullanılamıyor. Bağlantını kontrol edip tekrar dene.');
    }
  };

  const handleReset = () => {
    Alert.alert('Ayarlar sıfırlansın mı?', 'Tema ve oynatma tercihleri varsayılana döner. Müziklerin ve çalma listelerin silinmez.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sıfırla',
        onPress: () => resetSettings().catch((error) => Alert.alert('Sıfırlanamadı', error.message)),
      },
    ]);
  };

  const renderSwitchRow = (key, icon, title, description) => (
    <View style={styles.settingRow} key={key}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={21} color={Colors.primary} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>
      <Switch
        value={settings[key]}
        onValueChange={(value) => handleSetting(key, value)}
        trackColor={{ false: Colors.progressBarBackground, true: Colors.primaryDark }}
        thumbColor={settings[key] ? Colors.primaryLight : Colors.textMuted}
        accessibilityLabel={title}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityLabel="Geri dön">
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Ayarlar</Text>
          <Text style={styles.headerSubtitle}>Müzifay’ı kendine göre düzenle</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Görünüm</Text>
        <Text style={styles.sectionDescription}>Seçimin anında uygulanır ve bu cihazda saklanır.</Text>
        <View style={styles.themeGrid}>
          {themes.map((item) => {
            const selected = item.id === theme.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.themeCard, selected && styles.themeCardSelected]}
                onPress={() => handleSetting('themeId', item.id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${item.name} teması`}
              >
                <LinearGradient colors={item.gradients.main} style={styles.themePreview}>
                  <View style={[styles.previewCircle, { backgroundColor: item.colors.background }]} />
                  <View style={[styles.previewLine, { backgroundColor: item.colors.textPrimary }]} />
                  <View style={[styles.previewLineShort, { backgroundColor: item.colors.textSecondary }]} />
                  {selected && (
                    <View style={[styles.selectedIcon, { backgroundColor: item.colors.background }]}>
                      <Ionicons name="checkmark" size={15} color={item.colors.primary} />
                    </View>
                  )}
                </LinearGradient>
                <Text style={styles.themeName}>{item.name}</Text>
                <Text style={styles.themeDescription} numberOfLines={1}>{item.description}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Oynatma</Text>
        <View style={styles.settingsGroup}>
          {renderSwitchRow('autoplay', 'play-forward-outline', 'Otomatik devam et', 'Parça bitince kuyruktaki sonraki şarkıyı çal.')}
          {renderSwitchRow('backgroundPlayback', 'musical-notes-outline', 'Arka planda oynatma', 'Uygulama arka plandayken sesi açık tut.')}
          {renderSwitchRow('duckOthers', 'volume-low-outline', 'Diğer sesleri kıs', 'Android’de oynatma sırasında diğer uygulamaların sesini azalt.')}
          {renderSwitchRow('streamOnCellular', 'cellular-outline', 'Hücresel veriyle çal', 'Kapalıyken çevrimiçi parçalar yalnızca Wi-Fi’da oynatılır.')}
        </View>

        <Text style={styles.sectionTitle}>İndirme ve depolama</Text>
        <View style={styles.settingsGroup}>
          {renderSwitchRow('wifiOnlyDownloads', 'wifi-outline', 'Yalnızca Wi-Fi ile indir', 'Hücresel bağlantıda dosya indirmeyi engeller.')}
          <TouchableOpacity style={styles.settingRow} onPress={() => navigation.navigate('Main', { screen: 'LocalMusic' })}>
            <View style={styles.settingIcon}>
              <Ionicons name="folder-open-outline" size={21} color={Colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>İndirilenleri yönet</Text>
              <Text style={styles.settingDescription}>{downloadedSongs.length} parça · {formatBytes(downloadedBytes)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingRow} onPress={handleClearDownloads} disabled={clearing}>
            <View style={styles.settingIcon}>
              <Ionicons name="trash-outline" size={21} color={Colors.error} />
            </View>
            <View style={styles.settingText}>
              <Text style={[styles.settingTitle, { color: Colors.error }]}>{clearing ? 'Temizleniyor…' : 'İndirilenleri temizle'}</Text>
              <Text style={styles.settingDescription}>Yalnızca internetten indirilen dosyaları siler.</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Yedekleme ve taşıma</Text>
        <Text style={styles.sectionDescription}>Kitaplığını başka bir cihaza taşı veya güvende tutmak için yedek dosyası oluştur.</Text>
        <View style={styles.settingsGroup}>
          <TouchableOpacity style={styles.settingRow} onPress={handleExportBackup} disabled={Boolean(backupBusy)}>
            <View style={styles.settingIcon}>
              <Ionicons name="cloud-upload-outline" size={22} color={Colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>{backupBusy === 'export' ? 'Yedek hazırlanıyor…' : 'Kitaplık yedeği oluştur'}</Text>
              <Text style={styles.settingDescription}>Beğeniler, listeler, geçmiş, tercihler ve Dinleme DNA’sı.</Text>
            </View>
            <Ionicons name="share-social-outline" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingRow} onPress={handleImportBackup} disabled={Boolean(backupBusy)}>
            <View style={styles.settingIcon}>
              <Ionicons name="cloud-download-outline" size={22} color={Colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>{backupBusy === 'import' ? 'Yedek okunuyor…' : 'Yedeği içe aktar'}</Text>
              <Text style={styles.settingDescription}>Mevcut kitaplığını silmeden başka bir yedekle birleştir.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={[styles.legalCard, styles.backupNote]}>
          <Ionicons name="information-circle-outline" size={24} color={Colors.primary} />
          <View style={styles.legalText}>
            <Text style={styles.legalTitle}>Ses dosyaları dahil değildir</Text>
            <Text style={styles.legalDescription}>Yedek, cihazındaki ses dosyalarını veya özel dosya yollarını içermez. Çevrimiçi parçaların bağlantıları ve kitaplık bilgilerin taşınır.</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Reklam ve gizlilik</Text>
        <View style={styles.settingsGroup}>
          <TouchableOpacity style={styles.settingRow} onPress={handleManagePrivacy}>
            <View style={styles.settingIcon}>
              <Ionicons name="shield-outline" size={22} color={Colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Reklam izinlerini yönet</Text>
              <Text style={styles.settingDescription}>{privacyOptionsRequired ? 'Google gizlilik seçeneklerini gözden geçir veya değiştir.' : 'İzin gerektiğinde gizlilik seçenekleri burada sunulur.'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.legalCard}>
          <Ionicons name="shield-checkmark-outline" size={24} color={Colors.primary} />
          <View style={styles.legalText}>
            <Text style={styles.legalTitle}>Bilinçli indirme</Text>
            <Text style={styles.legalDescription}>Yalnızca sahibi olduğun veya indirme izni verilen içerikleri indir. iTunes sonuçları 30 saniyelik önizlemelerdir; doğrudan bağlantıyla eklenen dosyaların kullanım sorumluluğu kullanıcıya aittir.</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
          <Ionicons name="refresh-outline" size={20} color={Colors.primaryLight} />
          <Text style={styles.resetText}>Ayarları varsayılana döndür</Text>
        </TouchableOpacity>
        <Text style={styles.version}>Müzifay {appVersion}</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  backButton: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, marginLeft: 6 },
  headerTitle: { color: Colors.textPrimary, fontSize: 23, fontWeight: '700' },
  headerSubtitle: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  content: { padding: 20, paddingBottom: 48 },
  sectionTitle: { color: Colors.textPrimary, fontSize: 19, fontWeight: '700', marginTop: 14, marginBottom: 6 },
  sectionDescription: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 14 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  themeCard: { width: '48%', backgroundColor: Colors.surface, borderRadius: 14, padding: 10, borderWidth: 2, borderColor: 'transparent' },
  themeCardSelected: { borderColor: Colors.primary },
  themePreview: { height: 74, borderRadius: 9, padding: 12, overflow: 'hidden' },
  previewCircle: { position: 'absolute', width: 58, height: 58, borderRadius: 29, right: -10, top: -12, opacity: 0.9 },
  previewLine: { width: '60%', height: 6, borderRadius: 3, marginTop: 10 },
  previewLineShort: { width: '40%', height: 5, borderRadius: 3, marginTop: 8 },
  selectedIcon: { position: 'absolute', right: 7, bottom: 7, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  themeName: { color: Colors.textPrimary, fontSize: 14, fontWeight: '600', marginTop: 10 },
  themeDescription: { color: Colors.textMuted, fontSize: 11, marginTop: 3 },
  settingsGroup: { backgroundColor: Colors.surface, borderRadius: 14, overflow: 'hidden', marginBottom: 20 },
  settingRow: { flexDirection: 'row', alignItems: 'center', minHeight: 72, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.divider },
  settingIcon: { width: 32, alignItems: 'center' },
  settingText: { flex: 1, marginHorizontal: 10 },
  settingTitle: { color: Colors.textPrimary, fontSize: 14, fontWeight: '600' },
  settingDescription: { color: Colors.textMuted, fontSize: 12, lineHeight: 17, marginTop: 3, marginRight: 6 },
  legalCard: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 14, padding: 16, gap: 12, marginTop: 2 },
  backupNote: { marginTop: -6, marginBottom: 18 },
  legalText: { flex: 1 },
  legalTitle: { color: Colors.textPrimary, fontSize: 14, fontWeight: '700' },
  legalDescription: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 5 },
  resetButton: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: Colors.divider, borderRadius: 14, marginTop: 20 },
  resetText: { color: Colors.primaryLight, fontSize: 14, fontWeight: '600' },
  version: { color: Colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 22 },
});

export default SettingsScreen;
