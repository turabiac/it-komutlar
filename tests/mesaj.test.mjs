// Talep mesajı: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { KOMUTLAR } from "../site/komutlar.js";
import { ISLER, IS, HIZLI, komuttanIs, aciklama, mesaj } from "../site/mesaj.js";

// Mesajda yeri olmayan komutlar: bağlantı kurma, bilgi okuma, hazırlık. Yeni komut ya bir işe bağlanır ya da buraya yazılır.
const MESAJSIZ = new Set(`dism-wiminfo sfc-log reagentc restore-points reboot-pending wu-packages portuser wifi-export
  yol-bul winrm-dcom netonly cred wsman winrm-port enter icm session copyto copyfrom adminshare doublehop cim rdp shadow msra compmgmt msg winrm-status enable-psr wol
  bulk-ou bulk-sweep bulk-icm bulk-sessions bulk-copy bulk-system-clean ad-pc ad-stale rsat local-admins cmdkey gpresult gpresult-remote
  time-status quser profiles profile-del profile-old profilelist logon-history netuse apps app-find winget-upgrade appx-list features netver assoc ost-size office-ver shadows hash
  sysinfo serial driver-list driver-export ram monitors tpm svc-stopped tasks-failed evtx errcode bl-status bl-key-local bl-backup bl-suspend defender defender-hits laps`.split(/\s+/));
const sec = (id, ad) => ({ is: id, s: ad ? IS.get(id).sonuc.findIndex(x => x[0] === ad) : null });

test("her komut ya bir işe bağlı ya da bilerek mesajsız", () => {
  const ids = new Set(KOMUTLAR.map(k => k.id));
  for (const k of KOMUTLAR.filter(k => k.k !== "kisayol")) assert.notEqual(komuttanIs(k.id).length > 0, MESAJSIZ.has(k.id), k.id);
  for (const [id, , , , komut] of ISLER) for (const k of komut) assert.ok(ids.has(k), id + ": " + k);
  assert.equal(IS.size, ISLER.length);
  for (const h of HIZLI) assert.ok(IS.has(h), h);
});
test("bütün cümle parçaları -mış ile biter", () => {
  for (const [id, , notr, sonuc] of ISLER) for (const c of [notr, ...sonuc.map(s => s[1])]) for (const p of c.split(", ")) assert.match(p, /m[ıiuü]ş$/, id + ": " + p);
});
test("bakan ya da deneyen komut, yapılmış iş cümlesi yazmaz", () => {
  const YAPAN = new Set(["klist", "run-rstrui", "run-mdsched", "outlook-profile"]);   // biletleri siler; ötekilerde işi açılan pencere yapar
  for (const [id, , notr, , komut] of ISLER) for (const k of KOMUTLAR.filter(k => komut.includes(k.id) && k.k !== "kisayol" && !YAPAN.has(k.id) && (!k.y || /-WhatIf/.test(k.c))))
    assert.match(notr, /(kontrol edil|incelen|araştırıl|taran|dene[mn])/, id + ": " + k.id);
});
test("örnek mesaj", () => {
  assert.equal(aciklama([sec("bios"), sec("sfc", "Sorun yok")]), "BIOS güncellemesi yapılmış, sistem dosyaları taranmış ve herhangi bir bozulma bulunmamıştır.");
  assert.match(mesaj([sec("bios")]), /^Merhabalar,\n\nBIOS güncellemesi yapılmıştır\.\n\nİyi çalışmalar dilerim\.\n\nAçmış olduğunuz /);
});
test("sonuç seçilmediyse bulgu yazılmaz", () => {
  assert.equal(aciklama([sec("sfc")]), "Sistem dosyaları taranmıştır.");
  for (const [id, , , sonuc] of ISLER) if (sonuc.length) assert.doesNotMatch(aciklama([{ is: id, s: null }]), /bulunmamış|giderildi|sorunsuz|görülmemiş/, id);
});
test("sonucu seçilmemiş kontrol, sonraki adımın bulgusunu üstlenmez", () => {
  assert.equal(aciklama([sec("dism"), sec("sfc", "Sorun yok")]), "Windows sistem imajı kontrol edilmiştir. Sistem dosyaları taranmış ve herhangi bir bozulma bulunmamıştır.");
  assert.equal(aciklama([sec("performans"), sec("bios"), sec("ag", "Sorun yok")]), "Bilgisayarın performansı kontrol edilmiş ve BIOS güncellemesi yapılmıştır. Ağ bağlantısı kontrol edilmiş ve herhangi bir sorun görülmemiştir.");
});
test("aynı bulgu bir kez söylenir, farklı bulgu karışmaz", () => {
  assert.equal(aciklama([sec("dism", "Sorun yok"), sec("sfc", "Sorun yok")]), "Windows sistem imajı kontrol edilmiş, sistem dosyaları taranmış ve herhangi bir bozulma bulunmamıştır.");
  assert.equal(aciklama([sec("dism", "Sorun yok"), sec("sfc", "Onarıldı")]), "Windows sistem imajı kontrol edilmiş, herhangi bir bozulma bulunmamış, sistem dosyaları taranmış ve bulunan bozuk dosyalar onarılmıştır.");
});
test("ünlü uyumu, uzun liste ve elle yazılan cümle", () => {
  assert.equal(aciklama([sec("kuyruk", "Düzeldi")]), "Yazdırma kuyruğu temizlenmiş ve sorunsuz çıktı alındığı görülmüştür.");
  assert.equal(aciklama([sec("kurulum")]), "Talep edilen program kurulmuştur.");
  assert.equal(aciklama([sec("servis")]), "İlgili servis yeniden başlatılmıştır.");
  assert.equal(aciklama([sec("bios"), sec("surucu"), sec("yeniden"), sec("sfc", "Sorun yok")]), "BIOS güncellemesi yapılmış, sürücü güncellemesi yapılmış ve bilgisayar yeniden başlatılmıştır. Sistem dosyaları taranmış ve herhangi bir bozulma bulunmamıştır.");
  assert.equal(aciklama([sec("bios"), { metin: "Yedek parça siparişi verildi." }, { metin: "ekran değiştirilmiş" }]), "BIOS güncellemesi yapılmıştır. Yedek parça siparişi verildi. Ekran değiştirilmiştir.");
  assert.equal(aciklama([{ is: "own-1", ad: "ERP önbellek temizliği" }]), "ERP önbellek temizliği işlemi uygulanmıştır.");
  assert.equal(aciklama([]), "");
});
