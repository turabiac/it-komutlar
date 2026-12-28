import { KOMUTLAR, KATEGORI, CAGRI, DEGISKEN, GENEL } from "./komutlar.js";
import { IS, HIZLI, SABLON, komuttanIs, mesaj } from "./mesaj.js";
import { dil, dilSec, T } from "./dil.js";
import { yerler, hazirla, bosAlanlar, birlestir, sade, dizinle, puan, bicimler } from "./cekirdek.js";

const $ = id => document.getElementById(id);
const KAT = Object.fromEntries(KATEGORI);
const KABUK = { ps: "PowerShell", cmd: "CMD", run: "Win+R" };
const BAS = "\uE000", SON = "\uE001";   // doldurulan değerin sınırları: ekranda altı çizilir, kopyada atılır

// Düğümleri tek yerden kurar; metin hep textContent olarak girer.
function el(ad, ozellik = {}, ...cocuk) {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(ozellik)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...cocuk.flat().filter(c => c != null && c !== false));
  return e;
}

const yerel = {
  oku(k, yoksa) { try { return JSON.parse(localStorage.getItem("komut." + k)) ?? yoksa; } catch { return yoksa; } },
  sil(k) { try { localStorage.removeItem("komut." + k); } catch { /* yok */ } },
  yaz(k, v) { try { localStorage.setItem("komut." + k, JSON.stringify(v)); } catch { /* depolama kapalıysa yalnızca hatırlamaz */ } },
};

let deger = yerel.oku("deger", {});
let kip = yerel.oku("kip", "yerel");
let kimlik = yerel.oku("kimlik", true);
const YOL = {   // uzak PC'ye gidiş yolu: [düğme, açıklama]
  winrm: ["WinRM", "Invoke-Command kullanır, port 5985. Önce bunu dene."],
  winrmsiz: ["WinRM'siz", "WinRM kapalıyken aynı işi DCOM ve Windows'un kendi uzak araçlarıyla yapar, çoğu için port 135 yeter. Karşılığı olmayan komut WinRM ile kalır ve altında yazar."],
  surec: ["WMI süreci", "Komutu uzak PC'de süreç olarak başlatır, çıktısını C$ paylaşımından okur (port 135 ve 445). Güvenlik yazılımı bunu saldırı sayabilir: önce güvenlik ekibinden onay al. Tek PC içindir."],
};
let yol = yerel.oku("yol", "winrm");
if (!YOL[yol]) yol = "winrm";
let son = yerel.oku("son", []);
// Girişsiz kullanımda favoriler ve eklenen komutlar "durum" altında, yalnızca bu tarayıcıda durur. Sahip girişinde "hesap.durum",
// sunucudakinin kopyasıdır. İkisi karışmaz: ortak bir tarayıcıda başkasının eklediği komut kendiliğinden hesaba geçmez.
if (yerel.oku("surum", 1) < 2) {   // ilk sürüm yalnızca girişle açılıyordu: oradaki kayıt hesabındır
  const eski = yerel.oku("durum", null);
  if (eski) { yerel.yaz("hesap.durum", eski); yerel.yaz("hesap", true); yerel.sil("durum"); }
  yerel.yaz("surum", 2);
}
const BOSDURUM = { fav: [], own: [] };
let hesap = yerel.oku("hesap", false);
let durum = yerel.oku(hesap ? "hesap.durum" : "durum", BOSDURUM);
let rev = null;            // sunucudaki sürüm; null: henüz okunmadı
let gorunum = "tum", secili = -1, gosterilen = [];

// ---------- Sunucuyla eşitleme (favoriler ve eklenen komutlar)
async function api(yontem, govde) {
  const y = await fetch("/hesap/durum", {
    method: yontem, redirect: "manual", cache: "no-store",
    headers: { "X-Requested-With": "XMLHttpRequest", ...(govde && { "Content-Type": "application/json" }) },
    body: govde && JSON.stringify(govde),
  });
  if (y.type === "opaqueredirect" || y.status === 401 || y.status === 403) throw new Error("oturum");
  if (!y.ok && y.status !== 409) throw new Error("sunucu");
  return { catisma: y.status === 409, ...(await y.json()) };
}

