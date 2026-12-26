-- otel_db üzerinde dosyanın tamamını tek bağlantıda çalıştır.
BEGIN;

-- 1. Geçici oda, personel ve bugün başlayan bir gecelik rezervasyon.
INSERT INTO public.oda (id, numara, kat, oda_tipi_id)
OVERRIDING SYSTEM VALUE
VALUES (-901, 'DEMO-901', 1, (SELECT id FROM public.oda_tipi WHERE ad = 'Standart'));
INSERT INTO public.personel (id, ad, soyad, gorev, ise_giris_tarihi)
OVERRIDING SYSTEM VALUE VALUES (-901, 'Demo', 'Personel', 'resepsiyon', CURRENT_DATE);
INSERT INTO public.rezervasyon (id, misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum)
OVERRIDING SYSTEM VALUE
VALUES (-901, (SELECT min(id) FROM public.misafir), -901, CURRENT_DATE, CURRENT_DATE + 1, 1, 'onayli');

-- 2. Aynı oda, aynı gece. Beklenen hata SQLSTATE 23P01.
DO $$
BEGIN
    INSERT INTO public.rezervasyon (id, misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum)
    OVERRIDING SYSTEM VALUE
    SELECT -902, misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum
    FROM public.rezervasyon WHERE id = -901;
    RAISE EXCEPTION 'Cakisma engellenmedi';
EXCEPTION WHEN exclusion_violation THEN
    RAISE NOTICE '23P01: %', SQLERRM;
END $$;
SELECT count(*) AS rezervasyon_sayisi FROM public.rezervasyon WHERE oda_id = -901;

-- 3. Görünümler ve check-in tetikleyicisi.
SELECT * FROM public.bugunku_giris_cikis WHERE rezervasyon_id = -901;
SELECT durum FROM public.oda_guncel_durum WHERE id = -901;
INSERT INTO public.konaklama (id, rezervasyon_id, giris_personel_id)
OVERRIDING SYSTEM VALUE VALUES (-901, -901, -901);
SELECT durum FROM public.oda_guncel_durum WHERE id = -901;
CALL public.konaklama_tutarini_hesapla(-901, NULL, NULL, NULL);

-- 4. Ödeme CHECK hatası. EXCEPTION bloğu başarısız çağrıyı geri alır.
DO $$
BEGIN
    CALL public.konaklamayi_kapat(-901, -901, 'gecersiz');
    RAISE EXCEPTION 'Gecersiz odeme kabul edildi';
EXCEPTION WHEN check_violation THEN
    RAISE NOTICE '23514: %', SQLERRM;
END $$;
SELECT k.cikis_zamani, o.durum AS oda, r.durum AS rezervasyon,
       (SELECT count(*) FROM public.odeme WHERE konaklama_id = k.id) AS odeme_sayisi
FROM public.konaklama k JOIN public.rezervasyon r ON r.id = k.rezervasyon_id
JOIN public.oda o ON o.id = r.oda_id WHERE k.id = -901;

-- 5. Başarılı çıkış ve işlem geçmişi.
CALL public.konaklamayi_kapat(-901, -901, 'kart');
SELECT k.cikis_zamani, o.durum AS oda, r.durum AS rezervasyon, p.tutar
FROM public.konaklama k JOIN public.rezervasyon r ON r.id = k.rezervasyon_id
JOIN public.oda o ON o.id = r.oda_id JOIN public.odeme p ON p.konaklama_id = k.id
WHERE k.id = -901;
SELECT tablo_adi, islem, eski_veri->>'durum' AS eski, yeni_veri->>'durum' AS yeni
FROM public.islem_log
WHERE (tablo_adi = 'rezervasyon' AND kayit_id = -901)
   OR (tablo_adi = 'odeme' AND yeni_veri->>'konaklama_id' = '-901')
ORDER BY id;

-- 6. Gösterim kayıtlarını temizle.
ROLLBACK;
SELECT count(*) AS kalan_demo_odasi FROM public.oda WHERE id = -901;
