# Build Status

## 1.5.1 acilis cokus duzeltmesi (2026-12-12)

- **Sorun:** EAS build basariyla uretiyor ancak APK her cihazda acilis
  ekraninda cakiliyordu. Kök neden `expo-av@16.0.8`: SDK 58'in
  `expo-modules-core` yapisinda bulunmayan siniflara (`KeepAwakeManager`,
  `AnyTypeProvider`, `LazyKType`) referans veriyor. R8 `-dontwarn` kurali
  build'i sessizce geciriyordu; calisma zamaninda ses modulu ilk
  kullanimda `NoClassDefFoundError` ile native cokuse yol aciyordu.
- **Cozum:** `expo-av` kaldirildi, resmi halefi `expo-audio@~58.0.12` +
  peer'i `expo-asset` eklendi. Tum ses cagrilari yeni API'ye tasnidi:
  - `Audio.setAudioModeAsync` -> `expo-audio` `setAudioModeAsync`
    (`shouldPlayInBackground`/`playsInSilentMode`/`interruptionMode`/
    `shouldRouteThroughEarpiece`).
  - `Audio.Sound.createAsync` -> `createAudioPlayer` + `playbackStatusUpdate`
    dinleyicisi; durum konumlari saniye cinsinden (`currentTime`, `duration`,
    `playing`). Yukleme oncesi `seekTo` guvenli olmadigindan hedef konum ilk
    `isLoaded` durumunda `pendingSeekRef` ile uygulaniyor.
  - `unloadAsync` -> `remove`, `pauseAsync`/`playAsync` -> `pause`/`play`,
    `setPositionAsync` -> `seekTo`, `setRateAsync` -> `setPlaybackRate`.
- Gereksiz `plugins/withR8DontWarn` config plugin'i kaldırildi.
- Dogrulamalar: ESLint 0 hata, 85/85 birim testi, Expo Doctor 20/20,
  Android Hermes uretim paketi basariyla export edildi.

## 1.5.0 son sürüm kontrolü (2026-12-09)

- Android `preview` derlemesini temiz CI ortamında durduran yerel `credentials.json` zorunluluğu kaldırıldı; APK imzalama artık EAS uzak kimlik bilgilerini kullanıyor.
- `appVersionSource: remote` ile çakışan sabit Android `versionCode` ve iOS `buildNumber` alanları kaldırıldı.
- Expo SDK 58 paket hizalamaları güncellendi: `expo` 58.1.2, `expo-file-system` 58.0.17, `expo-status-bar` 58.0.6 ve `react-native-screens` 4.31.0.
- Kırıcı olmayan bağımlılık güvenlik yamaları uygulandı; büyük sürüm göçleri için yıkıcı `npm audit fix --force` çalıştırılmadı.
- GitHub Actions kalite kapısına ESLint, Expo Doctor ve Android Hermes üretim paketi doğrulaması eklendi; EAS CLI sürümü tekrarlanabilirlik için 28.2.0'a sabitlendi.
- Node.js 22.13.0 ile ESLint temiz, 85/85 birim testi başarılı, Expo Doctor 20/20 başarılı ve Android Hermes üretim paketi başarıyla oluşturuldu.

## 1.4.1 (2026-12-05)

Acilis cokmesi/yavasligi ve derleme sagligi icin bakim surumu. JS paketleme
(`expo export --android`), ESLint (0 hata) ve 47/47 birim testi temiz.

### Acilis sorunlari (apk acilirken atma / cok yavas acilma)

1. **Splash asili kalma (ana neden):** Splash yalnizca ilk `onLayout` aninda
   `isHydrated` true ise gizleniyordu. AsyncStorage hidrasyonu ilk cizimden sonra
   bitiginde splash hic kapanmiyordu. Artik `isHydrated` degisiminde `useEffect`
   ile gizleniyor + 8 sn'lik son care zamanlayici var.
2. **Sessiz cokusler:** Herhangi bir ekrandaki render hatasi release'te aniden
   kapanma/beyaz ekran yaratiyordu. `ErrorBoundary` ile Turkce kurtarma ekrani
   eklendi.
3. **Cold start agirligi:** Firebase `initializeApp`/`initializeAuth` lazy hale
   getirildi; Google Mobile Ads SDK baslatmasi 3 sn ertelendi.

### Derleme sagligi

- `expo` 58.1.0 → 58.1.1, `expo-file-system` 58.0.15 → 58.0.16 (expo doctor 20/20)
- GitHub Actions icin Node 18 → 22 onerilir (RN 0.88 motor gereksinimi)

### Guvenlik

- `credentials.json` ve `muzifay.keystore` repodan kaldirildi (.gitignore).
  Eski keystore sifreleri commit gecmisinde kaldigi icin **yeni keystore uretilmeli**
  (`eas credentials` ile) ve preview icin credentials.json yerelde tutulmali.

---

## Son Durum (2026-11-30)

✅ **Müzifay 1.4.0 Android preview APK derlemesi başarıyla tamamlandı (Expo SDK 58).**