const GIRIS = "/hesap/giris";
function esitYaz(metin, ...ek) { $("esit").replaceChildren(metin, ...ek); }
const esitTamam = () => esitYaz(T("Eşitlendi") + " ", el("button", { type: "button", onclick: () => cikis() }, T("Çıkış")));
function esitHata(e) {
  if (!hesap) return esitYaz("", el("a", { href: GIRIS }, T("Sahip girişi")));
  if (e.message === "oturum") esitYaz(T("Oturum doldu") + " ", el("a", { href: GIRIS }, T("Yeniden gir")));
  else esitYaz(T("Eşitlenemedi, bu cihazda duruyor"));
}
function cikis(emin) {
  if (bekliyor() && !emin) return bildir(T("Son değişikliğin henüz eşitlenmedi. Çıkarsan kaybolur."), T("Yine de çık"), () => cikis(true));
  for (const k of ["hesap", "hesap.durum", "hesap.taban", "bekleyen"]) yerel.sil(k);
  talepYaz(talep.adim.filter(a => !a.ad));   // eklediğin komutların adı da hesabındır
  location.href = "/cdn-cgi/access/logout";
}

// Sunucuda olduğu bilinen son hâl; durum ondan farklıysa yollanmamış değişiklik var. "bekleyen" önceki sürümün işareti: o kayıtta taban bilinmez.
let taban = yerel.oku("hesap.taban", yerel.oku("bekleyen", false) ? BOSDURUM : durum), sira = Promise.resolve();
const sakla = () => { yerel.yaz("hesap.durum", durum); yerel.yaz("hesap.taban", taban); };   // ikisi hep birlikte: yarısı başka sekmenin olursa silinmemiş kayıt silinmiş sayılır
const bekliyor = () => JSON.stringify(durum) !== JSON.stringify(taban);
function al(y) {
  const sunucu = { fav: y.veri.fav || [], own: y.veri.own || [] };
  durum = birlestir(taban, durum, sunucu); taban = sunucu; rev = y.rev;
  sakla();
}
async function gonder() {   // başka cihaz araya girdiyse (çatışma) onun sürümüyle birleştirip yeniden yollar
  for (let i = 0; bekliyor(); i++) {
    if (i === 5) throw new Error("sunucu");
    const veri = durum, y = await api("PUT", { rev, veri });
    if (y.catisma) al(y); else { rev = y.rev; taban = veri; sakla(); }
  }
}

async function yukle() {
  try {
    const y = await api("GET");
    if (!hesap) {   // yeni giriş: bu tarayıcıdaki favoriler ancak sorularak hesaba geçer
      const misafir = durum;
      hesap = true; yerel.yaz("hesap", true); taban = durum;
      const yeniFav = misafir.fav.filter(x => !(y.veri.fav || []).includes(x)), yeniOwn = misafir.own.filter(m => !(y.veri.own || []).some(o => o.id === m.id));
      const n = yeniFav.length + yeniOwn.length;
      if (n) bildir(T("Girişten önce bu tarayıcıda {0} kayıt vardı.", n), T("Hesabıma ekle"), () => degistir(d => {
        d.fav = [...new Set([...d.fav, ...yeniFav])];
        d.own = [...yeniOwn, ...d.own.filter(o => !yeniOwn.some(m => m.id === o.id))];
      }));
    }
    al(y);
    await gonder();
    esitTamam();
    ciz();
  } catch (e) { esitHata(e); }
}

// Değişikliği hemen gösterir, sonra kaydeder.
function degistir(uygula) {
  durum = structuredClone(durum);
  uygula(durum);
  if (hesap) sakla(); else yerel.yaz("durum", durum);
  ciz();
  if (hesap) sira = sira.then(async () => {
    if (rev === null) return yukle();
    esitYaz(T("Kaydediliyor…"));
    try {
      await gonder();
      esitTamam();
      ciz();
    } catch (e) { esitHata(e); }
  });
}

// ---------- Komutlar ve arama
const dizin = new Map(KOMUTLAR.map(k => [k.id, dizinle(k, KAT[k.k])]));
const tumu = () => [...durum.own, ...KOMUTLAR];
const bul = id => durum.own.find(k => k.id === id) || KOMUTLAR.find(k => k.id === id);

