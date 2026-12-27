# Otel Rezervasyon ve Konaklama Yönetim Sistemi

Projenin veritabanı PostgreSQL, backend uygulaması Java 21 ve Spring Boot ile geliştiriliyor. Veritabanı erişiminde JdbcTemplate kullanılıyor.

[Proje tanıtımı ve veritabanı testlerini YouTube’da izle](https://youtu.be/PB3eQEfcVNI)

## İlk kurulum ve çalıştırma

Bu adımlar Windows ve PowerShell içindir. Git, PostgreSQL 14 veya üzeri, SQL betiklerini çalıştırmak için DBeaver ya da `psql` ve çalışan Docker Desktop gerekir. Docker ile çalıştırırken Java, Maven ve Node.js'i bilgisayara ayrıca kurmak gerekmez.

1. Depoyu klonla ve proje köküne gir.

   ```powershell
   git clone https://github.com/smertpolat/Veri_taban-_project.git
   Set-Location Veri_taban-_project
   ```

2. Yerel PostgreSQL sunucusunda `postgres` kullanıcısıyla bağlan. DBeaver'da `postgres` veritabanına bağlıyken `CREATE DATABASE otel_db;` komutunu çalıştır. Ardından SQL editörünü yeni `otel_db` veritabanına bağla ve [PostgreSQL kurulumu](#postgresql-kurulumu) bölümündeki dört betiği sırasıyla çalıştır. Daha önce kurulmuş bir veritabanında bu adımı atla.
3. `compose.yaml` dosyasının yanına `.env` adlı bir metin dosyası oluştur. Örnek değerin yerine yerel `postgres` kullanıcısının parolasını yaz.

   ```dotenv
   OTEL_DB_PASSWORD='yerel-postgresql-parolan'
   ```

4. İlk kurulumda [Docker ile ilk yönetici hesabı](#docker-ile-ilk-yönetici-hesabı) adımını uygula. Ardından servisleri başlat.

   ```powershell
   docker compose up --build -d
   docker compose ps
   Invoke-RestMethod 'http://localhost:5173/api/oda-tipleri'
   ```

   Son komut örnek oda tiplerini döndürür. Spring Boot henüz açılıyorsa birkaç saniye sonra yeniden çalıştır.

5. [Uygulamayı](http://localhost:5173) aç. Misafir hesabı için **Hesabım yok, kayıt ol** seçeneğini kullan. Yönetici olarak oluşturduğun hesapla gir. Resepsiyon hesabı oluşturmak için **Kayıt yönetimi → Personel** bölümünde görevi **Resepsiyon** olan bir kayıt aç ve **Hesap aç** seçeneğini kullan.

### Docker ile ilk yönetici hesabı

SQL betiklerini çalıştırdıktan ve `.env` dosyasını oluşturduktan sonra proje kökünde aşağıdaki komutları çalıştır. PowerShell 7 gerekir. Kullanıcı adı için 3–50 karakter seç. Harf, rakam, nokta, alt çizgi ve kısa çizgi kullanılabilir. Parola en az 8 karakter ve en fazla 72 UTF-8 baytı olmalıdır.

```powershell
$env:OTEL_ADMIN_USERNAME = Read-Host 'Yönetici kullanıcı adı'
$env:OTEL_ADMIN_PASSWORD = Read-Host 'Yönetici parolası' -MaskInput
docker compose build backend
docker compose run --rm --no-deps -e SPRING_PROFILES_ACTIVE=ilk-yonetici -e OTEL_ADMIN_USERNAME -e OTEL_ADMIN_PASSWORD backend
```

Backend bu komutta ön planda çalışır. Başlangıç tamamlandığında ve günlükte hata görünmüyorsa `Ctrl+C` ile kapat. Yönetici hesabı PostgreSQL'de saklanır. Geçici değişkenleri kaldır ve [ilk kurulumun 4. adımındaki](#ilk-kurulum-ve-çalıştırma) normal başlatma komutlarına dön.

```powershell
Remove-Item Env:OTEL_ADMIN_USERNAME, Env:OTEL_ADMIN_PASSWORD
```

Aynı veritabanında bir yönetici zaten varsa kurulum profili yeni hesap açmaz. İlk yönetici hesabı için yerel dosyalara veya Git'e parola eklemek gerekmez.

## Mevcut durum ve mimari

- `database/` içinde şema, örnek veri, tetikleyici, prosedür, görünüm ve SQL test betikleri bulunur.
- `backend/` içinde çalışan Spring Boot API'si bulunur. Controller HTTP isteklerini karşılar, Service iş kurallarını ve transaction sınırlarını yönetir, Repository SQL sorgularını çalıştırır. `entity` paketindeki Java record'ları verileri taşır.
- Kayıt, JWT ile giriş, müsait oda arama, misafirin rezervasyon oluşturma/listeleme/iptal işlemleri ve resepsiyonun günlük liste, check-in, ek hizmet, tutar ve check-out işlemleri tamamlandı.
- Yönetici için oda tipi, oda, sezon fiyatı, ek hizmet, personel ve hesap yönetimi ile aylık doluluk/gelir ve güncel oda durumu raporları tamamlandı. Misafirin konaklama geçmişi API'si de tamamlandı.
- React frontend `frontend/` klasöründe. Misafir hesabında oda arama, rezervasyon, iptal ve tamamlanan konaklamaların giriş/çıkış saatleri ile ödeme tutarı bulunur. Resepsiyon panelinde günlük hareketler, check-in, ek hizmet ve check-out işlemleri yer alır. Yönetici paneli raporları, güncel oda durumlarını ve **Kayıt yönetimi** bölümünü içerir.

## Docker ile tek komutta çalıştırma

Docker Desktop açıkken proje kökünde `docker compose up --build -d` çalıştır. Arayüz `http://localhost:5173`, API `http://localhost:8080` adresinde açılır. Durdurmak için `docker compose down` kullan. Sonraki başlatmalarda kod değişmediyse `docker compose up -d` yeterlidir.

Arayüze kendi hesabınla giriş yaptığında rolüne uygun ekran açılır. Yönetici ve resepsiyon ekranları için ilgili personel hesabı gerekir. İlk yönetici hesabı kurulumu aşağıda açıklanır. Yönetici daha sonra **Kayıt yönetimi → Personel** bölümünden resepsiyon hesabı açabilir.

Veritabanını tarayıcıda incelemek için `http://localhost:8081` adresindeki Adminer'ı aç. Sistem `PostgreSQL`, sunucu `host.docker.internal`, kullanıcı `postgres`, veritabanı `otel_db` ve parola yerel `.env` dosyasındaki değerdir. Kayıt olan misafirler `misafir`, giriş hesapları `kullanici` tablosundadır. Bu adres yalnızca aynı bilgisayardan erişilebilir.

Compose, bilgisayardaki mevcut PostgreSQL `otel_db` veritabanına bağlanır. Yerel `.env` dosyasındaki `OTEL_DB_PASSWORD` kullanılır; bu dosya Git'e eklenmez. Docker Desktop'ın çalışması ve PostgreSQL'in 5432 portundan erişilebilir olması gerekir.

## Backend otomatik testleri

`backend` klasöründe `mvn test` çalıştır. JUnit iş senaryosunu kurar, Mockito repository katmanını taklit eder ve service sonucunu doğrular. Böylece testler gerçek veritabanındaki kayıtları değiştirmeden rezervasyon, resepsiyon ve ek hizmet kurallarını kontrol eder. Bu hızlı testler `src/test/java/com/otel/unit/service` altında tutulur; ileride gerçek veritabanıyla çalışacak testler `integration` altında ayrı tutulabilir.

## Bu projede Codex'i OmniRoute ile açma

PowerShell'i proje kökünde açıp `omniroute launch-codex -- -m codex/gpt-5.6-sol` çalıştır. Komut Codex CLI'yi bu klasörde başlatır ve model isteklerini yerelde çalışan OmniRoute'a yönlendirir. OmniRoute'un önce çalışıyor olması gerekir; `omniroute health` ile durumunu kontrol edebilirsin. Bu yöntem otel uygulamasının frontend veya backend çalışma biçimini değiştirmez. Codex masaüstündeki açık sohbetin sağlayıcısını değiştirmez; OmniRoute üzerinden yeni bir Codex CLI oturumu açar.

## PostgreSQL kurulumu

DBeaver'da `otel_db` veritabanına bağlı bir SQL editörü açıp [şema ve örnek veri betiğini](database/01_sema_ve_ornek_veri.sql) boş veritabanında bir kez çalıştır. Betik 13 tabloyu, 20 odayı, 50 misafiri ve 200 rezervasyonu tek işlemde oluşturur.

Şema kurulduktan sonra aynı veritabanında [rezervasyon çakışma kuralını](database/02_rezervasyon_cakisma_kurali.sql) çalıştır. Bu betik için `btree_gist` eklentisinin PostgreSQL sunucusunda bulunması ve kurulum hesabının eklentiyi oluşturabilmesi gerekir. Çıkış tarihi aralığa dahil edilmez. İptal edilen rezervasyonlar odayı bloke etmez.

Ardından [oda durumu betiğini](database/03_konaklama_oda_durumu.sql) çalıştır. Onaylı rezervasyonla check-in yapıldığında boş oda dolu olur. Check-out yapıldığında dolu oda temizlikte durumuna geçer.

Son olarak [işlem kayıtları, prosedürler, görünümler ve indeksler betiğini](database/04_islemler_ve_raporlar.sql) çalıştır. Boş oda listesinin döndürdüğü imleci `CALL` ile aynı transaction içinde `FETCH` et. Check-out prosedürü konaklamayı kapatır, oda durumunu tetikleyici üzerinden günceller, ödemeyi kaydeder ve rezervasyonu tamamlar. Bu işlemlerden biri hata verirse çağrıdaki tüm değişiklikler geri alınır.

Oda bedeli rezervasyonun her gecesi için geçerli sezon fiyatından hesaplanır. Sezon kaydı olmayan gecelerde oda tipinin temel fiyatı kullanılır. Aylık doluluk, check-in yapılmış rezervasyonların ilgili aya düşen geceleri üzerinden hesaplanır. Gelir, ödeme tarihine göre aya yazılır.

## SQL doğrulaması ve indeks ölçümü

[İşlem testi](database/test_islemler.sql) ilk örnek veri seti üzerinde müsaitliği, sezon geçişi ve hizmet tutarını, görünümleri, işlem geçmişini, aylık raporu ve geçersiz ödeme sırasında check-out değişikliklerinin geri alındığını kontrol eder. Test kayıtları işlem sonunda geri alınır.

[İndeks ölçüm betiği](database/indeks_karsilastirma.sql), örnek rezervasyonlardan türetilen 100.000 satırlık geçici tabloda aynı tarih sorgusunu iki kez çalıştırır. PostgreSQL 14 üzerinde bir `EXPLAIN ANALYZE` çalıştırmasında alınan sonuçlar aşağıdadır. Süreler ortama ve önbelleğe göre değişebilir.

| Sorgu | Tarama | Süre |
| --- | --- | ---: |
| İndekssiz | Seq Scan | 4,623 ms |
| Tarih bileşik indeksiyle | Index Only Scan | 0,040 ms |

Oda numarası ve misafir e-postası, ilk betikteki `UNIQUE` kısıtları üzerinden indekslenir.

## ER diyagramı

```mermaid
erDiagram
    ODA_TIPI ||--o{ ODA : siniflandirir
    ODA_TIPI ||--o{ SEZON_FIYATI : fiyatlandirilir
    ODA ||--o{ REZERVASYON : ayrilir
    MISAFIR ||--o{ REZERVASYON : yapar
    MISAFIR o|--o| KULLANICI : misafir_hesabi
    PERSONEL o|--o| KULLANICI : personel_hesabi
    REZERVASYON ||--o| KONAKLAMA : olusur
    PERSONEL ||--o{ KONAKLAMA : girisi_yapar
    PERSONEL o|--o{ KONAKLAMA : cikisi_yapar
    KONAKLAMA ||--o{ KONAKLAMA_HIZMETI : icerir
    EK_HIZMET ||--o{ KONAKLAMA_HIZMETI : kullanilir
    KONAKLAMA ||--o{ ODEME : odenir
    ODA ||--o{ TEMIZLIK_KAYDI : temizlenir
    PERSONEL ||--o{ TEMIZLIK_KAYDI : kaydeder
    ISLEM_LOG {
        bigint id PK
        text tablo_adi
        bigint kayit_id
        text islem
        timestamptz islem_zamani
        jsonb eski_veri
        jsonb yeni_veri
    }
```

Rezervasyon planlanan tarihleri, konaklama ise gerçekleşen giriş ve çıkış zamanlarını tutar. `konaklama_hizmeti`, kullanılan hizmeti adedi ve işlem anındaki birim fiyatıyla kaydeder. `islem_log`, farklı tablolardan gelen işlem geçmişini saklamak için kaynak tablo adını ve kayıt kimliğini tutar.

## Spring Boot backend

Java 21 ve Maven gerekir. PostgreSQL kurulum betiklerini çalıştırdıktan sonra IntelliJ IDEA'da aşağıdaki adımlarla uygulamayı başlat:

1. `backend/pom.xml` dosyasını Maven projesi olarak yükle ve Maven bağımlılıklarını yenile. Project SDK olarak Java 21 seç.
2. `OtelApplication.java` için bir Application çalıştırma yapılandırması oluştur.
3. **Run → Edit Configurations → Environment variables** alanında `OTEL_DB_PASSWORD` değişkenini kendi PostgreSQL parolanla tanımla.
4. **Run** ile başlat. Konsolda `Tomcat started on port 8080` yazınca Postman isteklerini gönderebilirsin. **Stop** ile uygulamayı durdur.

Parola içeren çalıştırma yapılandırmasını Git'e ekleme. Terminalden başlatmayı tercih edersen proje kökünde PowerShell 7 ile şu komutları kullan:

```powershell
$env:OTEL_DB_PASSWORD = Read-Host 'PostgreSQL parolası' -MaskInput
mvn -f backend/pom.xml spring-boot:run
```

Varsayılan bağlantı `jdbc:postgresql://localhost:5432/otel_db`, kullanıcı ise `postgres`. Gerekirse `OTEL_DB_URL` ve `OTEL_DB_USER` ile değiştir. API yerel geliştirme için `127.0.0.1:8080` adresini dinler.

```powershell
Invoke-RestMethod 'http://127.0.0.1:8080/api/odalar/musait?giris=2027-06-01&cikis=2027-06-03&odaTipiId=1'
```

Controller isteği alır, Service tarih aralığını ve oda tipi kimliğini doğrular, Repository `bos_odalari_listele` prosedürünü çağırıp imleci aynı transaction içinde okur.

### Docker olmadan React arayüzü

Backend `127.0.0.1:8080` adresinde çalışırken Node.js 22.12 veya üzeri ve npm ile proje kökünden aşağıdaki komutları çalıştır. Arayüzü [localhost:5173](http://localhost:5173) adresinde aç. Vite, API isteklerini yerel backend'e yönlendirir.

```powershell
npm --prefix frontend ci
npm --prefix frontend run dev -- --port 5173 --strictPort
```

### Misafir kaydı ve giriş

IntelliJ IDEA'da Maven bağımlılıklarını yenile ve `OtelApplication` çalıştırma yapılandırmasında `OTEL_DB_PASSWORD` değişkenini tanımla. Postman isteklerinde taban adres `http://127.0.0.1:8080`.

1. `POST /api/auth/kayit` için **Body → raw → JSON** seç. Başarılı kayıt `201 Created`, aynı kullanıcı adı, e-posta veya kimlik numarasıyla tekrar kayıt `409 Conflict` döndürür.

   ```json
   {
     "ad": "Deneme",
     "soyad": "Misafir",
     "kimlikNo": "TEST-0001",
     "telefon": "05550000000",
     "eposta": "deneme@example.com",
     "dogumTarihi": "2000-01-01",
     "kullaniciAdi": "deneme",
     "parola": "OrnekParola2026!"
   }
   ```

2. `POST /api/auth/giris` isteğine `{"kullaniciAdi":"deneme","parola":"OrnekParola2026!"}` gönder. Yanıttaki `token` değerini kopyala.
3. `GET /api/auth/ben` isteğinde **Authorization → Bearer Token** alanına tokenı yapıştır. Kullanıcı adı ve rol döner. Token olmadan aynı istek `401 Unauthorized` döndürür.

JWT bir saat geçerlidir. Uygulama her başlatmada yeni bir imzalama anahtarı üretir. Spring Boot'u yeniden başlatırsan tekrar giriş yap.

### Rezervasyon işlemleri

Bu isteklerde Postman'ın **Authorization → Bearer Token** alanına misafir hesabının tokenını gir. JSON gönderilen isteklerde **Body → raw → JSON** seç. Adreslerin başına `http://127.0.0.1:8080` ekle.

| Yöntem | Yol | İşlem | Başarılı yanıt |
| --- | --- | --- | --- |
| POST | `/api/rezervasyonlar` | Rezervasyon oluşturma | `201`, rezervasyon bilgileri |
| GET | `/api/rezervasyonlar` | Giriş yapan misafirin rezervasyonları | `200`, liste |
| GET | `/api/rezervasyonlar/konaklama-gecmisi` | Giriş yapan misafirin tamamlanan konaklamaları | `200`, liste |
| PUT | `/api/rezervasyonlar/{id}/iptal` | Kendi rezervasyonunu iptal etme | `204`, boş yanıt |

Misafir arayüzü önce `GET /api/oda-tipleri` ile oda tiplerini alır, ardından seçilen tarih ve tip için açık `GET /api/odalar/musait` uç noktasını kullanır. Giriş yapan misafir arama sonucundan rezervasyon oluşturabilir, kendi rezervasyonlarını görebilir ve uygun durumdaki rezervasyonlarını iptal edebilir.

Konaklama geçmişi gerçek giriş/çıkış zamanını, oda numarasını ve kaydedilmiş ödemelerin toplamını en yeni çıkış önce olacak biçimde döndürür. Ödeme kaydı olmayan eski konaklamalarda tutar sıfırdır.

Rezervasyon oluşturma gövdesi aşağıdaki biçimdedir. `odaId` için müsait oda aramasından dönen bir kimliği seç. Tarihleri test gününe göre düzenle.

```json
{
  "odaId": 1,
  "girisTarihi": "2027-06-01",
  "cikisTarihi": "2027-06-03",
  "kisiSayisi": 2
}
```

Giriş tarihi bugün veya gelecekte olmalı, çıkış tarihi girişten sonra olmalıdır. Oda kapasitesi kişi sayısını karşılamalıdır. Yeni rezervasyon `onayli` durumunda oluşur. Misafir kimliği JWT'deki kullanıcıdan bulunur.

Çakışan tarihler veya uygun olmayan oda/kapasite `409` döndürür. İptal adresindeki `{id}` yerine rezervasyon kimliğini yaz. Başkasına ait veya bulunamayan rezervasyon `404` döndürür. Başlamış ya da tamamlanmış konaklama iptal edilemez ve `409` döner. İptal edilmiş rezervasyon için tekrar iptal isteği `204` döndürür.

### Resepsiyon işlemleri

Bu isteklerde `resepsiyon` rolündeki hesabın tokenını kullan. Hesabın `kullanici.personel_id` alanı bir personel kaydına bağlı olmalıdır. Resep­siyon hesabını personel yönetimi API'leriyle oluşturabilirsin. `/api/auth/kayit` üzerinden açılan hesaplar `misafir` rolündedir. Resepsiyon hesabıyla `/api/auth/giris` üzerinden token alınabilir.

| Yöntem | Yol | İşlem | Başarılı yanıt |
| --- | --- | --- | --- |
| GET | `/api/resepsiyon/gunluk-giris-cikis` | PostgreSQL görünümünden bugünkü giriş ve çıkışlar | `200`, liste |
| POST | `/api/resepsiyon/rezervasyonlar/{id}/check-in` | Konaklamayı başlatma | `201`, `konaklamaId` |
| POST | `/api/resepsiyon/konaklamalar/{id}/hizmetler` | Konaklamaya ek hizmet ekleme | `201`, `konaklamaHizmetiId` |
| GET | `/api/resepsiyon/konaklamalar/{id}/tutar` | Prosedür ile toplam tutar hesaplama | `200`, `odaTutari`, `hizmetTutari`, `toplam` |
| POST | `/api/resepsiyon/konaklamalar/{id}/check-out` | Ödeme kaydı ve konaklamayı kapatma | `204`, boş yanıt |

Check-in adresindeki `{id}` rezervasyon kimliğidir. Diğer üç konaklama adresinde check-in yanıtındaki `konaklamaId` kullanılır.

Check-in isteğinin gövdesi boştur. Rezervasyon onaylı, oda boş olmalıdır. PostgreSQL'in güncel tarihi rezervasyonun giriş gününe eşit veya daha ileri, çıkış gününden önce olmalıdır. Başarılı işlemde oda tetikleyiciyle `dolu` olur. Uygun olmayan veya tekrar edilen check-in `409` döndürür.

Hizmet ekleme gövdesi aşağıdaki biçimdedir. `hizmetId`, `ek_hizmet` tablosundaki kimliktir. Adet pozitif olmalıdır. Birim fiyat hizmet kaydından okunup işlem anındaki fiyat olarak saklanır.

```json
{"hizmetId": 1, "adet": 2}
```

Check-out gövdesinde ödeme türü `nakit` veya `kart` olabilir.

```json
{"odemeTuru": "kart"}
```

Check-out prosedürü tutarı hesaplar, konaklamayı kapatır, ödemeyi kaydeder, odayı `temizlikte` ve rezervasyonu `tamamlandi` yapar. İşlemler aynı transaction içinde çalışır. Başarısızlıkta değişiklikler geri alınır. Kapalı konaklamaya hizmet ekleme veya tekrar check-out `409` döndürür.

### Yönetici için oda ve oda tipi yönetimi

Bu uç noktalarda `yonetici` rolündeki hesabın JWT'sini Postman **Authorization → Bearer Token** alanına gir. Personelle ilişkilendirilmiş yönetici hesabı gerekir. İlk hesabı aşağıdaki ilk yönetici kurulumu ile oluşturabilirsin.

| Yöntem | Yol | Başarılı yanıt |
| --- | --- | --- |
| GET | `/api/yonetici/oda-tipleri` | `200`, oda tipleri listesi |
| POST | `/api/yonetici/oda-tipleri` | `201`, yeni kaydın `id` değeri |
| PUT | `/api/yonetici/oda-tipleri/{id}` | `204` |
| DELETE | `/api/yonetici/oda-tipleri/{id}` | `204` |
| GET | `/api/yonetici/odalar` | `200`, odalar listesi |
| POST | `/api/yonetici/odalar` | `201`, yeni kaydın `id` değeri |
| PUT | `/api/yonetici/odalar/{id}` | `204` |
| DELETE | `/api/yonetici/odalar/{id}` | `204` |

Oda tipi ekleme ve güncelleme için JSON gövdesi:

```json
{"ad": "Aile", "kapasite": 4, "aciklama": "Aile odası", "temelFiyat": 4500.00}
```

Oda ekleme ve güncelleme için JSON gövdesi:

```json
{"numara": "501", "kat": 5, "odaTipiId": 1, "durum": "bos"}
```

`odaTipiId` alanında mevcut bir oda tipinin kimliğini kullan. PUT isteğinde tüm zorunlu alanları gönder. Kimlik URL'den alınır. Kapasite pozitif, fiyat sıfır veya pozitif ve en fazla iki ondalık basamaklı olmalıdır. Oda durumu `bos`, `dolu`, `temizlikte` veya `bakimda` olabilir.

Eksik/geçersiz alanlar `400`, uygun olmayan rol `403`, güncellenecek veya silinecek kaydın bulunamaması `404` döndürür. Aynı oda numarası/tip adı, bulunmayan oda tipine bağlantı veya ilişkili kayıtların silinmesi `409` döndürür. Rezervasyonu olan oda ve oda/sezon fiyatı tarafından kullanılan oda tipi, PostgreSQL yabancı anahtarlarıyla korunur.

Geçici PostgreSQL üzerinde her iki kaynak için oluşturma, listeleme, güncelleme ve silme doğrulandı. Misafir erişiminin reddedilmesi, yinelenen tip adı, geçersiz oda durumu, ilişkili tipin silinememesi ve bulunmayan oda için hata yanıtı kontrol edildi.

### Yönetici için sezon fiyatı yönetimi

Bu isteklerde yönetici tokenını kullan. Adreslerin başına `http://127.0.0.1:8080` ekle.

| Yöntem | Yol | Başarılı yanıt |
| --- | --- | --- |
| GET | `/api/yonetici/sezon-fiyatlari` | `200`, oda tipi ve başlangıç tarihine göre sıralı liste |
| POST | `/api/yonetici/sezon-fiyatlari` | `201`, yeni kaydın `id` değeri |
| PUT | `/api/yonetici/sezon-fiyatlari/{id}` | `204` |
| DELETE | `/api/yonetici/sezon-fiyatlari/{id}` | `204` |

POST ve PUT için **Body → raw → JSON** seç ve şu biçimde gönder. `odaTipiId` mevcut bir oda tipinin kimliği olmalıdır. PUT isteğinde tüm alanları gönder.

```json
{
  "odaTipiId": 1,
  "baslangicTarihi": "2027-06-01",
  "bitisTarihi": "2027-09-01",
  "gecelikFiyat": 2500.00
}
```

Başlangıç günü dahil, bitiş günü hariçtir. Örnekte son fiyatlandırılan gece 31 Ağustos gecesidir. Bitiş tarihi başlangıçtan sonra olmalı, fiyat sıfır veya pozitif ve en fazla iki ondalık basamaklı olmalıdır.

Aynı oda tipindeki sezonlar çakışırsa `409` döner. Önceki sezonun bittiği gün başlayan yeni sezon kabul edilir. Çakışma PostgreSQL kısıtıyla hem ekleme hem güncellemede denetlenir. Bulunmayan oda tipi `409`, geçersiz alanlar veya tarih sırası `400`, güncellenecek/silinecek sezon bulunamazsa `404` döner.

Tutar hesaplama prosedürü güncel sezon kayıtlarını okur. Sezon fiyatı değiştirilirse sonraki tutar hesaplamaları yeni fiyatı kullanır. Sezon silinirse o tarihlerde oda tipinin temel fiyatı kullanılır. Kaydedilmiş ödeme tutarı kendi ödeme kaydında saklanır.

Geçici PostgreSQL üzerinde oluşturma, listeleme, fiyat güncelleme, silme, rol kontrolü, çakışan ekleme/güncelleme, bitiş gününde başlayan sezon, negatif fiyat, ters tarihler ve bulunmayan kayıt senaryoları doğrulandı. Başarısız güncellemede eski sezon kaydının korunduğu kontrol edildi.

### Yönetici için ek hizmet yönetimi

Bu isteklerde `yonetici` rolündeki hesabın tokenını **Authorization → Bearer Token** alanına gir. Adreslerin başına `http://127.0.0.1:8080` ekle.

| Yöntem | Yol | Başarılı yanıt |
| --- | --- | --- |
| GET | `/api/yonetici/ek-hizmetler` | `200`, hizmet listesi |
| POST | `/api/yonetici/ek-hizmetler` | `201`, yeni kaydın `id` değeri |
| PUT | `/api/yonetici/ek-hizmetler/{id}` | `204` |
| DELETE | `/api/yonetici/ek-hizmetler/{id}` | `204` |

POST ve PUT için **Body → raw → JSON** seç. PUT isteğinde iki alanı da gönder.

```json
{
  "ad": "Havaalanı transferi",
  "birimFiyat": 750.00
}
```

Hizmet adı zorunlu ve en fazla 100 karakterdir. Birim fiyat sıfır veya pozitif, en fazla 10 tam sayı ve 2 ondalık basamaklı olmalıdır. Geçersiz alanlar `400`, misafir erişimi `403`, güncellenecek/silinecek hizmet bulunamazsa `404` döner. Aynı hizmet adıyla tekrar kayıt veya konaklamalarda kullanılan hizmeti silme girişimi `409` döndürür.

Fiyat güncellemesi sonraki hizmet ekleme işlemlerinde uygulanır. Daha önce `konaklama_hizmeti` tablosuna kaydedilmiş `uygulanan_birim_fiyat` korunur. Konaklamaya hizmet eklerken hizmet listesindeki kimliği resepsiyon API'sinin `hizmetId` alanında kullan.

Geçici PostgreSQL üzerinde oluşturma, listeleme, güncelleme, silme, rol kontrolü, yinelenen ad, boş ad, negatif fiyat, fazla ondalık basamak ve bulunamayan kayıt senaryoları doğrulandı. Kullanılmış hizmetin silinemediği ve fiyat değişiminden sonra geçmiş hizmet fiyatının korunduğu kontrol edildi.

### Personel ve hesap yönetimi

Yönetici tokenı ile aşağıdaki uç noktaları kullan. Adreslerin başına `http://127.0.0.1:8080` ekle.

| Yöntem | Yol | Sonuç |
| --- | --- | --- |
| GET | `/api/yonetici/personeller` | `200`, personel listesi |
| POST | `/api/yonetici/personeller` | `201`, personel kimliği |
| PUT | `/api/yonetici/personeller/{id}` | `204`, personel güncellendi |
| DELETE | `/api/yonetici/personeller/{id}` | `204`, personel silindi |
| GET | `/api/yonetici/personeller/hesaplar` | `200`, hesap kimliği, personel kimliği, kullanıcı adı ve rol |
| PUT | `/api/yonetici/personeller/{id}/hesap` | `200`, oluşturulan veya güncellenen hesap kimliği |
| DELETE | `/api/yonetici/personeller/{id}/hesap` | `204`, giriş hesabı silindi |

Personel ekleme/güncelleme için **Body → raw → JSON** gövdesi:

```json
{
  "ad": "Deniz",
  "soyad": "Örnek",
  "gorev": "resepsiyon",
  "iseGirisTarihi": "2026-11-24"
}
```

Görev `resepsiyon`, `kat_gorevlisi` veya `yonetici` olabilir. Ad, soyad ve işe giriş tarihi zorunludur. Personel oluşturduktan sonra dönen kimliği hesap adresinde kullan.

```json
{
  "kullaniciAdi": "deniz.ornek",
  "parola": "OrnekParola2026!"
}
```

Hesap PUT isteği, hesabı oluşturur veya mevcut hesabın kullanıcı adı ve parolasını değiştirir. İki alan da zorunludur. Parola en az 8 karakter ve en fazla 72 UTF-8 baytı olmalıdır. Rol personelin görevinden alınır. Kat görevlisi için giriş rolü bulunmadığından hesap açma `409` döndürür.

Personel görevi değiştiğinde bağlı hesabın rolü aynı transaction içinde güncellenir. Hesabı olan personeli kat görevlisine değiştirmek `409` döndürür ve değişiklik geri alınır. Önce hesabı silip ardından görevi değiştirebilirsin.

Her korumalı istekte JWT'deki hesap, rol ve parola sürümü veritabanıyla kontrol edilir. Parola/kullanıcı adı/rol değiştiğinde veya hesap silindiğinde eski token `401` döndürür. Hesap listesi parola ya da parola hash'i içermez.

Geçersiz alanlar `400`, yetkisiz rol `403`, bulunamayan personel/hesap `404` döndürür. Yinelenen kullanıcı adı veya ilişkili personeli silme `409` döndürür. Hesap, konaklama veya temizlik kaydı tarafından kullanılan personel yabancı anahtarlarla korunur.

### İlk yönetici kurulumu

İlk SQL kurulumu sonrasında yönetici hesabı oluşturmak için IntelliJ çalıştırma yapılandırmasının ortam değişkenlerine aşağıdakileri ekle:

- `SPRING_PROFILES_ACTIVE=ilk-yonetici`
- `OTEL_ADMIN_USERNAME` için seçtiğin kullanıcı adı
- `OTEL_ADMIN_PASSWORD` için en az 8 karakterli seçtiğin parola
- PostgreSQL bağlantısı için mevcut `OTEL_DB_PASSWORD`

Uygulamayı başlattığında veritabanında yönetici hesabı yoksa `İlk Yönetici` personeli ve BCrypt parolalı hesabı tek transaction içinde oluşturulur. Yönetici zaten varsa kurulum işlem yapmaz. Sonrasında profil ve yönetici kurulum değişkenlerini çalıştırma yapılandırmasından kaldırıp uygulamayı normal şekilde yeniden başlat. Hesabınla `/api/auth/giris` üzerinden giriş yap, personel bilgilerini yönetim API'sinden güncelle.

Kurulum parolasını veya parola içeren IntelliJ yapılandırmasını Git'e ekleme. Son yönetici hesabını silmek veya görevini değiştirmek yönetim erişimini kaldırır. Bu durumda ilk yönetici profiliyle yeniden hesap kurulabilir.

Geçici PostgreSQL testlerinde personel ve hesap oluşturma, listeleme, güncelleme, silme, resepsiyon erişimi, ilişkili personelin korunması, rol değişikliği ve parola yenileme sonrası eski tokenın reddedilmesi doğrulandı. İlk yönetici profilinin hesabı oluşturduğu ve bu hesapla yönetici API'sine giriş yapılabildiği ayrıca kontrol edildi.

### Yönetici raporları

Postman **Authorization → Bearer Token** alanında yönetici hesabının tokenını kullan.

| Yöntem | Adres | Sonuç |
| --- | --- | --- |
| GET | `http://127.0.0.1:8080/api/yonetici/raporlar/aylik?ay=2026-11-01` | Aylık doluluk ve gelir |
| GET | `http://127.0.0.1:8080/api/yonetici/raporlar/oda-durumlari` | Tüm odaların güncel durumu ve son tamamlanan temizlik zamanı |

`ay` zorunludur ve `YYYY-MM-DD` biçiminde bir tarih alır. Girilen tarihin ait olduğu ay raporlanır. Başarılı yanıt `200`, eksik veya geçersiz tarih `400`, uygun olmayan rol `403` döndürür.

Aylık rapor `aylik_doluluk_gelir_raporu` prosedürünü çağırır ve şu alanları döndürür:

- `doluOdaGecesi` check-in yapılmış rezervasyonların ilgili aya düşen gece sayısıdır.
- `toplamOdaGecesi` mevcut oda sayısı ile ayın gün sayısının çarpımıdır.
- `dolulukYuzdesi` bu iki değerden hesaplanan yüzdedir.
- `gelir` ödeme tarihi ilgili aya düşen kayıtların toplamıdır.

Doluluk hesabı başlamış konaklamaların planlanan rezervasyon tarihlerini kullanır. Prosedürün doluluk ve gelir sorguları aynı transaction ve aynı veri görünümü üzerinden çalışır.

Oda raporu `oda_guncel_durum` görünümünden `id`, `numara`, `kat`, `odaTipi`, `durum` ve `sonTemizlikZamani` alanlarını döndürür. Tamamlanmış temizlik kaydı bulunmayan odalarda `sonTemizlikZamani` değeri `null` olur. Tarih-saat değeri saat dilimi farkını içerir.

Geçici PostgreSQL üzerinde ay sınırını geçen rezervasyonun gece sayısı, yüzde ve gelir hesabı, boş ay, geçersiz/eksik tarih, misafir erişiminin reddedilmesi, oda sayısı ve temizlik kaydı olmayan oda doğrulandı.

### API doğrulaması

Korumalı adreslerde token eksik veya geçersizse `401`, rol uygun değilse `403` döner. Geçersiz istek alanları `400`, bulunamayan konaklama veya ek hizmet `404` döndürür.

Geliştirme sırasında geçici PostgreSQL üzerinde kayıt/giriş, tekrar kayıt sırasında rollback, JWT kontrolü, rezervasyon çakışması ve sahipliği, resepsiyon rolü, check-in, ek hizmetin tutara dahil edilmesi, check-out sonrası ödeme ve oda durumu test edildi. Tekrar check-out'un ikinci ödeme oluşturmadığı ve kapalı konaklamaya hizmet eklenemediği doğrulandı.

[Postman koleksiyonunu](docs/Otel.postman_collection.json) içe aktar. Koleksiyon değişkenlerinde yerel API adresini, test hesaplarını, tarihleri ve oda kimliklerini doldur. Her rol için giriş isteği JWT'yi, oluşturma istekleri ise dönen kayıt kimliğini ilgili değişkene yazar. Rezervasyon iptali ve check-out için ayrı test rezervasyonları kullan.

İstekleri senaryo sırasına göre çalıştır. Resepsiyon akışı için önce giriş tarihi bugün olan bir rezervasyon oluştur, ardından check-in, ek hizmet, tutar ve check-out isteklerini gönder. Yönetim testinde oda ve sezon fiyatı gibi bağlı kayıtları oda tipinden önce sil. Silme ve ödeme isteklerini test verileriyle çalıştır.

Teslim kontrolünde şema boş bir PostgreSQL veritabanına kuruldu ve `database/test_islemler.sql` başarılı oldu. Aynı veritabanında 44 farklı koleksiyon isteği Newman ile çalıştırıldı. Tekrar çalıştırılan istekler dahil 48 HTTP durum doğrulaması geçti.

[Arayüz demosu](docs/otel-demo.webm) giriş ekranını, misafir rezervasyonunu, resepsiyon hizmet kaydını, konaklama geçmişini ve yönetici kayıtlarını gösterir.
