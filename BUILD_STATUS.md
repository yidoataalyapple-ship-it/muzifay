# Build Status

## Son Durum (2026-11-29)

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

`preview` profili APK üretir ve `credentials.json` üzerinden yerel Android imzalama yapılandırmasını kullanır. Uzak sürüm kodu EAS tarafından otomatik artırılır.
