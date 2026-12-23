// Saf işlevler: yer tutucu doldurma, uzak PC sarmalama, arama. Sayfa da testler de bunu kullanır.
import { DEGISKEN } from "./komutlar.js";

export const YER = /\{\{([A-Z0-9]+)\}\}/g;

export const yerler = metin => [...new Set([...metin.matchAll(YER)].map(m => m[1]))];

export const doldur = (metin, deger) => metin.replace(YER, (_, ad) => deger[ad] || DEGISKEN[ad]?.[1] || ad);

// kip: "yerel" | "uzak" | "liste". Dönüş: { kabuk, metin, sarili }
export function hazirla(k, kip, deger, kimlik = true) {
  const kabuk = k.s || "ps", nerede = k.w || "pc";
  if (kip === "yerel" || nerede !== "pc" || kabuk === "run")
    return { kabuk, metin: doldur(k.c, deger), sarili: false };
  const govde = doldur(k.u || k.c, deger);
  const hedef = doldur(kip === "liste" ? "(Get-Content '{{LISTE}}')" : "{{PC}}", deger);
  const bas = `Invoke-Command -ComputerName ${hedef}${kimlik ? " -Credential $cred" : ""}${kip === "liste" ? " -ThrottleLimit 32" : ""} -ScriptBlock {`;
  const metin = govde.includes("\n") || govde.length > 90
    ? `${bas}\n${govde.split("\n").map(s => "  " + s).join("\n")}\n}`
    : `${bas} ${govde} }`;
  return { kabuk: "ps", metin, sarili: true };
}

// "Yazıcı" ile "yazici" aynı bulunur.
export const sade = s => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");

export function dizinle(k, kategori) {
  return { t: sade(k.t), c: sade(k.c), e: sade(k.e || ""), d: sade([k.d, k.n, kategori].filter(Boolean).join(" ")) };
}

// Ünsüz yumuşaması: "kuyruk" yazınca "kuyruğunu", "hesap" yazınca "hesabın" da bulunur.
const YUMUSAK = { k: "g", p: "b", t: "d" };
export const bicimler = w => w.length > 3 && YUMUSAK[w.at(-1)] ? [w, w.slice(0, -1) + YUMUSAK[w.at(-1)]] : [w];

// Her kelime bir yerde geçmeli. Başlık en ağır, sonra etiket, komut, açıklama. 0: eşleşmedi.
export function puan(x, kelimeler) {
  let toplam = 0;
  for (const w of kelimeler) {
    const p = Math.max(...bicimler(w).map(b => tek(x, b)));
    if (!p) return 0;
    toplam += p;
  }
  return toplam;
}

function tek(x, w) {
  const i = x.t.indexOf(w);
  return Math.max(i < 0 ? 0 : i === 0 || x.t[i - 1] === " " ? 12 : 7,
    (" " + x.e).includes(" " + w) ? 9 : x.e.includes(w) ? 4 : 0, x.c.startsWith(w) ? 10 : x.c.includes(w) ? 5 : 0, x.d.includes(w) ? 2 : 0);
}
