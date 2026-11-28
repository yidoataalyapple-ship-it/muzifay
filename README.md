# Müzifay

React Native ve Expo SDK 50 ile geliştirilen; çevrimiçi müzik önizlemelerini, izinli internet ses dosyalarını, katalog parçalarını ve cihazdaki ses dosyalarını çalabilen müzik uygulaması.

## Özellikler

- **Çevrimiçi keşif:** iTunes Search API ile şarkı/sanatçı arama, 30 saniyelik önizlemeleri oynatma ve çevrimdışı dinlemek üzere indirme.
- **Doğrudan URL indirme:** MP3, M4A, AAC, WAV, OGG ve FLAC bağlantılarını kalıcı kitaplığa indirme; ilerleme gösterme, iptal etme, dosya boyutunu ve indirilenleri yönetme.
- **Sekiz gerçek tema:** Altı koyu ve iki açık tema; tüm ekranlarda anlık geçiş, cihazda kalıcı seçim ve temaya uygun navigasyon/durum çubuğu.
- **Gelişmiş ayarlar:** Otomatik devam, arka plan oynatma, Android ses kısma, hücresel veriyle oynatma ve yalnızca Wi-Fi ile indirme tercihleri.
- **Güvenilir oynatma:** Çalma/duraklatma, hassas konum kaydırma, önceki/sonraki parça, karıştırma ve üç tekrar modu.
- **Canlı kuyruk:** Her parça listesinden sıradaki çalma ve kuyruğa ekleme; kuyruktaki parçaya geçme, parça çıkarma, sonraki parçaları temizleme ve parça bitiminde otomatik ilerleme.
- **Kalıcı çalma listeleri:** Liste oluşturma, yeniden adlandırma, silme, katalogdan veya cihazdan parça ekleme/çıkarma.
- **Yerel müzik:** Çoklu ses dosyası seçimi; dosyalar geçici önbellek yerine uygulamanın kalıcı alanına kopyalanır.
- **Beğeniler ve geçmiş:** Yerel parçalar dahil beğenilenler ve son 30 çalınan parça cihazda saklanır.
- **Oynatıcı araçları:** Sistem paylaşımı, yerel ses dosyası paylaşımı, süre sonunda gerçekten duraklatan uyku zamanlayıcısı ve cihazda saklanan 0,75×–2× oynatma hızı.
- **Misafir profili:** Görünür ad giriş yapmadan da cihazda kalıcıdır; gerçek koleksiyon ve depolama istatistikleri gösterilir.
- **Ölçülü reklam:** Açılış reklamı yoktur. Tek ortak banner kullanılır; tamamlanan ödüllü reklam 30 dakika reklamsız kullanım sağlar ve yeni ödül süreyi uzatır.

Beğeniler, geçmiş, yerel/indirilen parça kayıtları, kullanıcı çalma listeleri, oynatma ve uygulama tercihleri, misafir adı ve reklamsız kullanım süresi yalnızca ilgili cihazda saklanır; cihazlar arasında eşitlenmez.

## Çevrimiçi içerik ve telif

İnternet araması iTunes tarafından sağlanan **30 saniyelik önizlemeleri** döndürür; tam albüm parçaları sunduğu iddia edilmez. Doğrudan URL alanı yalnızca doğrudan ses dosyası bağlantılarını kabul eder. Kullanıcı yalnızca sahibi olduğu veya indirme izni verilen içerikleri indirmelidir. Uygulama video platformlarını sese dönüştüren, kopya korumasını aşan veya izinsiz kaynaklardan içerik sağlayan bir servis içermez.

## Teknolojiler

- React Native 0.73 ve React 18
- Expo SDK 50, Expo AV, Document Picker, File System, Network ve Sharing
- React Navigation
- AsyncStorage
- Firebase Auth/Firestore/Storage istemci altyapısı
- Google Mobile Ads
- EAS Build

## Kurulum

### Gereksinimler

- Node.js 18 veya 20
- npm
- Android cihaz ya da emülatör
- Uzak APK üretimi için Expo hesabı

```bash
git clone https://github.com/yidoataalyapple-ship-it/muzifay.git
cd muzifay
npm install
npx expo start
```

Reklamlar ve bazı native modüller Expo Go içinde çalışmaz; development build veya EAS APK kullanın.

## Firebase yapılandırması

Mevcut misafir özellikleri Firebase olmadan çalışır. Firebase hesap işlevlerini kullanmak için `.env.example` dosyasını `.env` olarak kopyalayıp kendi Firebase **web uygulaması** değerlerini girin:

```bash
cp .env.example .env
```

Değişkenler `EXPO_PUBLIC_` önekini kullanır ve istemci paketine gömülür. `.env` dosyasına servis hesabı, özel anahtar veya başka bir gizli anahtar eklemeyin. Depodaki yedek değerler yalnızca yapılandırma olmadan paket üretilebilmesi içindir; gerçek Firebase projesine erişim sağlamaz.

Bu sürüm hesapla giriş/kayıt arayüzü sunmaz; profil adı misafir olarak cihazda yönetilir.

## Kontrol ve üretim paketi

```bash
# Statik kod denetimi
npm run lint

# Kuyruk mantığı birim testleri
npm test

# Expo bağımlılık ve yapılandırma denetimi
npx expo-doctor

# Android JavaScript/Hermes üretim paketini yerelde doğrula
npx expo export --platform android
```

## EAS Build

Expo oturumu açtıktan sonra:

```bash
# Android APK
npx eas-cli build --platform android --profile preview

# Android App Bundle
npx eas-cli build --platform android --profile production
```

`preview` profili APK üretir ve depodaki yerel Android imzalama yapılandırmasını kullanır. İmzalama dosyalarını ve parolaları yeni ortamlara kopyalarken gizli tutun; herkese açık bir depoda uzun ömürlü kimlik bilgileri kullanılması önerilmez.

## Proje yapısı

```text
muzifay/
├── src/
│   ├── components/     # Oynatıcı, liste ve reklam bileşenleri
│   ├── context/        # Müzik, kimlik ve reklam durumu
│   ├── firebase/       # Firebase istemci yapılandırması
│   ├── navigation/     # Sekme ve yığın navigasyonu
│   ├── screens/        # Ana ekranlar ve çalma listesi detayı
│   └── theme/          # Renkler ve gradyanlar
├── App.js
├── app.json
├── eas.json
└── package.json
```

## Lisans

MIT
