# Müzifay 1.5.0

React Native ve Expo ile geliştirilen; çevrimiçi müzik önizlemelerini, podcast bölümlerini, izinli internet ses dosyalarını, katalog parçalarını ve cihazdaki ses dosyalarını çalabilen kişisel müzik uygulaması.

## 1.5.0 yenilikleri

- **Akıllı karışımlar:** Beğeniler, son çalınanlar ve dinleme alışkanlıklarıyla günlük kişisel karışımlar üretilir. Aynı gün aynı verilerle karışım sırası değişmez.
- **Dinleme DNA’sı:** Haftalık dinleme grafiği, önceki haftayla karşılaştırma, dinleme serisi ve rekoru, aktif gün/saat, tür dağılımı, öne çıkan sanatçılar ve parçalar ile paylaşılabilir dinleyici profili.
- **Taşınabilir kitaplık yedeği:** Beğeniler, geçmiş, çalma listeleri, dinleme istatistikleri ve oynatma tercihleri doğrulanmış JSON dosyasıyla dışa aktarılır. İçe aktarma mevcut verileri silmeden kayıtları birleştirir.
- **Kesintisiz oynatma oturumu:** Aktif parça, kuyruk, kuyruk konumu, parça süresi ve dinlenen saniye cihazda saklanır. Uygulama yeniden açıldığında müzik otomatik başlamaz; kullanıcı oynat düğmesiyle kaldığı saniyeden devam eder.
- **Düzenlenebilir kuyruk:** Parçalar yukarı/aşağı taşınabilir. Aktif parça veya sıradaki parçalar hareket ettirildiğinde çalma konumu doğru şekilde korunur.
- **Yeni görsel kimlik:** 1.5.0 sürümüne özel uygulama simgesi, uyarlanabilir Android simgesi, açılış görseli ve tutarlı marka renkleri.
- **Gizlilik odaklı reklam yönetimi:** Google UMP izin akışı reklam isteklerinden önce çalışır; kullanıcı gizlilik seçeneklerini Ayarlar’dan yeniden açabilir.

## Temel özellikler

- **Çevrimiçi keşif:** iTunes Search API ile şarkı/sanatçı arama, 30 saniyelik önizlemeleri oynatma ve çevrimdışı dinlemek üzere indirme.
- **Podcast desteği:** Podcast arama, bölüm listeleme ve dinleme ilerlemesini koruma.
- **Doğrudan URL indirme:** MP3, M4A, AAC, WAV, OGG ve FLAC bağlantılarını kalıcı kitaplığa indirme; ilerleme gösterme, iptal etme ve indirilenleri yönetme.
- **Sekiz gerçek tema:** Altı koyu ve iki açık tema; tüm ekranlarda anlık geçiş, cihazda kalıcı seçim ve temaya uygun navigasyon/durum çubuğu.
- **Gelişmiş ayarlar:** Otomatik devam, arka plan oynatma, Android ses kısma, hücresel veriyle oynatma ve yalnızca Wi-Fi ile indirme tercihleri.
- **Güvenilir oynatma:** Çalma/duraklatma, hassas konum kaydırma, önceki/sonraki parça, karıştırma ve üç tekrar modu.
- **Canlı kuyruk:** Sıradaki çalma, kuyruğa ekleme, parçaya geçme, yeniden sıralama, parça çıkarma, sonraki parçaları temizleme ve parça bitiminde otomatik ilerleme.
- **Kalıcı çalma listeleri:** Liste oluşturma, yeniden adlandırma, silme, katalogdan veya cihazdan parça ekleme/çıkarma.
- **Yerel müzik:** Çoklu ses dosyası seçimi; dosyalar geçici önbellek yerine uygulamanın kalıcı alanına kopyalanır.
- **Beğeniler ve geçmiş:** Yerel ve çevrimiçi parçalar dahil beğenilenler ile son 30 çalınan parça cihazda saklanır.
- **Oynatıcı araçları:** Sistem paylaşımı, yerel ses dosyası paylaşımı, uyku zamanlayıcısı ve cihazda saklanan 0,75×–2× oynatma hızı.
- **Misafir profili:** Görünür ad giriş yapmadan da cihazda kalıcıdır; gerçek koleksiyon ve depolama istatistikleri gösterilir.

Beğeniler, geçmiş, yerel/indirilen parça kayıtları, çalma listeleri, oynatma oturumu, dinleme istatistikleri, uygulama tercihleri, misafir adı ve reklamsız kullanım süresi ilgili cihazda saklanır; cihazlar arasında otomatik eşitlenmez. Çevrimiçi arama ve reklam özellikleri ilgili dış servislere ağ istekleri yapar.

## Yedekleme kapsamı ve gizlilik

Yedek dosyası yalnızca HTTP/HTTPS kaynaklı çevrimiçi parça kayıtlarını taşır. Ses dosyalarının kendisi, `file://` ses bağlantıları ve özel cihaz kapak yolları yedeğe eklenmez. Bu nedenle yerel/indirilen seslerin başka bir cihazda yeniden aktarılması gerekir.

İçe aktarılan dosyanın biçimi ve sürümü doğrulanır. Eşleşen parçalar ve listeler birleştirilir; mevcut kitaplık silinmez. Dinleme istatistiklerinde daha yeni kayıt korunur.

## Reklamlar ve AdMob kurulumu

