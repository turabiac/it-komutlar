// Saf işlevler: yer tutucu doldurma, uzak PC sarmalama, arama. Sayfa da testler de bunu kullanır.
import { DEGISKEN } from "./komutlar.js";

export const YER = /\{\{([A-Z0-9]+)\}\}/g;

export const yerler = metin => [...new Set([...metin.matchAll(YER)].map(m => m[1]))];

export const doldur = (metin, deger) => metin.replace(YER, (_, ad) => deger[ad] || DEGISKEN[ad]?.[1] || ad);

// Komuta giren ama doldurulmamış alanlar. "Dikkat" komutu bunlar doluncaya kadar kopyalanmaz: örnek değer (2, excel, C:\Users) her PC'de gerçektir.
export function bosAlanlar(k, kip, deger, kimlik, yol) {
  const bos = new Set();
  hazirla(k, kip, new Proxy({}, { get: (_, ad) => { if (DEGISKEN[ad] && !deger[ad]?.trim()) bos.add(ad); } }), kimlik, yol);
  return [...bos];
}

const KIMLIK = " -Credential $cred";
const oturum = (hedef, kim) => `New-CimSession -ComputerName ${hedef}${kim} -SessionOption (New-CimSessionOption -Protocol Dcom)`;
const girinti = (metin, n = 2) => metin.split("\n").map(s => " ".repeat(n) + s).join("\n");

// kip: "yerel" | "uzak" | "liste". yol: "winrm" | "winrmsiz" (k.m) | "surec" (yalnızca tek PC).
// Dönüş: { kabuk, metin, sarili } ve sarılıysa gerçekten kullanılan yol, port, pencere (kimliği pencereden alan araç).
export function hazirla(k, kip, deger, kimlik = true, yol = "winrm") {
  const kabuk = k.s || "ps", nerede = k.w || "pc";
  if (kip === "yerel" || nerede !== "pc" || kabuk === "run")
    return { kabuk, metin: doldur(k.c, deger), sarili: false };
  const ham = k.u || k.c, liste = kip === "liste", kim = kimlik ? KIMLIK : "", hedef = liste ? "(Get-Content '{{LISTE}}')" : "{{PC}}";
  const don = (metin, ek) => ({ kabuk: "ps", metin: doldur(metin, deger), sarili: true, ...ek });
  if (yol === "surec" && !liste && !/^'@/m.test(ham)) return don(surec(ham, kim), { yol, port: "135 + 445" });
  if (yol !== "winrm" && k.m) {
    const pencere = !/\$cred|\$c\b/.test(k.m);
    return don(winrmsiz(k.m.replaceAll(KIMLIK, kim), liste, oturum(hedef, kim)), { yol: "winrmsiz", pencere, port: pencere ? null : k.m.includes("New-PSDrive") ? "445" : "135" });
  }
  const dolu = doldur(ham, deger), bas = `Invoke-Command -ComputerName ${hedef}${kim}${liste ? " -ThrottleLimit 32" : ""} -ScriptBlock {`;
  return don(dolu.includes("\n") || dolu.length > 90 ? `${bas}\n${girinti(ham)}\n}` : `${bas} ${ham} }`, { yol: "winrm", port: "5985" });
}

// Oturum açılamazsa gövde hiç çalışmaz: eski bir $c ile yanlış PC'ye gidilmez.
function winrmsiz(m, liste, ac) {
  if (/\$c\b/.test(m))
    return `${liste ? `foreach ($c in ${ac}) {\n  "--- $($c.ComputerName)"` : `if ($c = ${ac}) {`}\n${girinti(m)}\n  Remove-CimSession $c\n}`;
  return liste ? `foreach ($pc in Get-Content '{{LISTE}}') {\n  "--- $pc"\n${girinti(m)}\n}` : m.replace(/\$pc\b/g, "{{PC}}");
}

// Betik ve çıktı C:\Windows\Temp'te durur: C:\Temp'teki dosyayı sıradan kullanıcı değiştirebilir, buradakini değiştiremez.
function surec(govde, kim) {
  return `if ($c = ${oturum("{{PC}}", kim)}) {
  if (New-PSDrive -Name U -PSProvider FileSystem -Root "\\\\{{PC}}\\C$"${kim}) {
    $n = "it-$(Get-Random)"
    Set-Content "U:\\Windows\\Temp\\$n.ps1" -Encoding Unicode -Value @'
${govde}
'@
    $p = Invoke-CimMethod -CimSession $c -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command \`"& 'C:\\Windows\\Temp\\$n.ps1' *> 'C:\\Windows\\Temp\\$n.txt'\`"" }
    "ReturnValue: $($p.ReturnValue)"
    while ($p.ProcessId -and (Get-CimInstance Win32_Process -Filter "ProcessId=$($p.ProcessId)" -CimSession $c)) { Start-Sleep -Seconds 2 }
    Get-Content "U:\\Windows\\Temp\\$n.txt"
    Remove-Item "U:\\Windows\\Temp\\$n.*"
    Remove-PSDrive U
  }
  Remove-CimSession $c
}`;
}

// Eşitleme. taban: sunucuda olduğu bilinen son hâl. Bu cihazda taban'dan beri değişen, sunucudakinin üstüne uygulanır; gerisinde sunucu geçerlidir.
// Hiçbir komut kaybolmaz: iki yerde de düzenlenen iki kayıt olarak durur, burada silinip orada düzenlenen kalır.
export function birlestir(taban, yerel, sunucu) {
  const yaz = d => new Map(d.own.map(k => [k.id, JSON.stringify(k)]));
  const t = yaz(taban), y = yaz(yerel), s = yaz(sunucu);
  const degisen = yerel.own.filter(k => y.get(k.id) !== t.get(k.id) && y.get(k.id) !== s.get(k.id));
  const cakisan = k => s.has(k.id) && s.get(k.id) !== t.get(k.id);
  return {
    fav: [...sunucu.fav.filter(x => yerel.fav.includes(x) || !taban.fav.includes(x)), ...yerel.fav.filter(x => !taban.fav.includes(x) && !sunucu.fav.includes(x))],
    own: [
      ...degisen.filter(k => !s.has(k.id)),
      ...degisen.filter(cakisan).map(k => ({ ...k, id: "own-" + crypto.randomUUID().slice(0, 13) })),
      ...sunucu.own.filter(k => y.has(k.id) || !t.has(k.id) || cakisan(k)).map(k => cakisan(k) ? k : degisen.find(d => d.id === k.id) || k),
    ],
  };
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
