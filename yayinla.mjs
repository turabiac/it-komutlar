// Yayın: npm run yayinla. Önce testler, sonra yükleme, en son denetim: sayfalar açık, /hesap kilitli olmalı.
// Hesap bölümü girişsiz cevap verirse 1 ile çıkar ve bağırır. Yalnızca denetim: node yayinla.mjs denetle
import { spawnSync } from "node:child_process";

const SITE = "https://it.turabidenizturgut.xyz";
const GIRIS = ".cloudflareaccess.com/cdn-cgi/access/login/";
const calistir = komut => { if (spawnSync(komut, { stdio: "inherit", shell: true }).status !== 0) { console.error("Durdu: " + komut); process.exit(1); } };

async function denetle() {
  let tamam = true;
  const iste = (yol, o) => fetch(SITE + yol, { redirect: "manual", ...o });
  for (const [yontem, yol] of [["GET", "/hesap/durum"], ["GET", "/hesap/giris"], ["PUT", "/hesap/durum"]]) {
    const y = await iste(yol, { method: yontem, ...(yontem === "PUT" && { headers: { "Content-Type": "application/json", Origin: SITE }, body: '{"rev":0,"veri":{"fav":[],"own":[]}}' }) });
    const giris = y.status >= 300 && y.status < 400 && (y.headers.get("location") || "").includes(GIRIS);
    console.log(`${yontem} ${yol}: ${y.status} ${giris ? "Access girişine yönlendiriyor" : ""}`);
    if (!giris && ![401, 403].includes(y.status)) { console.error("KİLİT AÇIK: " + yol + " girişsiz cevap verdi. Hemen kapat: npx wrangler delete"); process.exit(1); }
    if (!giris && y.status === 403) { console.error("Access önde değil, yalnızca Worker koruyor: Cloudflare'de 'IT komutlar' uygulamasına bak."); tamam = false; }
  }
  for (const yol of ["/", "/komutlar.js", "/onizleme.png"]) {
    const y = await iste(yol), csp = y.headers.get("content-security-policy") || "";
    console.log(`GET ${yol}: ${y.status} ${y.status === 200 ? "herkese açık" : ""}`);
    if (y.status !== 200 || !csp.includes("default-src 'none'")) { console.error(y.status === 200 ? "Güvenlik başlıkları eksik (site/_headers)" : "Sayfa ziyaretçiye açılmıyor"); tamam = false; }
  }
  return tamam;
}

if (process.argv[2] !== "denetle") {
  calistir("npm test");
  calistir("npx wrangler deploy");
}
try {
  if (await denetle()) console.log("Tamam: sayfalar açık, hesap bölümü kilitli.");
  else process.exitCode = 1;
} catch (e) { console.error(`Ulaşılamadı: ${e.cause?.code || e.message}`); process.exitCode = 1; }