- Açılış reklamı gösterilmez.
- Ortak banner, UMP izin durumu uygun olduğunda yüklenir.
- Tamamlanan ödüllü reklam 30 dakika reklamsız kullanım sağlar; yeni ödül süreyi uzatır.
- Geçiş reklamı yalnızca yeni çalma listesi oluşturma gibi doğal bir işlem sonunda değerlendirilir. Müzik çalarken gösterilmez, iki gösterim arasında en az 4 dakika bulunur ve 24 saatlik aralıkta en fazla 3 kez gösterilir.
- Üretimde geçiş reklamı için geçerli, platforma ait bir AdMob reklam birimi gerekir. Birim yapılandırılmamışsa bu reklam türü kapalı kalır; banner ve ödüllü reklamlar etkilenmez.

Geçiş reklamı birimlerini yapılandırmak için `.env.example` dosyasını `.env` olarak kopyalayın:

```bash
cp .env.example .env
```

```text
EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID=ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy
EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS=ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy
```

Bu kimlikler istemciye gömülen herkese açık yapılandırma değerleridir; AdMob şifresi, OAuth belirteci veya servis hesabı anahtarı değildir. Gerçek gelir elde etmek için reklam birimlerinin aktif bir AdMob hesabına ait olması, mağaza/uygulama kaydı ile ödeme ve vergi ayarlarının tamamlanması ve reklam politikalarına uyulması gerekir. Entegrasyon tek başına gelir garantisi vermez. Üretimde test reklamı kimlikleri kullanılmamalıdır.

## Çevrimiçi içerik ve telif

İnternet araması iTunes tarafından sağlanan **30 saniyelik önizlemeleri** döndürür; tam albüm parçaları sunduğu iddia edilmez. Doğrudan URL alanı yalnızca doğrudan ses dosyası bağlantılarını kabul eder. Kullanıcı yalnızca sahibi olduğu veya indirme izni verilen içerikleri indirmelidir. Uygulama video platformlarını sese dönüştüren, kopya korumasını aşan veya izinsiz kaynaklardan içerik sağlayan bir servis içermez.

## Teknolojiler

- React Native 0.79.6 ve React 19.0.0
- Expo SDK 53, Expo Audio, Document Picker, File System, Network ve Sharing
- React Navigation
- AsyncStorage
- Reanimated ve Expo Linear Gradient
- Firebase Auth/Firestore/Storage istemci altyapısı
- Google Mobile Ads ve Google UMP
- Node.js yerleşik test çalıştırıcısı
- EAS Build

## Kurulum

### Gereksinimler

- Node.js 22.13 veya daha yeni
- npm
- Android cihaz ya da emülatör; iOS derlemeleri için iOS 15.1 veya daha yeni bir cihaz
- Uzak APK/IPA üretimi için Expo hesabı

```bash
git clone https://github.com/yidoataalyapple-ship-it/muzifay.git
cd muzifay
npm ci
npx expo start
```

Reklamlar ve bazı native modüller Expo Go içinde çalışmaz; development build veya EAS APK kullanın.

## Firebase yapılandırması

Mevcut misafir özellikleri Firebase olmadan çalışır. Firebase hesap işlevlerini kullanmak için `.env.example` dosyasını `.env` olarak kopyalayıp kendi Firebase **web uygulaması** değerlerini girin. Değişkenler `EXPO_PUBLIC_` önekini kullanır ve istemci paketine gömülür. `.env` dosyasına servis hesabı, özel anahtar veya başka bir gizli anahtar eklemeyin. Depodaki yedek değerler yalnızca yapılandırma olmadan paket üretilebilmesi içindir; gerçek Firebase projesine erişim sağlamaz.

Bu sürüm hesapla giriş/kayıt arayüzü sunmaz; profil adı misafir olarak cihazda yönetilir.

## Kontrol ve üretim paketi

```bash
# Statik kod denetimi
npm run lint

# Saf iş mantığı ve veri migrasyonu birim testleri
npm test

# Expo bağımlılık ve yapılandırma denetimi
npx expo-doctor

# Android JavaScript/Hermes üretim paketini yerelde doğrula
npx expo export --platform android
```

Birim testleri; akıllı karışımları, dinleme istatistiklerini ve migrasyonu, yedek doğrulama/birleştirmeyi, reklam politikasını, indirme ve oynatma kuyruğunu, oynatma oturumu geri yüklemeyi, podcast kayıtlarını ve temaları kapsar. Native cihaz davranışları ile gerçek reklam gösterimi ayrıca development build üzerinde sınanmalıdır.

## EAS Build

Expo oturumu açtıktan sonra:

```bash
# Android APK
npx eas-cli build --platform android --profile preview

# Android App Bundle
npx eas-cli build --platform android --profile production
```

`preview` profili APK üretir ve Android imzalama için EAS üzerindeki uzak kimlik bilgilerini kullanır; bu sayede temiz bir CI ortamında `credentials.json` dosyası gerekmez. İmzalama dosyalarını ve parolaları depoya eklemeyin. Uzak sürüm kodları `appVersionSource: remote` tarafından yönetildiği için yerel `versionCode` ve `buildNumber` alanları yapılandırmada sabitlenmez.

## Proje yapısı

```text
muzifay/
├── assets/             # Simgeler ve açılış görseli
├── src/
│   ├── components/     # Oynatıcı, liste ve reklam bileşenleri
│   ├── context/        # Müzik, ayar ve reklam durumu
│   ├── firebase/       # Firebase istemci yapılandırması
│   ├── navigation/     # Sekme ve yığın navigasyonu
│   ├── screens/        # Ana ekranlar ve detay ekranları
│   ├── services/       # Çevrimiçi içerik servisleri
│   ├── theme/          # Renkler ve gradyanlar
│   └── utils/          # Test edilebilir saf iş mantığı
├── tests/              # Node.js birim testleri
├── App.js
├── app.json
├── eas.json
└── package.json
```

## Lisans

MIT
