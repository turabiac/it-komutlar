# IT komut kütüphanesi

[English](README.md)

https://it.turabidenizturgut.xyz: service desk için aranabilir CMD / PowerShell komutları. Herkese açık; sahibin favorileri ve eklediği komutlar girişle gelir.

| Dosya | İş |
|---|---|
| `site/komutlar.js` | Bütün komutlar, kategoriler ve "sık gelen çağrılar". Komut eklemek için burası (alanlar dosyanın başında). |
| `site/cekirdek.js` | Yer tutucuları doldurma, seçilen bağlantı yoluyla sarmalama (WinRM, WinRM'siz, WMI süreci), arama. |
| `site/winrmsiz.js` | WinRM cevap vermeyen PC için karşılıklar (DCOM oturumu ya da aracın kendi uzak parametresi). Karşılığı olmayan komut WinRM ile kalır. |
| `site/mesaj.js` | Talep notu: hangi komut hangi iş, işin sonuç düğmeleri ve kapanış mesajının cümleleri. Yeni komut ya bir işe bağlanır ya da `tests/mesaj.test.mjs` içindeki `MESAJSIZ` listesine yazılır. |
| `site/dil.js`, `site/en.js` | EN/TR düğmesi ve İngilizce metinler. Türkçe kaynaktır; yeni komutun ya da metnin karşılığı `en.js`'e yazılmazsa test hata verir. `?lang=en` bağlantısı İngilizce açar. |
| `site/app.js`, `style.css` | Arayüz. |
| `site/_headers` | Açık dosyaların güvenlik başlıkları (CSP, noindex). |
| `worker.js` | Yalnızca `/hesap/*`: Access token'ını ikinci kez doğrular, `/hesap/durum`'u verir. |
| `schema.sql` | D1 tablosu: favoriler ve sayfadan eklenen komutlar (tek satır JSON). |

## Komutlar

    npm run yayinla                 # test + yükleme + kilit denetimi
    node yayinla.mjs denetle        # yalnızca kilit denetimi
    node tests/yerel.mjs            # http://localhost:8788, Access taklidi ve boş veritabanı
    node tests/dok.mjs dok.json [en]; powershell -File tests/powershell.ps1 dok.json   # PowerShell sözdizimi ve parametreler

## Kilit

Kilitli olan yalnızca `/hesap/*`. Açık bırakma: oraya yazabilen biri, sahibin admin olarak yapıştıracağı komutu değiştirebilir.

1. Cloudflare Access uygulaması "IT komutlar", yol `hesap`: yalnızca sahibin e-postası, tek kullanımlık kod.
2. Worker, Access'in imzalı token'ını yeniden doğrular (imza, süre, uygulama, takım, e-posta). Eksik ayarda bile 403 verir.
   Ayarlar Worker secret'ıdır: `TEAM_DOMAIN`, `POLICY_AUD`, `ALLOWED_EMAIL`.

Üstteki alanlara yazılan PC, kullanıcı ve domain adları ile talep notu hiçbir yere gönderilmez, yalnızca tarayıcının localStorage'ında durur.
`site/` altındaki dosyalara gerçek sunucu, domain ya da kişi adı yazma: o dosyalar herkese açık.

workers.dev ve önizleme adresleri kapalı. wrangler girişi bu PC'deki diğer projelerle ortak: `wrangler logout` yapma.

## Lisans

[MIT](LICENSE)
