// Sayfanın dili. Türkçe metin kaynaktır; İngilizce seçilince en.js yüklenir ve verinin üstüne yazılır.
// ?lang=en ya da ?lang=tr bağlantısı dili seçer, seçim bu tarayıcıda kalır.
const YER = "komut.dil";
const oku = () => { try { return JSON.parse(localStorage.getItem(YER)); } catch { return null; } };
const yaz = d => { try { localStorage.setItem(YER, JSON.stringify(d)); } catch { /* depolama kapalıysa yalnızca hatırlamaz */ } };

const adres = new URL(location.href), istenen = adres.searchParams.get("lang");
if (istenen !== null) {
  adres.searchParams.delete("lang");
  history.replaceState(null, "", adres.pathname + adres.search + adres.hash);
}
let secilen = ["tr", "en"].includes(istenen) ? istenen : oku() === "en" ? "en" : "tr", metinler = null;
if (istenen === secilen) yaz(secilen);
if (secilen === "en") {
  try {
    const en = await import("./en.js");
    en.uygula();
    metinler = en.ARAYUZ;
  } catch { secilen = "tr"; }   // dosya inmediyse sayfa Türkçe çalışır
}
export const dil = secilen;
export const T = (metin, ...deger) => (metinler?.[metin] ?? metin).replace(/\{(\d)\}/g, (_, i) => deger[i]);

export function dilSec(d) {
  if (d === dil) return;
  yaz(d);
  location.reload();
}

// index.html'deki sabit metinler
if (metinler) {
  const cevir = m => { const a = m.trim().replace(/\s+/g, " "); return metinler[a] ? m.replace(m.trim(), () => metinler[a]) : m; };
  document.documentElement.lang = "en";
  document.title = cevir(document.title);
  const gez = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (gez.nextNode()) gez.currentNode.data = cevir(gez.currentNode.data);
  for (const ad of ["placeholder", "aria-label"]) for (const e of document.querySelectorAll(`[${ad}]`)) e.setAttribute(ad, cevir(e.getAttribute(ad)));
}
