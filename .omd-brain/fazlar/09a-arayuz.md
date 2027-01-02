# Faz 9A · Ortak arayüz

[Yol haritası](../yol-haritasi.md) · [Referans](../tasarim/arayuz.md)

Örnek senaryoda kullanıcı giriş yapar, SQL odasını ve kanıtını açar, haftalık planına döner. Kütüphane, arama, ayarlar ve kişiselleştirme aynı kontrollerle kullanılabilmeli. Örnek verilerde 90 dakika müsaitlik, 45 dakika plan ve 30 dakika çalışma ayrı görünmeli.

## Sonuç

Uygulama ve tarayıcı kabulü tamamlandı. Faz 9’daki gerçek telefon ve canlı mikrofon kabulü açık. Faz 10 başlamadı.

- Giriş, Bugün, oda seçimi ve yeni oda formu ortak pusula, koyu lacivert yüzeyler, Figtree ve çizgi ikonları kullanıyor. Ana ekranın harita ve liste seçenekleri korundu.
- Odanın ilk bölümünde konu ve ilerleme, yanında yol haritası, tekrar, ödev ve kaynaklar var. Kütüphanedeki notlar yatay başlıklarla okunuyor. Her sütun en fazla 32 kayıt taşıyor ve uzak sütunlar görünüm alanına yaklaştıklarında yükleniyor. Oda içi gezinme ve karakter özelleştirme korundu.
- Haftalık zaman bütçesinde tüm çubukların ölçeği müsait süre. Süre bilinmiyorsa veya sıfırsa çubuk çizilmiyor. Aşım varsa yalnızca çubuk sınırlanıyor, dakika değeri korunuyor. İlk görüşme, çalışma ekleme, sabah planı ve değerlendirmeler aynı pencereyi kullanıyor.
- Hedefe bağlama, ders, sohbet, kanıt, sınav, kod alıştırmaları, not okuma, arama, bağlantı haritası, geçmiş, yedekleme, ayarlar ve karakter stüdyosunda ortak kontrol stilleri uygulandı. Stüdyo adresi mevcut oda penceresine yönlendiriyor.

## Doğrulama

- Chrome, hareket azaltma açık. Türkçe 390 × 844 ve 1440 × 900, İngilizce 320 × 900 ve 820 × 900. Her boyutta 23 kayıt alındı. Giriş, Bugün, hafta, sabah planı, haftalık değerlendirme, odalar, yeni oda, ayarlar, geçmiş, bağlantılar, harita, arama, karakter, kütüphane, not, SQL odası, ders yolu, ödev, sohbet, plana kaydetme, stüdyo yönlendirmesi, soru ve sonuç kontrol edildi.
- Yeni oda formu ve not klavyeyle açıldı. Görüşmeden haftaya dönüldü. Kapatma için Escape kullanıldı. Ölçülen form ve panel genişliklerinde beklenmedik yatay taşma veya tarayıcıda yakalanmamış JavaScript hatası görülmedi. Oda dizini ve uzun araç çubukları yatay kaydırılabilir.
- İzole sunucuda örnek SQL ve hafta verisi, yapay sohbet yanıtı ve sınav için demo verisi kullanıldı. Sınavda ilk kod çıktısı sorusu ve doğru yanıt görünümü sınandı. Her soru türü, her yazma işlemi ve her tarayıcı ayrı ayrı denenmedi.
- Derleme, tip kontrolü, lint, demo derlemesi ve 38 notluk CLI doğrulaması geçti. 497 test geçti. Windows betiği testi macOS üzerinde atlandı. Üç başlık testi geçti. Yeni testler 1.000 notun sırasını, son sütunu, haftalık süre aşımını ve bilinmeyen kapasiteyi kapsıyor.