function secilenler() {
  const kelimeler = sade($("ara").value).split(/\s+/).filter(Boolean);
  const kabuk = $("kabuk").value;
  let liste, baslik;
  if (kelimeler.length) {
    baslik = T("Sonuçlar");
    liste = tumu().map((k, i) => [k, puan(dizin.get(k.id) || dizinle(k, KAT[k.k]), kelimeler), i])
      .filter(x => x[1]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]);
  } else if (gorunum === "favoriler") { baslik = T("Favoriler"); liste = durum.fav.map(bul).filter(Boolean); }
  else if (gorunum === "son") { baslik = T("Son kopyalananlar"); liste = son.map(bul).filter(Boolean); }
  else if (gorunum === "benim") { baslik = T("Eklediklerim"); liste = durum.own; }
  else if (gorunum.startsWith("cagri-")) {
    const c = CAGRI.find(c => "cagri-" + c[0] === gorunum);
    baslik = c[1]; liste = c[2].map(bul).filter(Boolean);
  } else if (KAT[gorunum]) { baslik = KAT[gorunum]; liste = tumu().filter(k => k.k === gorunum); }
  else { baslik = T("Bütün komutlar"); liste = tumu(); }
  if (kabuk) liste = liste.filter(k => (k.s || "ps") === kabuk);
  return { baslik, liste, kelimeler };
}

// ---------- Kod görünümü
const isaretli = () => new Proxy({}, { get: (_, ad) => DEGISKEN[ad] ? BAS + (deger[ad]?.trim() || DEGISKEN[ad][1]) + SON : undefined });
const RENK = /('(?:[^'])*'|"(?:[^"])*")|(\$[\w:]+)|((?<=[\s(])-[A-Za-z]\w*)|(\b[A-Z][A-Za-z]+-[A-Z]\w+)/g;

function parcala(metin, sinif, hedef) {
  metin.split(BAS).forEach((p, i) => {
    const [ic, dis] = i && p.includes(SON) ? p.split(SON) : [null, p];
    if (ic !== null) hedef.append(el("mark", { class: sinif }, ic));
    if (dis) hedef.append(sinif ? el("span", { class: sinif }, dis) : dis);
  });
}
function renklendir(kod, metin, kabuk) {
  kod.replaceChildren();
  if (kabuk !== "ps") return parcala(metin, null, kod);
  let i = 0;
  for (const m of metin.matchAll(RENK)) {
    parcala(metin.slice(i, m.index), null, kod);
    parcala(m[0], m[1] ? "t-s" : m[2] ? "t-v" : m[3] ? "t-p" : "t-c", kod);
    i = m.index + m[0].length;
  }
  parcala(metin.slice(i), null, kod);
}
const temiz = metin => metin.replaceAll(BAS, "").replaceAll(SON, "");

async function kopyala(metin, dugme, kaynak) {
  const ad = dugme.dataset.ad ??= dugme.textContent;
  try {
    await navigator.clipboard.writeText(metin);
    dugme.textContent = T("Kopyalandı"); dugme.classList.add("tamam");
    setTimeout(() => { dugme.textContent = ad; dugme.classList.remove("tamam"); }, 1400);
    return true;
  } catch {
    const a = getSelection(); a.removeAllRanges();
    const r = document.createRange(); r.selectNodeContents(kaynak); a.addRange(r);
    bildir(T("Tarayıcı panoya izin vermedi. Metin seçildi, Ctrl+C ile kopyala."));
    return false;
  }
}
function kullanildi(k) {
  son = [k.id, ...son.filter(x => x !== k.id)].slice(0, 20);
  yerel.yaz("son", son);
  menuCiz();
  // Kendi komutunun işi bilinmez, adıyla yazılır. Bilgi okuyan hazır komutlar mesaja girmez.
  adimEkle(...(durum.own.some(o => o.id === k.id) ? [{ is: k.id, ad: k.t }] : komuttanIs(k.id).map(is => ({ is, s: null }))));
}

