// Komut verisinin tutarlılığı ve arama: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { KOMUTLAR, KATEGORI, CAGRI, DEGISKEN } from "../site/komutlar.js";
import { WINRMSIZ } from "../site/winrmsiz.js";
import { yerler, hazirla, bosAlanlar, birlestir, sade, dizinle, puan } from "../site/cekirdek.js";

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
      if (/New-PSDrive/.test(h.metin)) assert.match(h.metin, /-Root "\\\\(PC01|\$pc)\\(C\$|\$\('C:\\Users'\.Replace\(':', '\$'\)\))" /, id);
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
test("açık işi kapatan ya da PC'yi yeniden başlatan komut bunu söyler", () => {
  for (const k of KOMUTLAR.filter(k => /Restart-Computer|-Restart\b|setup\.exe \/auto|shutdown \/r|-Name (OUTLOOK|ms-teams) |taskkill (?!.*explorer)|^logoff/.test(k.c)))
    assert.match([k.t, k.d, k.n].join(" "), /yeniden baş|kapatır|kaybolur/i, k.id);
});
test("C:\\Temp'e yazan komut klasörü önce oluşturur", () => {
  const yazar = /(-LogPath |folder=|--file-name |\/h |Associations:|\/LOG:|\/output |epl System |Export-Csv '?|-Path '?)C:\\Temp|'C:\\Temp\\' (-FromSession|.*-ToSession)|'C:\\Temp\\[^']*' '?C:\\Temp\\/;
  const acar = /mkdir C:\\Temp 2>nul &|New-Item C:\\Temp -ItemType Directory -Force/;
  for (const k of KOMUTLAR) for (const c of [k.c, k.u, k.m]) if (c && yazar.test(c)) assert.ok(c.search(acar) >= 0 && c.search(acar) < c.search(yazar), k.id);
});
test("bağlanamayan paylaşım başka klasöre kopyalatmaz", () => {   // H: gibi tek harf ağ sürücüsü olabilir
  const c = bul("adminshare").c;
  assert.match(c, /^if \(New-PSDrive -Name \w{2,} /);
  assert.doesNotMatch(c, /\b[A-Z]:\\(?!Temp)|'[ABD-Z]:/);
});
test("bekleme isteyen komut tek yapıştırmada bitmez, süren görev silinmez", () => {
  assert.match(bul("pktmon").c, /start .* & pause & pktmon stop & /);
  for (const c of [bul("bulk-system-clean").c, bul("bulk-system-clean").m]) assert.match(c, /if \(\$gorev\.LastTaskResult -ne 267009\) \{[^}]*Unregister/);
});
test("boş alan: yazılmayan yer tutucular söylenir", () => {
  const k = bul("logoff");
  assert.deepEqual(bosAlanlar(k, "uzak", {}, true, "winrm").sort(), ["OTURUM", "PC"]);
  assert.deepEqual(bosAlanlar(k, "uzak", { PC: "PC07", OTURUM: " " }, true, "winrmsiz"), ["OTURUM"]);
  assert.deepEqual(bosAlanlar(k, "yerel", { OTURUM: "3" }), []);
  assert.deepEqual(bosAlanlar(k, "liste", { OTURUM: "3" }, true, "winrm"), ["LISTE"]);
});
test("eşitleme: iki cihazın değişikliği birleşir, silinen geri gelmez", () => {
  const k = (id, t = id) => ({ id, t }), d = (own, fav = []) => ({ own, fav }), adlar = x => x.own.map(o => o.t).sort();
  const taban = d([k("a"), k("b")], ["x", "y"]);
  assert.deepEqual(birlestir(taban, taban, d([k("b")], ["y"])), d([k("b")], ["y"]));                         // yalnız orada değişti
  assert.deepEqual(birlestir(taban, d([k("b")], ["y", "z"]), taban), d([k("b")], ["y", "z"]));               // yalnız burada değişti
  assert.deepEqual(adlar(birlestir(taban, d([k("yeni"), k("a"), k("b", "b2")]), d([k("oteki"), k("b")]))), ["b2", "oteki", "yeni"]);
  const iki = birlestir(taban, d([k("a", "burada"), k("b")]), d([k("a", "orada"), k("b")]));                 // aynı komut iki yerde düzenlendi
  assert.deepEqual(adlar(iki), ["b", "burada", "orada"]);
  assert.equal(new Set(iki.own.map(o => o.id)).size, 3);
  assert.deepEqual(adlar(birlestir(taban, d([k("b")]), d([k("a", "orada"), k("b")]))), ["b", "orada"]);      // burada silindi, orada düzenlendi
  assert.deepEqual(adlar(birlestir(taban, d([k("a", "burada"), k("b")]), d([k("b")]))), ["b", "burada"]);    // tersi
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
