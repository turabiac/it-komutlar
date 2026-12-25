// İngilizce sürüm: eksik çeviri, içeride kalan Türkçe ve cümleler. Yeni komut ya da metin en.js'e de yazılmalı.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KOMUTLAR, KATEGORI, CAGRI, DEGISKEN } from "../site/komutlar.js";
import { ISLER, IS, aciklama, mesaj } from "../site/mesaj.js";
import { hazirla, dizinle, puan, sade } from "../site/cekirdek.js";
import { KOMUT, KAT, CAGRILAR, ALAN, KOD, NOT, ARAYUZ, uygula } from "../site/en.js";

const tr = structuredClone({ KOMUTLAR, KATEGORI, CAGRI, ISLER, ALAN: DEGISKEN });
uygula();
const TURKCE = /[çğıöşüÇĞİÖŞÜ]/;
const ayni = (a, b, ne) => assert.deepEqual([...a].sort(), [...b].sort(), ne);

test("her komutun ve alanın çevirisi var, fazlası yok", () => {
  ayni(Object.keys(KOMUT), tr.KOMUTLAR.map(k => k.id), "komut");
  ayni(Object.keys(KAT), tr.KATEGORI.map(k => k[0]), "kategori");
  ayni(Object.keys(CAGRILAR), tr.CAGRI.map(k => k[0]), "çağrı");
  ayni(Object.keys(ALAN), Object.keys(tr.ALAN), "alan");
  ayni(Object.keys(NOT), tr.ISLER.map(i => i[0]), "iş");
  tr.KOMUTLAR.forEach((k, i) => { for (const a of ["d", "n"]) assert.equal(!!KOMUTLAR[i][a], !!k[a], k.id + "." + a); });
});
test("içeride Türkçe kalmadı", () => {
  for (const k of KOMUTLAR) for (const a of ["t", "d", "n", "c", "u", "m"]) assert.doesNotMatch(k[a] || "", TURKCE, k.id + "." + a);
  for (const x of [...Object.values(KAT), ...Object.values(CAGRILAR), ...Object.values(ALAN).flat(), ...Object.values(NOT).flat(3), ...Object.values(ARAYUZ)]) assert.doesNotMatch(x, TURKCE, x);
  const kod = tr.KOMUTLAR.map(k => k.c + "\n" + (k.u || "") + "\n" + (k.m || "")).join("\n");
  for (const [a] of KOD) assert.ok(kod.includes(a), "kullanılmayan karşılık: " + a);
});
test("çeviri komutun kendisini değiştirmez", () => {
  // Türkçe adlar iki tarafta da silinince geriye kalan aynı olmalı.
  const sil = (m, i) => KOD.reduce((s, x) => s.split(x[i]).join("\u0001"), m).replace(/\s+/g, "");
  let degisen = 0;
  tr.KOMUTLAR.forEach((k, i) => { if (k.c === KOMUTLAR[i].c) return; degisen++; assert.equal(k.c.split("\n").length, KOMUTLAR[i].c.split("\n").length, k.id); assert.equal((sil(k.c, 0).match(/[|{}()]/g) || []).join(""), (KOMUTLAR[i].c.match(/[|{}()]/g) || []).join(""), k.id); });
  assert.ok(degisen > 30);
  assert.equal(hazirla(KOMUTLAR.find(k => k.id === "sfc"), "liste", {}).metin, "Invoke-Command -ComputerName (Get-Content 'C:\\Temp\\pcs.txt') -Credential $cred -ThrottleLimit 32 -ScriptBlock { sfc /scannow }");
});
test("arayüzdeki her metnin çevirisi var", () => {
  const app = readFileSync(new URL("../site/app.js", import.meta.url), "utf8"), html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
  const duz = app.split("\n").map(s => s.replace(/(^|\s)\/\/.*$/, "").replace(/\/\*.*?\*\//g, "")).join("\n");
  const metin = [...duz.matchAll(/"([^"\n]*)"|`([^`]*)`/g)].map(m => m[1] ?? m[2]).filter(x => TURKCE.test(x) || /^(Dikkat|Not|Favori|Sil|Kopyala|Temizle|Eklediklerim|Komut ekle)\b/.test(x));
  const sabit = [...html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").matchAll(/>([^<]+)</g)].map(m => m[1]).concat([...html.matchAll(/(?:placeholder|aria-label)="([^"]+)"/g)].map(m => m[1])).map(x => x.trim().replace(/\s+/g, " ")).filter(Boolean);
  const dokunma = ["/", "PowerShell", "WinRM", "CMD", "Win+R", ",", "$cred", "-Credential $cred", "EN", "TR", "English", "Türkçe", "Dil / Language", "{{PC}}", "{{KULLANICI}}", "{{DOMAIN}}", "{{SUNUCU}}"];
  for (const x of [...metin, ...sabit.filter(x => !dokunma.includes(x))]) assert.ok(ARAYUZ[x], "çevirisi yok: " + x);
  for (const x of Object.keys(ARAYUZ)) assert.ok(metin.includes(x) || sabit.includes(x) || app.includes(`"${x}"`), "kullanılmayan: " + x);
});
test("talep mesajı İngilizce kurulur, sonuçların sırası aynı kalır", () => {
  tr.ISLER.forEach((x, i) => {
    assert.equal(ISLER[i][3].length, x[3].length, x[0]);
    x[3].forEach((s, j) => assert.equal(ISLER[i][3][j][1].split(", ").length, s[1].split(", ").length, x[0] + "/" + s[0]));
    assert.equal(ISLER[i][2].split(", ").length, 1, x[0]);
  });
  const sec = (id, ad) => ({ is: id, s: ad ? IS.get(id).sonuc.findIndex(x => x[0] === ad) : null });
  assert.equal(aciklama([sec("bios"), sec("sfc", "No problem")]), "The BIOS was updated, the system files were scanned and no corruption was found.");
  assert.equal(aciklama([sec("dism"), sec("sfc", "No problem")]), "The Windows image was checked. The system files were scanned and no corruption was found.");
  assert.equal(aciklama([sec("dism", "No problem"), sec("sfc", "No problem")]), "The Windows image was checked, the system files were scanned and no corruption was found.");
  assert.equal(aciklama([sec("ipdns", "Fixed"), { metin: "it will be watched for a week" }, { is: "own-1", ad: "ERP reset" }]), "The IP and DNS settings were renewed and the connection now works without problems. It will be watched for a week. \"ERP reset\" was run.");
  assert.match(mesaj([sec("bios")]), /^Hello,\n\nThe BIOS was updated\.\n\nBest regards\./);
});
test("İngilizce arama", () => {
  const ara = q => KOMUTLAR.map(k => [k.id, puan(dizinle(k, KAT[k.k]), sade(q).split(/\s+/))]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const bekle = { "print queue": /^spooler|printjobs/, "blue screen": /^bsod/, "reset password": /^ad-reset/, "disk full": /^dis[mk]|hiber|temp|clean/, "TRUST": /^trust/, "serial number": /^sysinfo|serial|monitors/, "locked": /^ad-/, "corrupt": /dism|sfc|profile|pst/, "outlook not opening": /^outlook/, "0x800f081f": /^dism|netfx3/ };
  for (const [q, r] of Object.entries(bekle)) assert.match(ara(q)[0] || "(none)", r, q);
  for (const id of ["uptime", "cpu-now", "disk-health"]) assert.ok(ara("slow").includes(id), id);
});