function kutu(k) {
  const kod = el("code"), ad = el("span", { class: "ad" }), uyari = el("p", { class: "yol-not" });
  const dugme = el("button", { type: "button" }, T("Kopyala"));
  const yollar = el("div", { class: "yollar", role: "group", "aria-label": T("Bağlantı yolu") }, Object.entries(YOL).map(([y, [baslik]]) =>
    el("button", { type: "button", "data-yol": y, onclick: () => yolSec(y, kap) }, T(baslik))));
  const kap = el("div", { class: "kutu" }, yollar, el("pre", {}, ad, kod), dugme, uyari);
  let metin = "";
  kap.yenile = () => {
    const h = hazirla(k, kip, isaretli(), kimlik, yol);
    metin = temiz(h.metin);
    kap.className = "kutu " + h.kabuk;
    ad.textContent = KABUK[h.kabuk] + (h.port ? ", port " + h.port : "");
    dugme.setAttribute("aria-label", T("Kopyala: {0}", k.t));
    yollar.hidden = !h.sarili;
    for (const d of yollar.children) {
      const y = d.dataset.yol;
      d.setAttribute("aria-pressed", String(h.yol === y));
      d.disabled = y !== "winrm" && hazirla(k, kip, {}, kimlik, y).yol !== y;
    }
    uyari.textContent = !h.sarili ? "" : h.yol !== yol && h.yol === "winrm" ? T(kip === "uzak" ? "WinRM'siz karşılığı yok. WinRM kapalıysa yalnızca WMI süreci kalıyor." : "Bu komutun WinRM'siz karşılığı yok, WinRM ile duruyor.")
      : h.yol === "surec" ? T("Önce güvenlik ekibinden onay al: güvenlik yazılımı bunu saldırı sayabilir.")
      : h.pencere ? T("Kimliği pencereden alır: PowerShell'i admin hesabınla aç.") : "";
    renklendir(kod, h.metin, h.kabuk);
  };
  dugme.addEventListener("click", () => {
    const bos = k.y === 2 ? bosAlanlar(k, kip, deger, kimlik, yol) : [];
    if (bos.length) {
      if (bos.some(ad => GENEL.includes(ad))) $("alanlar").open = true;
      (kap.parentElement.querySelector(`.yer input[data-ad="${bos.find(ad => !GENEL.includes(ad))}"]`) || $("genel").querySelector(`input[data-ad="${bos[0]}"]`)).focus();
      return bildir(T("Kopyalanmadı. Önce doldur: {0}", bos.map(ad => DEGISKEN[ad][0]).join(", ")));
    }
    kopyala(metin, dugme, kod);
    if (!k.sabit) kullanildi(k);
  });
  kap.yenile();
  return kap;
}

// Seçim bütün komutlara uygulanır. Üstteki kutuların boyu değişse de tıklanan kart ekranda yerinde kalır.
function yolSec(y, kap) {
  const once = kap?.getBoundingClientRect().top;
  yol = y; yerel.yaz("yol", yol);
  kipCiz();
  for (const x of document.querySelectorAll(".kutu")) x.yenile?.();
  if (kap) scrollBy(0, kap.getBoundingClientRect().top - once);
}

// Aranan kelimeyi başlık ve açıklamada işaretler. sade() harf sayısını değiştirdiğinde (ör. İ) işaretlemeden bırakır.
function vurgula(metin, kelimeler) {
  const s = [...metin].map(h => sade(h)).join("");
  if (!kelimeler.length || s.length !== metin.length) return [metin];
  const parca = []; let i = 0;
  while (i < metin.length) {
    let en = null;
    for (const w of kelimeler.flatMap(bicimler)) {
      const j = w.length > 1 ? s.indexOf(w, i) : -1;
      if (j >= 0 && (!en || j < en[0])) en = [j, w.length];
    }
    if (!en) break;
    parca.push(metin.slice(i, en[0]), el("mark", {}, metin.slice(en[0], en[0] + en[1])));
    i = en[0] + en[1];
  }
  parca.push(metin.slice(i));
  return parca.filter(p => p !== "");
}

