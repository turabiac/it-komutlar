// Komut kütüphanesinin hesap bölümü. site/ dosyaları herkese açıktır ve Worker'a uğramadan verilir (wrangler.toml, site/_headers).
// Bu Worker yalnızca /hesap/* için çalışır: sahibin favorileri ve eklediği komutlar. Okuma da yazma da kilitlidir, çünkü oraya
// yazabilen biri sahibin admin olarak yapıştıracağı komutu değiştirebilir.
//
// Önde Cloudflare Access durur ve izinli e-postaya tek kullanımlık kod yollar. Bu Worker, Access'in her istekte verdiği token'ı
// (Cf-Access-Jwt-Assertion) bir kez daha doğrular: Access uygulaması silinse ya da gevşetilse bile bu bölüm kapalı kalır.
// Kapalı arızalanır: eksik ayar, doğrulanamayan ya da süresi geçmiş token, yanlış uygulama, yanlış e-posta hep 403.
// Ayarlar Worker secret'ıdır: TEAM_DOMAIN (<takım>.cloudflareaccess.com), POLICY_AUD, ALLOWED_EMAIL.

const SERTIFIKA_MS = 60 * 60 * 1000;
const EN_BUYUK = 512 * 1024;
let sertifika = { keys: null, at: 0 };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/hesap/")) return cevap("Not found", 404, "text/plain");
    if (!(await izinli(request, env))) return cevap("Forbidden", 403, "text/plain");
    if (url.pathname === "/hesap/durum") return durum(request, env, url);
    // Access girişinden dönüş: sayfaya geri yolla, sayfa hesabı kendisi yükler.
    if (url.pathname === "/hesap/giris") return new Response(null, { status: 302, headers: { ...kapali(), Location: "/?giris=1" } });
    return cevap("Not found", 404, "text/plain");
  },
};

// Tek satırlık JSON belge. rev, iki cihazın birbirinin değişikliğini ezmesini önler: eski rev ile yazma 409 alır.
async function durum(request, env, url) {
  const oku = async () => {
    const s = await env.DB.prepare("SELECT rev, veri FROM durum WHERE id = 1").first();
    return s ? { rev: s.rev, veri: JSON.parse(s.veri) } : { rev: 0, veri: { fav: [], own: [] } };
  };
  if (request.method === "GET") return json(await oku());
  if (request.method !== "PUT") return cevap("Method not allowed", 405, "text/plain");
  // Başka bir sitenin tarayıcı üzerinden yazmasını engelle.
  if (request.headers.get("Origin") !== url.origin || !(request.headers.get("Content-Type") || "").startsWith("application/json"))
    return json({ hata: "kaynak" }, 400);
  const metin = await request.text();
  if (metin.length > EN_BUYUK) return json({ hata: "buyuk" }, 413);
  let g;
  try { g = JSON.parse(metin); } catch { return json({ hata: "bicim" }, 400); }
  const veri = gecerli(g?.veri);
  if (!veri || !Number.isInteger(g.rev) || g.rev < 0) return json({ hata: "bicim" }, 400);
  const yazi = JSON.stringify(veri);
  const y = g.rev === 0
    ? await env.DB.prepare("INSERT INTO durum (id, rev, veri) VALUES (1, 1, ?1) ON CONFLICT (id) DO NOTHING").bind(yazi).run()
    : await env.DB.prepare("UPDATE durum SET rev = rev + 1, veri = ?1 WHERE id = 1 AND rev = ?2").bind(yazi, g.rev).run();
  return y.meta.changes === 1 ? json({ rev: g.rev + 1 }) : json(await oku(), 409);
}

// Yalnızca bilinen alanlar, metin olarak ve sınırlı uzunlukta saklanır.
const ALAN = { id: 60, t: 120, s: 8, k: 20, w: 8, c: 8000, d: 400, n: 400 };
function gecerli(v) {
  if (!v || !Array.isArray(v.fav) || !Array.isArray(v.own) || v.fav.length > 1000 || v.own.length > 1000) return null;
  if (!v.fav.every(x => typeof x === "string" && x.length <= 60)) return null;
  const own = [];
  for (const k of v.own) {
    if (!k || typeof k !== "object") return null;
    const y = {};
    for (const [ad, uzun] of Object.entries(ALAN)) {
      if (k[ad] == null) continue;
      if (typeof k[ad] !== "string" || k[ad].length > uzun) return null;
      y[ad] = k[ad];
    }
    if (!y.id || !y.t || !y.c) return null;
    own.push(y);
  }
  return { fav: v.fav, own };
}

const json = (g, status = 200) => cevap(JSON.stringify(g), status, "application/json; charset=utf-8");
const cevap = (g, status, tur) => new Response(g, { status, headers: { ...kapali(), "Content-Type": tur } });

function kapali() {
  return {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Strict-Transport-Security": "max-age=31536000",
  };
}

async function izinli(request, env) {
  if (!env.TEAM_DOMAIN || !env.POLICY_AUD || !env.ALLOWED_EMAIL) return false;
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return false;
  try {
    const p = await dogrula(token, env);
    return p !== null && String(p.email || "").toLowerCase() === env.ALLOWED_EMAIL.toLowerCase();
  } catch {
    return false;
  }
}

async function dogrula(token, env) {
  const parca = token.split(".");
  if (parca.length !== 3) return null;
  const bas = JSON.parse(metne(parca[0])), govde = JSON.parse(metne(parca[1]));
  if (bas.alg !== "RS256") return null;
  const anahtar = (await anahtarlar(env.TEAM_DOMAIN, false))[bas.kid] || (await anahtarlar(env.TEAM_DOMAIN, true))[bas.kid];   // anahtarlar döner: reddetmeden önce bir kez daha al
  if (!anahtar) return null;
  const imzali = new TextEncoder().encode(parca[0] + "." + parca[1]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", anahtar, bayt(parca[2]), imzali))) return null;
  const simdi = Date.now() / 1000;
  if (typeof govde.exp !== "number" || govde.exp < simdi) return null;
  if (typeof govde.nbf === "number" && govde.nbf > simdi + 60) return null;
  if (!(Array.isArray(govde.aud) ? govde.aud : [govde.aud]).includes(env.POLICY_AUD)) return null;
  return govde.iss === "https://" + env.TEAM_DOMAIN ? govde : null;
}

async function anahtarlar(takim, taze) {
  if (!taze && sertifika.keys && Date.now() - sertifika.at < SERTIFIKA_MS) return sertifika.keys;
  const y = await fetch("https://" + takim + "/cdn-cgi/access/certs");
  if (!y.ok) return sertifika.keys || {};
  const set = {};
  for (const jwk of (await y.json()).keys || [])
    set[jwk.kid] = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  sertifika = { keys: set, at: Date.now() };
  return set;
}

function bayt(p) {
  return Uint8Array.from(atob(p.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((p.length + 3) % 4)), c => c.charCodeAt(0));
}
const metne = p => new TextDecoder().decode(bayt(p));
