// Komut verisinin tutarlılığı ve arama: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { KOMUTLAR, KATEGORI, CAGRI, DEGISKEN } from "../site/komutlar.js";
import { yerler, hazirla, sade, dizinle, puan } from "../site/cekirdek.js";

const KAT = Object.fromEntries(KATEGORI);
test("kimlikler tek, kategoriler ve yer tutucular tanımlı", () => {
  assert.equal(new Set(KOMUTLAR.map(k => k.id)).size, KOMUTLAR.length);
  for (const k of KOMUTLAR) {
    assert.ok(KAT[k.k], k.id);
    assert.ok(k.t && k.c && (k.d || k.k === "kisayol"), k.id);
    assert.ok([undefined, "pc", "ben", "kul"].includes(k.w) && [undefined, "ps", "cmd", "run"].includes(k.s), k.id);
    for (const y of yerler(k.c + (k.u || ""))) assert.ok(DEGISKEN[y], k.id + " " + y);
  }
  for (const [, ad, ids] of CAGRI) for (const id of ids) assert.ok(KOMUTLAR.some(k => k.id === id), ad + ": " + id);
});
test("cmd'ye özgü yazım uzak kipte PowerShell'e sızmaz", () => {
  for (const k of KOMUTLAR.filter(k => (k.w || "pc") === "pc" && k.s === "cmd")) assert.doesNotMatch(hazirla(k, "uzak", {}).metin, /%\w+%| & |&&/, k.id);
});
const ara = q => KOMUTLAR.map(k => [k.id, puan(dizinle(k, KAT[k.k]), sade(q).split(/\s+/))]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
test("arama beklenen komutu üste getirir", () => {
  const bekle = { "dism": /^dism/, "yazıcı kuyruk": /^spooler|printjobs/, "yazici kuyruk": /^spooler|printjobs/, "0x800f081f": /^dism|netfx3/, "mavi ekran": /^bsod/, "şifre sıfırla": /^ad-reset/, "disk dolu": /^dis[mk]|hiber|temp|clean|ost/, "güven ilişkisi": /^trust/, "seri no": /^sysinfo|serial|monitors/, "KİLİT": /^ad-/, "sfc": /^sfc/, "1603": /msi/, "mail": /outlook/ };
  for (const [q, r] of Object.entries(bekle)) assert.match(ara(q)[0] || "(yok)", r, q);
  assert.deepEqual(ara("qqqzzz"), []);
});

test("herkese açık dosyalarda e-posta, gerçek IP ya da domain yok", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const kok = new URL("../site/", import.meta.url);
  for (const ad of readdirSync(kok)) {
    const m = readFileSync(new URL(ad, kok), "utf8");
    assert.doesNotMatch(m, /[\w.]+@[\w-]+\.\w{2,}|192\.168\.\d+\.\d+|turabi/i, ad);
  }
});
