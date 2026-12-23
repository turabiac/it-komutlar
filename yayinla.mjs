// Yayın: npm run yayinla. Önce testler, sonra yükleme, en son kilit denetimi. Kilit açıksa 1 ile çıkar ve bağırır.
import { spawnSync } from "node:child_process";

const SITE = "https://it.turabidenizturgut.xyz";
const GIRIS = ".cloudflareaccess.com/cdn-cgi/access/login/";
const calistir = komut => { if (spawnSync(komut, { stdio: "inherit", shell: true }).status !== 0) { console.error("Durdu: " + komut); process.exit(1); } };

async function kilit() {
  let access = true;
  for (const yol of ["/", "/komutlar.js", "/api/durum"]) {
    let y;
    try { y = await fetch(SITE + yol, { redirect: "manual" }); } catch (e) { console.error(`${yol}: ulaşılamadı (${e.cause?.code || e.message})`); return null; }
    const giris = y.status >= 300 && y.status < 400 && (y.headers.get("location") || "").includes(GIRIS);
    console.log(`${yol}: ${y.status} ${giris ? "Access girişine yönlendiriyor" : ""}`);
    if (!giris && y.status !== 403) { console.error("KİLİT AÇIK: " + SITE + yol + " girişsiz cevap verdi. Hemen kapat: npx wrangler delete"); process.exit(1); }
    access &&= giris;
  }
  return access;
}

if (process.argv[2] !== "denetle") {
  calistir("npm test");
  calistir("npx wrangler deploy");
}
const access = await kilit();
if (access === null) process.exitCode = 1;
else console.log(access ? "Kilitli: Access önde, Worker arkada." : "Kapalı (Worker 403 veriyor) ama Access önde değil: siteye sen de giremezsin.");