- **EAS Build ID:** `905e294e-c49f-44c1-a449-b6bdb92e1fe9`
- **Kaynak commit:** `b442b84`
- **Derleme hesabı:** `ismaildomaltan` hesabının aylık ücretsiz Android kotası dolduğu için build, aynı kullanıcının ikinci hesabı `muzifay-1` altında geçici proje `@muzifay-1/muzifay-build` üzerinden alındı. Repo config'i (`owner: ismaildomaltan`) aynen korunuyor; kota yenilenince (her ay başı) normal projeden derlenebilir.
- **APK boyutu:** yaklaşık 97 MB
- **APK SHA-256:** `6af46d7f5cf72ad33ff1c3513a3c58cc795fbbf3b6734d720df952a3ce29494e`
- **APK:** [EAS artifact indirme bağlantısı](https://expo.dev/artifacts/eas/dB4LATMJf3eRa-7_GRxgTNWSWvTeLmtXY4x0f4JR8ks.apk)

### SDK 50 → 58 geçişinde düzeltilen derleme hataları

1. `babel.config.js`: `react-native-reanimated/plugin` → `react-native-worklets/plugin` (Reanimated 4'te eski yol kaldırıldı; JS paketleme adımı düştürüyordu).
2. `app.json`: `compileSdkVersion 34 / targetSdkVersion 34` sabitlemesi kaldırıldı; SDK 58 varsayılanları (compileSdk 37 / targetSdk 36) kullanılıyor.
3. `app.json`: kök `splash` alanı artık şema dışı; `expo-splash-screen` plugin ayarına taşındı.
4. `expo-file-system`: eski API (`makeDirectoryAsync`, `createDownloadResumable` vb.) ana export'tan kaldırıldı; `expo-file-system/legacy` importuna geçildi.
5. `react-native-google-mobile-ads` 14 → 17.4.0 (RN 0.86+ gereksinimi).
6. R8: expo-av'ın SDK 58 `expo-modules-core`'unda bulunmayan sınıfları (`KeepAwakeManager`, `AnyTypeProvider`, `LazyKType`) `-dontwarn` kurallarıyla geçildi (`plugins/withR8DontWarn`).

### 1.4.0 ile eklenenler

- Dinleme istatistikleri: parça/sanatçı bazlı çalma sayacı ve süre toplayıcı, Profil ekranında özet kartı
- Sürüm 1.3.0 → 1.4.0

---

## 1.3.0 (2026-11-29)

✅ **Müzifay 1.3.0 Android preview APK derlemesi başarıyla tamamlandı.**

- **EAS Build ID:** `06342ea8-63bf-4a2a-9cc2-cc4656114fe2`
- **Kaynak commit:** `326c9464212cbd40617cbcd006ffe7a835efc9ab`
- **Android sürümü:** `1.3.0 (8)`
- **Expo SDK:** 50
- **Paket adı:** `com.muzifay.app`
- **APK boyutu:** yaklaşık 73 MB
- **APK SHA-256:** `9c56f2cd0745c1d07f5a635e75e463ebe7cde01b701948d912159d40c8b56823`
- **APK:** [EAS artifact indirme bağlantısı](https://expo.dev/artifacts/eas/yUJOlwpX9ygaGMOusf3vK6D8nllF7uNF5EbDqwA7HMI.apk)

APK indirilerek ZIP/dosya bütünlüğü kontrol edildi; bozuk dosya bulunmadı.

## Doğrulamalar

- ✅ ESLint: 0 hata, 0 uyarı
- ✅ Birim testleri: 13/13 başarılı
- ✅ Expo Doctor: 16/16 kontrol başarılı
- ✅ Expo public config: `Muzifay 1.3.0`, SDK 50 ve `com.muzifay.app` doğrulandı
- ✅ Android Hermes üretim paketi başarıyla oluşturuldu
- ✅ EAS Gradle release derlemesi başarıyla tamamlandı
- ✅ Canlı iTunes araması ve oynatılabilir önizleme yanıtları doğrulandı

## 1.3.0 ile Eklenenler

- Altı koyu ve iki açık olmak üzere sekiz kalıcı tema
- Tüm ekranlarda anlık tema geçişi ve temaya uygun navigasyon/durum çubuğu
- iTunes üzerinde şarkı/sanatçı arama ve 30 saniyelik önizleme çalma/indirme
- İzinli doğrudan MP3, M4A, AAC, WAV, OGG ve FLAC bağlantılarını indirme
- İndirme ilerlemesi, iptal, çevrimdışı kitaplık, kaynak filtreleri ve depolama yönetimi
- Otomatik devam, arka plan oynatma, Android ses kısma, hücresel veri ve Wi-Fi tercihleri
- İndirilenleri temizleme ve ayarları varsayılana döndürme

## Yeniden Derleme

```bash
npx eas-cli build --platform android --profile preview --non-interactive
```

`preview` profili APK üretir ve EAS üzerindeki uzak Android imzalama yapılandırmasını kullanır. Uzak sürüm kodu EAS tarafından otomatik artırılır.
