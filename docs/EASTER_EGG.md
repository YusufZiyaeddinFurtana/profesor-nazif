# Gizli eğitim ve üst menüler

## Gizli eğitimi açmak

1. Dili **Hiligaynon** yap.
2. **FTC → Business Management** sayfasına gir: `/egitimler/ftc/business-management`.
3. Tarayıcı geliştirici araçlarında **Console** sekmesine şu komutu yaz:

```js
Nazif.gizliDers();
```

“Tebrikler, gizli eğitimi buldun!” penceresi açılır. Video: https://www.youtube.com/watch?v=9K2Y-rfUy_4. Ses/video otomatik başlamaz. Kapatma düğmesi, Escape veya pencere dışına tıklama pencereyi kapatır. Pencere kapandığında iframe kaldırılarak oynatma durur. Aynı komut tekrar kullanılabilir.

Komut yalnızca bu dil ve kategori ana sayfasında kaydedilir. Başka dil, başka program veya bir dersin ayrıntı sayfasına geçilince kaldırılır. Konsol komutu hesap yetkisi vermez; veritabanına veya ilerleme kayıtlarına yazmaz. Bu, istemci tarafında keşfedilebilir bir sürprizdir; erişim güvenliği mekanizması değildir.

YouTube'un herkese açık oEmbed servisi verilen video için gömme bilgisi döndürüyor. Uygulama içi test tarayıcısında hem standart hem gizlilik alan adlı oynatıcı “This video is unavailable” gösterdi; gerçek video oynatımı bu ortamda doğrulanamadı. Modalda aynı videoya ait doğrudan YouTube bağlantısı da bulunur.

## Kod

- `src/features/easter-egg/discovery.ts`: uygun sayfa/dil koşulu, komutun eklenmesi ve temizlenmesi.
- `src/features/easter-egg/SecretLesson.tsx`: native dialog ve video.
- `src/components/layout/Header.tsx`: tek açık program, dışarı tıklama/odak ve Escape kontrolü. Mobilde menü geçişi pointerdown sırasında yerleşimi değiştirmez; yeni menü click olayında açılır.

## Kontrol

`npm test` komutun kapsamını, tekrar kullanımını, eski komut referansının geçersizleşmesini ve mevcut bir global değerin korunmasını kontrol eder.

Yerel Vite geliştirme sunucusunda `/tests/fixtures/secret-lesson.html` sayfası tam uygulamayı gerçek FTC Business Management adresinde açar. Hiligaynon seçip sayfanın sonundaki test düğmesine basmak gerçek `window.Nazif.gizliDers()` fonksiyonunu çağırır. Bu HTML üretim derlemesinin parçası değildir. Test düğmesi canlı sitede yoktur.

Tarayıcı kontrolü: FRC → FTC → FLL geçişinde yalnızca son menü açık kalır; dışarı tıklama ve Escape kapatır. Mobilde de geçişler ve menü dışına tıklama kontrol edildi. Gizli dialog mobilde yatay taşma olmadan açılır; yanlış dilde komut çalışmaz, Escape kapatır ve yeniden açılabilir.
