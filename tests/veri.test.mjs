// Komut verisinin tutarlılığı ve arama: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { KOMUTLAR, KATEGORI, CAGRI, DEGISKEN } from "../site/komutlar.js";
import { WINRMSIZ } from "../site/winrmsiz.js";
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
const bul = id => KOMUTLAR.find(k => k.id === id), uzak = KOMUTLAR.filter(k => (k.w || "pc") === "pc" && k.s !== "run");
test("WinRM'siz karşılıklar: hedefi belli, WinRM'e uğramaz, yer tutucuları tanımlı", () => {
  for (const id of Object.keys(WINRMSIZ)) {
    const k = bul(id);
    assert.ok(uzak.includes(k), id + ": böyle bir uzak komut yok");
    assert.notEqual(k.m, k.c, id + ": kural hiçbir şeyi değiştirmedi");
    assert.notEqual(/\$c\b/.test(k.m), /\$pc\b/.test(k.m), id + ": ya $c ya $pc");
    for (const x of k.m.split(/[|\n]/)) if (/\s-(Confirm|WhatIf)\b/.test(x)) assert.match(x, /(Remove-CimInstance|Invoke-CimMethod) /, id + ": DCOM oturumu -Confirm ve -WhatIf kabul etmez");
    for (const y of yerler(k.m)) assert.ok(DEGISKEN[y], id + " " + y);
    for (const kip of ["uzak", "liste"]) {
      const h = hazirla(k, kip, {}, true, "winrmsiz");
      assert.equal(h.yol, "winrmsiz", id);
      assert.doesNotMatch(h.metin, /Invoke-Command|PSSession|\{\{/, id);
      assert.ok(h.metin.includes(kip === "uzak" ? "PC01" : "pcler.txt"), id);
      assert.doesNotMatch(hazirla(k, kip, {}, false, "winrmsiz").metin, /\$cred/, id);
      if (kip === "uzak") assert.doesNotMatch(h.metin, /\$pc\b/, id);
    }
  }
});
test("iki ayrı tablo art arda basılmaz: ikincinin sütunları kaybolurdu", () => {
  for (const k of KOMUTLAR) for (const m of [k.c, k.u || "", k.m || ""]) {
    const tablo = m.split("\n").filter(x => /^[A-Z(].*Select-Object (?!-Last|-First \d+$)[^|]*$/.test(x)).map(x => x.split("Select-Object ").at(-1));
    assert.ok(new Set(tablo).size < 2, k.id + ": " + tablo.join(" / "));
  }
});
test("bağlantı yolu: karşılığı olmayan WinRM'de kalır, süreç yolu yalnızca tek PC'de", () => {
  const h = (id, kip, yol) => hazirla(bul(id), kip, {}, true, yol);
  assert.equal(h("sfc", "uzak", "winrmsiz").yol, "winrm");
  assert.equal(h("sfc", "uzak", "winrmsiz").metin, h("sfc", "uzak", "winrm").metin);
  assert.equal(h("sfc", "uzak", "surec").yol, "surec");
  assert.equal(h("sfc", "liste", "surec").yol, "winrm");
  assert.equal(h("disk-free", "liste", "surec").yol, "winrmsiz");
  assert.equal(h("disk-free", "yerel", "surec").sarili, false);
  assert.equal(h("time-status", "uzak", "winrmsiz").metin, "w32tm /query /computer:PC01 /status");
  assert.ok(h("time-status", "uzak", "winrmsiz").pencere);
  for (const k of uzak) assert.equal(hazirla(k, "uzak", {}, true, "surec").yol, "surec", k.id);
  // Kendi komutunun içindeki -Credential $cred'e dokunulmaz.
  const benim = { c: "Get-X -Credential $cred" };
  for (const y of ["winrm", "surec"]) assert.equal(hazirla(benim, "uzak", {}, false, y).metin.split("$cred").length, 2, y);
});
const ara = q => KOMUTLAR.map(k => [k.id, puan(dizinle(k, KAT[k.k]), sade(q).split(/\s+/))]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
test("arama beklenen komutu üste getirir", () => {
  const bekle = { "dism": /^dism/, "yazıcı kuyruk": /^spooler|printjobs/, "yazici kuyruk": /^spooler|printjobs/, "0x800f081f": /^dism|netfx3/, "mavi ekran": /^bsod/, "şifre sıfırla": /^ad-reset/, "disk dolu": /^dis[mk]|hiber|temp|clean|ost/, "güven ilişkisi": /^trust/, "seri no": /^sysinfo|serial|monitors/, "KİLİT": /^ad-/, "sfc": /^sfc/, "1603": /msi/, "mail": /outlook/, "WinRMOperationTimeout": /^yol-bul/ };
  for (const [q, r] of Object.entries(bekle)) assert.match(ara(q)[0] || "(yok)", r, q);
  assert.deepEqual(ara("qqqzzz"), []);
});

test("herkese açık dosyalarda e-posta, gerçek IP ya da domain yok", async () => {
  const kok = new URL("../site/", import.meta.url);
  for (const ad of readdirSync(kok)) {
    // Tek istisna: paylaşım kartının görseli tam adres ister. Görselin kendisi metin değil, gözle bakılır.
    const m = readFileSync(new URL(ad, kok), "utf8").replace('content="https://it.turabidenizturgut.xyz/onizleme.png"', "");
    assert.doesNotMatch(m, /[\w.]+@[\w-]+\.\w{2,}|192\.168\.\d+\.\d+|turabi/i, ad);
  }
});
test("paylaşım kartındaki komut sayısı ve görsel güncel", () => {
  const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8"), png = readFileSync(new URL("../site/onizleme.png", import.meta.url));
  for (const ad of ['name="description"', 'property="og:description"']) assert.equal(html.match(new RegExp(ad + ' content="(\\d+) '))?.[1], String(KOMUTLAR.length), ad);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
