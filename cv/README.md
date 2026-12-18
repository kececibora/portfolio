# CV — Ramazan Bora Keçeci

Baskıya hazır, **iki sayfa** A4, **İngilizce** CV. 1. sayfa özet, deneyim, beceriler ve eğitim; 2. sayfa ekran görüntüleri ve kısa açıklamalarla "Selected Projects". Canva şablonundan başlayan düzen, 2026-10-03'te sade İngilizce, daha okunaklı yazılar ve ortak görsel çerçevelerle güncellendi.

İkinci bir CV daha var: **`rbkececiCvTr`**, Türkçe, belediye başvurusu için (2026-11-16). Aynı düzen ve aynı görseller; ayrıntısı aşağıda "Türkçe CV" başlığında.

## Dosyalar

| Dosya | Ne |
|---|---|
| `rbk-cv.html` | Nihai CV — tarayıcıda aç, sağ üstten "Print / PDF" |
| `rbk-cv.pdf` | Göndermeye hazır PDF çıktı |
| `rbkececiCvTr.html`, `rbkececiCvTr.pdf` | Türkçe CV (belediye başvurusu) |
| `canva-cv.pdf` | Orijinal Canva şablonunun dışa aktarımı (referans) |
| `src/cv-template.html` | Kaynak şablon — içerik ve stil burada düzenlenir |
| `src/rbkececiCvTr-template.html` | Türkçe CV'nin kaynak şablonu |
| `src/assets/` | Görseller — hepsi **JPEG** (fotoğraf, uygulama ve site ekran görüntüleri, StoneNet banner'ı) |
| `src/build.py` | Şablon + görseller → `rbk-cv.html` ve `rbkececiCvTr.html` |

## Güncelleme akışı

1. İçeriği `src/cv-template.html` içinde düzenle (metinler HTML'de gömülü).
2. Derle: `cd src && python3 build.py` (ikisini de derler; yalnız biri için `python3 build.py rbkececiCvTr` ya da `rbk-cv`)
3. PDF: `rbk-cv.html`'i Chrome'da açıp ⌘P → "Save as PDF" (kenar boşlukları: None), ya da:
   ```
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
     --headless=new --no-pdf-header-footer --print-to-pdf=rbk-cv.pdf "file://$PWD/rbk-cv.html"
   ```
4. Sayfa sayısını kontrol et — **tam 2 olmalı**. Baskıda `.page` sabit 297 mm; içerik sığmazsa
   Chrome 3. sayfa açar, bu da taşma demektir (metni kısalt, görsel yüksekliğini düşür).
5. Siteye koy: `cp rbk-cv.pdf ../public/cv.pdf` (rbkececi.com/cv.pdf buradan iner).

## Görsel ekleme kuralı

- Yeni görseli `src/assets/` altına **JPEG** olarak koy; webp/png koyma. Chrome, JPEG'i PDF'e
  olduğu gibi gömüyor, webp/png'yi ise kayıpsız bitmap'e çeviriyor (aynı CV webp ile 5,4 MB,
  JPEG ile 1,1 MB çıktı).
- Boyut: telefon ekranı için en uzun kenar 720 px yeter (30 mm baskıda ~600 dpi):
  `sips -s format jpeg -s formatOptions 85 -Z 720 kaynak.webp --out assets/ad.jpg`
- Şablonda `data:image/…;base64,{{IMG:ad}}` yazarken MIME türü önemsiz — `build.py` doğru türü
  dosya uzantısından koyar.

## Türkçe CV (`rbkececiCvTr`)

Belediye başvurusu için hazırlandı (Bora, 2026-11-16). İngilizce CV'nin çevirisi değil; belediye işi, ERP, CRM ve iş akışı uygulamaları öne alınmış ayrı bir sürüm.

- Üst başlık: **Yazılım Geliştirici · ERP, CRM ve İş Akışı Uygulamaları**.
- Deneyim sırası konuya göre: Beyaz Web Teknoloji (belediye uygulaması) → BKS Holding → Bağımsız Projeler → İnşaat Mühendisi.
- Beyaz Web maddeleri `bweb_mobile` deposundaki Bora'nın commit'lerine dayanır: EBYS ekranı, su okuma, tahsilat ekranlarının yeniden tasarımı, başkanlık grafikleri. Bu deneyimde **tarih yazılmıyor** (Bora, 2026-11-16; önce "Tem 2024 – Eki 2026" yazıyordu, kaldırıldı).
- 2. sayfa sırası: Belediye Uygulamaları (modül listesi) → BKS Holding (3) → Yönetim Panelleri: Topuzcu Hukuk, Detay Yönetim, Medikal Yönetim (3) → Yayımlanan uygulamalar ve web sitesi (4). StoneNet banner'ı bu sürümde yok.
- Medikal Stok Yönetimi kartındaki görsel (`medikal-stok.jpg`) `medicalmanager` yerelde emülatör + `npm run seed` demo verisiyle çalıştırılıp Stok ekranından alındı (1120×700, mock ÜTS rozeti gizli). Kartta "Geliştirme sürüyor" yazıyor.
- Topuzcu Hukuk kartı geniş masaüstü görseli kullanır (`topuzcu-hukuk-genis.jpg`, Davalar ekranı; `avukatcrm` yerelde emülatör + `npm run seed` ile çalıştırılıp alındı). İngilizce CV'deki dar `topuzcu-hukuk.jpg` değişmedi.
- Logo Tiger entegrasyonu .NET ile yapıldı; loglama ve hata takibini Bora düzenledi (Bora, 2026-11-16). Beceriler'de ".NET", Node.js satırında durur.
- Kento kartı diğerleriyle aynı genişlikte; metni görüntü tanıma, internetsiz yapay zekâ analizi ve skor grafiğini tek kısa cümlede anlatır (4 satır). İki sütunluk geniş kart denendi, orantısız durduğu için geri alındı (Bora, 2026-11-16).
- Bağımsız Projeler bilerek genel yazıldı (Bora: "çok proje var"): sektörler + panel/mobil/web, yayımlanan uygulamalar, SEO ve Google Ads yönetimi. Tek tek proje adları 2. sayfada.
- Özet "Dört yılı aşkın" diye başlar (Bora'nın isteği) ve bağımsız projeleri de sayar. Başkanlık modülü "yönetim dashboard'u" olarak anlatılır.
- Belediye bölümündeki güvenlik cümlesi bilerek genel tutuldu (Bora: "HTTPS" gibi teknik ayrıntı amatörce duruyor): kullanıcı ve cihaz bazlı kimlik doğrulama, yetkiye göre modül erişimi, güvenli veri aktarımı. Dayanağı kodda: her istekte oturum anahtarı (`Authorization`) ve cihaz kimliği (`macId`) gider, modüller yetkiye göre açılır.
- Su okuma anlatımı: Hive yerel veritabanı, çevrimdışı okuma ve sonradan gönderme, cihazda fatura hesabı, QR kodlu faturanın Bluetooth yazıcıdan basılması.
- PDF: `--print-to-pdf=rbkececiCvTr.pdf "file://$PWD/rbkececiCvTr.html"`. Bu da **tam 2 sayfa** olmalı. Siteye koy: `cp rbkececiCvTr.pdf ../public/rbkececiCvTr.pdf`. Site dile göre indirir: Türkçe görünümde "CV İndir" → `/rbkececiCvTr.pdf`, İngilizce görünümde → `/cv.pdf` (adres `src/i18n/content.js` içinde `nav.cvUrl`).
- Aşağıdaki kararlardan "her zaman İngilizce" ve İK için yazılmış sadeleştirmeler `rbk-cv` içindir. Türkçe CV'de tahakkuk, tahsilat, sicil, EBYS gibi terimler bilerek duruyor; okuyan belediye personeli bu dili kullanıyor.

## İçerik kararları (değiştirmeden önce oku)

- `rbk-cv` **her zaman İngilizce** (Türkçe sürüm ayrı dosya: `rbkececiCvTr`).
- Kısa, sade cümleler kullan. Deneyimde yapılan işi anlat; genel övgüler, pazarlama ifadeleri ve tekrar eden özellik listeleri ekleme.
- **İK okuyacak gibi yaz** (Bora, 2026-10-05): özel isimler (Kento, StoneNet) tek başına durmaz, yanında düz İngilizce ne işe yaradığı yazar. Sektör jargonu yok — "folding glass, pergola" değil "smart home app, motorised windows"; "byo-yomi" değil "standard Go time controls".
- Üst başlık: **Software Developer · Mobile & Backend** (BKS pozisyonu: "Software Developer").
- Deneyim sırası: Independent (2024–Present) → BKS Holding (01.2023–06.2026) → Civil Engineer.
- gotimer **hem Google Play hem App Store'da**; dernek adı "Turkish Go Players Association".
- Kapan da iki mağazada (App Store + Google Play, `com.borakececi.block_war`).
- **Kento Google Play'de ve App Store'da yayında** (`com.borakececi.offlinebadukai`, App Store `id6802888984`, 2026-12); CV'de yayınlanmış uygulama olarak geçer. StoneNet (PyTorch CNN) ayrı bir başlık — AI/ML tarafını gösteren tek madde o.
- GitHub olarak yalnızca `kececibora` (bksbora bilinçli olarak yok); site: rbkececi.com.
- **Chess Trainer CV'de kullanılmıyor** (istek üzerine çıkarıldı).
- 1. sayfada uygulama görseli **yok** (Bora, 2026-10-03: "ikinci sayfada var zaten"); tüm ekran görüntüleri 2. sayfadaki kartlarda, ad + bir cümle + mağaza/adres ile.
- 2. sayfa düzeni: Independent & Client Apps (4) → StoneNet banner → BKS Holding Apps (3 — Messenger yok, Bora o uygulamada rol almadı; 2026-10-05) → Client Web Projects (4). Belediye uygulaması müşteri projesidir; mağazada yayımlanmış uygulama olarak etiketleme. Yeni proje eklerken satırı 4'te tut; 5. kart taşırır.
- Görseller `.preview` çerçevelerinde kırpılmadan gösterilir. Kart açıklamaları bir kısa cümle; mağaza ve web adresleri PDF'de de tıklanabilir.
- Beceri listesinde somut teknolojiler yer alır. Genel "Automation & Multi-Agent Workflows" maddesi ve yazılımla ilgisiz Primavera kursu CV'den çıkarıldı.
- gotimer görselleri Google Play'deki **v2 mağaza görselleri** (koyu ahşap tasarım).
- `municipal-crop.jpg` kenarları kırpılmış versiyondur (orijinal: rbkececiWebSite/public/projects/municipal.webp).

## Canva bağlantıları

- Orijinal şablon: https://www.canva.com/design/DAF4dc5iFaE/hn1YZJu1SF1xfIsFFzgwVg/edit
- Düzenlenebilir kopya ("CV 2026 - Bora"): https://www.canva.com/d/oui8rXuiAmv4HDt
  (Not: kopya eski içerikte — Canva MCP içerik düzenleyemiyor, sadece kopyalama/dışa aktarma yapabiliyor.)
- Canva MCP `/Volumes/DevSSD/dev/projects` proje yapılandırmasında ekli. Claude oturumunda araçlar görünmüyorsa headless kullan (cwd bu proje olmalı):
  ```
  cd /Volumes/DevSSD/dev/projects && claude -p "<istek>" --allowedTools "mcp__canva__*"
  ```