function kart(k, sirano, kelimeler) {
  const nerede = k.w || "pc", uzakta = kip !== "yerel", fav = durum.fav.includes(k.id), benim = durum.own.includes(k);
  const yer = [...new Set(yerler(k.c + (k.u || "")))].filter(y => DEGISKEN[y] && !GENEL.includes(y));
  return el("article", { "data-id": k.id },
    el("header", {},
      el("h3", {}, sirano ? el("span", {}, sirano + ". ") : null, ...vurgula(k.t, kelimeler)),
      benim && el("button", { type: "button", onclick: () => formAc(k) }, T("Düzenle")),
      el("button", { type: "button", "aria-pressed": String(fav), "aria-label": T("Favori: {0}", k.t), onclick: () => degistir(d => {
        d.fav = d.fav.includes(k.id) ? d.fav.filter(x => x !== k.id) : [...d.fav, k.id];
      }) }, (fav ? "★ " : "☆ ") + T("Favori"))),
    k.k !== "kisayol" && el("ul", { class: "etiket" },
      uzakta && nerede === "kul" && k.s !== "run" ? el("li", { class: "hayir" }, T("Uzaktan çalışmaz, PC başında çalıştır")) : null,
      nerede === "ben" && el("li", {}, T("Kendi sunucundan")),
      nerede === "kul" && !uzakta && el("li", {}, T("PC başında")),
      k.a && el("li", {}, T("Yönetici")),
      k.y === 1 && el("li", { class: "y1" }, T("Değişiklik yapar")),
      k.y === 2 && el("li", { class: "y2" }, T("Dikkat")),
      k.b && el("li", { class: "y1" }, T("Yeniden başlatma ister"))),
    k.d && el("p", { class: "acik" }, ...vurgula(k.d, kelimeler)),
    kutu(k),
    yer.length > 0 && el("div", { class: "yer" }, yer.map(alan)),
    k.n && el("p", { class: "not" }, el("b", {}, T(k.y === 2 ? "Dikkat:" : "Not:") + " "), ...vurgula(k.n, kelimeler)));
}

function alan(ad) {
  return el("label", {}, DEGISKEN[ad][0], Object.assign(el("input", {
    "data-ad": ad, placeholder: DEGISKEN[ad][1], autocomplete: "off", spellcheck: "false", maxlength: "260",
    oninput: e => {
      deger = { ...deger, [ad]: e.target.value };
      yerel.yaz("deger", deger);
      for (const i of document.querySelectorAll(`input[data-ad="${ad}"]`)) if (i !== e.target) i.value = e.target.value;
      for (const x of document.querySelectorAll(".kutu")) x.yenile?.();
    },
  }), { value: deger[ad] || "" }));
}

// ---------- Çizim
function menuCiz() {
  const say = kat => tumu().filter(k => k.k === kat).length;
  const bag = (id, ad, n) => el("a", { href: "#" + id, "aria-current": gorunum === id && !$("ara").value ? "page" : null }, ad, el("span", {}, String(n)));
  $("menu").replaceChildren(
    bag("tum", T("Bütün komutlar"), tumu().length), bag("favoriler", T("Favoriler"), durum.fav.filter(bul).length),
    bag("son", T("Son kopyalananlar"), son.filter(bul).length), bag("benim", T("Eklediklerim"), durum.own.length),
    el("hr"), ...KATEGORI.map(([id, ad]) => bag(id, ad, say(id))));
}

const BOS = {
  favoriler: "Henüz favori yok. Bir komutun sağ üstündeki yıldıza basınca burada toplanır. Liste bu tarayıcıda durur.",
  son: "Kopyaladığın komutlar burada birikir. Bu liste yalnızca bu tarayıcıda durur.",
  benim: "Kendi komutlarını buraya ekleyebilirsin. Aramada ve kategorisinde diğerleriyle birlikte çıkar. Yalnızca sen görürsün.",
};

