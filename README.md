# IT komut kütüphanesi

https://it.turabidenizturgut.xyz: service desk için aranabilir CMD / PowerShell komutları. Yalnızca sahibine açık.

| Dosya | İş |
|---|---|
| `site/komutlar.js` | Bütün komutlar, kategoriler ve "sık gelen çağrılar". Komut eklemek için burası (alanlar dosyanın başında). |
| `site/cekirdek.js` | Yer tutucuları doldurma, Invoke-Command ile sarmalama, arama. |
| `site/app.js`, `style.css` | Arayüz. |
| `worker.js` | Access token'ını ikinci kez doğrular, dosyaları ve `/api/durum`'u verir. |
| `schema.sql` | D1 tablosu: favoriler ve sayfadan eklenen komutlar (tek satır JSON). |

## Komutlar

    npm run yayinla                 # test + yükleme + kilit denetimi
    node yayinla.mjs denetle        # yalnızca kilit denetimi
    node tests/yerel.mjs            # http://localhost:8788, sahte giriş ve boş veritabanı
    node tests/dok.mjs dok.json; powershell -File tests/powershell.ps1 dok.json   # PowerShell sözdizimi ve parametreler

## Kilit

1. Cloudflare Access uygulaması: yalnızca sahibin e-postası, tek kullanımlık kod.
2. Worker, Access'in imzalı token'ını yeniden doğrular (imza, süre, uygulama, takım, e-posta). Eksik ayarda bile 403 verir.
   Ayarlar Worker secret'ıdır: `TEAM_DOMAIN`, `POLICY_AUD`, `ALLOWED_EMAIL`.

workers.dev ve önizleme adresleri kapalı. wrangler girişi bu PC'deki diğer projelerle ortak: `wrangler logout` yapma.