function ciz() {
  const { baslik, liste, kelimeler } = secilenler();
  gosterilen = liste;
  const adimli = gorunum.startsWith("cagri-") && !kelimeler.length;
  $("baslik").replaceChildren(baslik, el("small", {}, T(adimli ? "{0} adım, sırayla" : "{0} komut", liste.length)));
  $("cagrilar").hidden = kelimeler.length > 0 || !(gorunum === "tum" || adimli);
  $("cagri-liste").replaceChildren(...CAGRI.map(c => el("a", { href: "#cagri-" + c[0], "aria-current": gorunum === "cagri-" + c[0] ? "page" : null }, c[1])));
  $("liste").className = liste.length && liste.every(k => k.k === "kisayol") ? "kisa" : "";
  $("liste").replaceChildren(...liste.map((k, i) => kart(k, adimli ? i + 1 : 0, kelimeler)));
  if (!liste.length)
    $("liste").append(el("div", { class: "bos" }, el("p", {}, T(kelimeler.length ? "Bu aramayla eşleşen komut yok. Daha az kelimeyle dene ya da kendi komutunu ekle." : (gorunum === "favoriler" && hesap ? "Henüz favori yok. Bir komutun sağ üstündeki yıldıza basınca burada toplanır ve giriş yaptığın her cihazda görünür." : BOS[gorunum]) || "Bu kabukta komut yok.")),
      kelimeler.length || gorunum === "benim" ? el("button", { type: "button", onclick: () => formAc() }, T("Komut ekle")) : null));
  secili = -1;
  if (kelimeler.length && liste.length) sec(0, false);
  menuCiz();
}

function sec(i, kaydir = true) {
  const k = $("liste").querySelectorAll("article");
  k[secili]?.classList.remove("secili");
  secili = Math.max(0, Math.min(i, k.length - 1));
  k[secili]?.classList.add("secili");
  if (kaydir) k[secili]?.scrollIntoView({ block: "nearest" });
}

function kipCiz() {
  $("kimlik").hidden = kip === "yerel";
  $("kip-" + kip).checked = true;
  $("kimlik-var").checked = kimlik;
  $("yol-" + yol).checked = true;
  $("yol-acik").textContent = T(YOL[yol][1]);
}

let zaman;
function bildir(metin, dugme, is) {
  clearTimeout(zaman);
  $("bildirim").replaceChildren(metin, ...(dugme ? [el("button", { type: "button", onclick: () => { $("bildirim").replaceChildren(); is(); } }, dugme)] : []));
  zaman = setTimeout(() => $("bildirim").replaceChildren(), dugme ? 9000 : 5000);
}

// ---------- Talep notu: kopyalanan komutlardan kapanış mesajı. Yalnızca bu tarayıcıda durur.
let talep = yerel.oku("talep", { adim: [], zaman: 0 });
const SAKLA = dil === "tr" ? "sablon" : "sablon." + dil;   // her dilin selamı ayrı
let sablon = { ...SABLON, ...yerel.oku(SAKLA, {}) };
const dar = matchMedia("(max-width:1199px)");

function talepYaz(adim) {
  talep = { adim, zaman: Date.now() };
  yerel.yaz("talep", talep);
  talepCiz();
}
function adimEkle(...yeni) {
  const eksik = yeni.filter(y => !talep.adim.some(a => y.metin ? a.metin === y.metin : a.is === y.is));
  if (!eksik.length) return;
  talepYaz([...talep.adim, ...eksik]);
  $("adimlar").lastElementChild.scrollIntoView({ block: "nearest" });
}
function talepYeni() {
  const eski = talep.adim;
  talepYaz([]);
  bildir(T("Talep notu temizlendi."), T("Geri al"), () => talepYaz([...eski, ...talep.adim]));
}
function talepCiz() {
  const odak = document.activeElement?.dataset?.odak, { adim } = talep;
  const dugme = (ad, k, o) => el("button", { type: "button", "data-odak": k, ...o }, ad);
  $("adimlar").replaceChildren(...adim.map((a, n) => {
    const ad = a.metin || a.ad || IS.get(a.is)?.ad || a.is, sonuc = IS.get(a.is)?.sonuc || [], kim = a.is || a.metin;
    return el("li", {},
      el("div", {}, el("span", {}, ad), dugme(T("Çıkar"), kim + "/sil", { "aria-label": T("Çıkar: {0}", ad), onclick: () => talepYaz(talep.adim.filter((_, i) => i !== n)) })),
      sonuc.length > 0 && el("div", { class: "sonuc", role: "group", "aria-label": T("{0} sonucu", ad) }, sonuc.map(([s], i) =>
        dugme(s, kim + "/" + i, { "aria-pressed": String(a.s === i), onclick: () => talepYaz(talep.adim.map((x, j) => j === n ? { ...x, s: x.s === i ? null : i } : x)) }))));
  }));
  $("hizli").replaceChildren(...HIZLI.filter(id => !adim.some(a => a.is === id)).map(id => dugme("+ " + IS.get(id).ad, "+" + id, { onclick: () => adimEkle({ is: id, s: null }) })));
  const eksik = adim.filter(a => IS.get(a.is)?.sonuc.length && a.s == null).length;
  $("talep-bos").hidden = adim.length > 0;
  $("talep-yeni").hidden = $("mesaj-bol").hidden = !adim.length;
  $("talep-eksik").textContent = eksik ? T("{0} adımın sonucunu seçmedin. Mesajda yalnızca yapıldığı yazıyor.", eksik) : "";
  $("mesaj").textContent = adim.length ? mesaj(adim, sablon) : "";
  $("talep-ac").textContent = adim.length ? T("Talep notu ({0})", adim.length) : T("Talep notu");
  if (odak) (document.querySelector(`[data-odak="${CSS.escape(odak)}"]`) || $("adim-ad")).focus({ preventScroll: true });
}
function talepAc(ac) {
  $("talep").classList.toggle("acik", ac);
  $("talep-ac").setAttribute("aria-expanded", String(ac));
  if (dar.matches) $(ac ? "talep-bas" : "talep-ac").focus();
}
$("talep-ac").addEventListener("click", () => talepAc(true));
$("talep-kapat").addEventListener("click", () => talepAc(false));
$("talep").addEventListener("keydown", e => { if (e.key === "Escape" && dar.matches) talepAc(false); });
$("talep-yeni").addEventListener("click", talepYeni);
$("adim-ekle").addEventListener("submit", e => {
  e.preventDefault();
  const metin = $("adim-ad").value.trim(), hazir = [...IS].find(([, i]) => sade(i.ad) === sade(metin));
  if (metin) adimEkle(hazir ? { is: hazir[0], s: null } : { metin });
  $("adim-ad").value = "";
});
$("mesaj-kopyala").addEventListener("click", async e => {
  if (await kopyala($("mesaj").textContent, e.target, $("mesaj"))) bildir(T("Mesaj kopyalandı."), T("Yeni talep"), talepYeni);
});
for (const k of ["giris", "bitis"]) $("s-" + k).addEventListener("input", e => { sablon = { ...sablon, [k]: e.target.value }; yerel.yaz(SAKLA, sablon); talepCiz(); });
const sablonDoldur = () => { for (const k of ["giris", "bitis"]) $("s-" + k).value = sablon[k]; };
$("s-sifir").addEventListener("click", () => { sablon = { ...SABLON }; yerel.sil(SAKLA); sablonDoldur(); talepCiz(); });

// ---------- Kendi komutun
let duzenlenen = null;
const doluMu = alan => alan.setCustomValidity(alan.value.trim() ? "" : T("Boş bırakılamaz."));   // yalnız boşluk yazılırsa sunucu bütün kaydı reddeder
for (const id of ["f-t", "f-c"]) $(id).addEventListener("input", e => doluMu(e.target));
function formAc(k) {
  duzenlenen = k?.id || null;
  $("form-bas").textContent = T(k ? "Komutu düzenle" : "Komut ekle");
  $("f-t").value = k?.t || $("ara").value; $("f-s").value = k?.s || "ps"; $("f-k").value = k?.k || (KAT[gorunum] ? gorunum : "onarim");
  $("f-w").value = k?.w || "pc"; $("f-c").value = k?.c || ""; $("f-d").value = k?.d || ""; $("f-n").value = k?.n || "";
  doluMu($("f-t")); doluMu($("f-c"));
  $("f-sil").hidden = !k;
  $("form").showModal();
}
$("form-ic").addEventListener("submit", () => {
  const id = duzenlenen || "own-" + crypto.randomUUID().slice(0, 13);
  const yeni = { id, t: $("f-t").value.trim(), s: $("f-s").value, k: $("f-k").value, w: $("f-w").value, c: $("f-c").value.replace(/\r\n/g, "\n").trim(), d: $("f-d").value.trim(), n: $("f-n").value.trim() };
  degistir(d => { d.own = d.own.some(k => k.id === id) ? d.own.map(k => k.id === id ? yeni : k) : [yeni, ...d.own]; });
  bildir(T("Kaydedildi: {0}", yeni.t));
});
$("f-vaz").addEventListener("click", () => $("form").close());
$("f-sil").addEventListener("click", () => {
  const eski = bul(duzenlenen), favdi = durum.fav.includes(eski.id);
  $("form").close();
  degistir(d => { d.own = d.own.filter(k => k.id !== eski.id); d.fav = d.fav.filter(x => x !== eski.id); });
  bildir(T("Silindi: {0}", eski.t), T("Geri al"), () => degistir(d => { d.own = [eski, ...d.own.filter(k => k.id !== eski.id)]; if (favdi) d.fav = [...d.fav, eski.id]; }));
});
$("ekle").addEventListener("click", () => formAc());
for (const d of document.querySelectorAll("[data-dil]")) {
  d.setAttribute("aria-pressed", String(d.dataset.dil === dil));
  d.addEventListener("click", () => dilSec(d.dataset.dil));
}

// ---------- Olaylar
$("ara").addEventListener("input", () => { ciz(); scrollTo(0, 0); });
$("kabuk").addEventListener("change", ciz);
for (const r of document.querySelectorAll("input[name=kip]")) r.addEventListener("change", () => { kip = r.value; yerel.yaz("kip", kip); kipCiz(); ciz(); });
for (const r of document.querySelectorAll("input[name=yol]")) r.addEventListener("change", () => yolSec(r.value));
$("kimlik-var").addEventListener("change", e => { kimlik = e.target.checked; yerel.yaz("kimlik", kimlik); ciz(); });

$("ara").addEventListener("keydown", e => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sec(secili + (e.key === "ArrowDown" ? 1 : -1)); }
  else if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); $("liste").querySelectorAll("article")[secili]?.querySelector(".kutu>button").click(); }
  else if (e.key === "Escape" && $("ara").value) { e.preventDefault(); $("ara").value = ""; ciz(); }
});
addEventListener("keydown", e => {
  if ($("form").open) return;
  const yaziyor = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if ((e.key === "/" && !yaziyor) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); $("ara").focus(); $("ara").select(); }
});

function rota() {
  const h = decodeURIComponent(location.hash.slice(1));
  gorunum = h && (KAT[h] || ["tum", "favoriler", "son", "benim"].includes(h) || CAGRI.some(c => "cagri-" + c[0] === h)) ? h : "tum";
  $("ara").value = "";
  ciz();
}
addEventListener("hashchange", () => { rota(); scrollTo(0, 0); });
// Aynı bağlantıya ikinci tıklama hashchange üretmez; arama açıkken kategoriye dönmek için.
$("menu").addEventListener("click", e => { if (e.target.closest("a") && $("ara").value) setTimeout(rota); });

$("genel").append(...GENEL.map(alan));
$("f-k").append(...KATEGORI.map(([id, ad]) => el("option", { value: id }, ad)));
$("kimlik-kod").append(kutu({ id: "cred", sabit: true, w: "ben", t: T("Admin kimliği"), c: KOMUTLAR.find(k => k.id === "cred").c }));
if (matchMedia("(max-width:640px)").matches) $("alanlar").open = false;
$("isler").append(...[...IS.values()].map(i => el("option", { value: i.ad })));
sablonDoldur();
talepCiz();
kipCiz();
rota();
if (talep.adim.length && Date.now() - talep.zaman > 8 * 3600e3) bildir(T("Talep notunda önceden kalan adımlar var."), T("Temizle"), talepYeni);
// Hesaba yalnızca giriş yapılmışsa sorulur: ziyaretçinin tarayıcısı /hesap/* adresine hiç istek yollamaz.
const donus = new URLSearchParams(location.search).has("giris");
if (donus) history.replaceState(null, "", location.pathname + location.hash);
if (hesap || donus) sira = sira.then(yukle); else esitHata(new Error("misafir"));
