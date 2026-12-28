// Talep kapatma mesajı: kopyalanan komutlar "iş"lere, işler cümlelere dönüşür.
// ISLER satırı: [kimlik, ad, sonuç seçilmemişken yazılacak cümle, [[düğme, cümle], ...], [bu işi başlatan komutlar]]
// Cümle parçaları ", " ile ayrılır ve hepsi -mış ile biter; sonuncusu mesajda -mıştır olur.
// Sonuç seçilmeden yalnızca yapılan iş yazılır, bulgu asla varsayılmaz.
const duzel = (c, iyi = "sorunun giderildiği görülmüş") => [["Düzeldi", `${c}, ${iyi}`], ["Devam ediyor", `${c}, sorunun devam ettiği görülmüş`]];
const is = (id, ad, c, sonuc, komut = []) => [id, ad, c, typeof sonuc === "string" ? duzel(c, sonuc) : sonuc || duzel(c), komut];

export const ISLER = [
  // Bilgisayar
  is("bios", "BIOS güncellemesi", "BIOS güncellemesi yapılmış"),
  is("surucu", "Sürücü güncellemesi", "sürücü güncellemesi yapılmış", null, ["driver-add", "bulk-driver"]),
  is("yeniden", "Yeniden başlatma", "bilgisayar yeniden başlatılmış", null, ["restart-wait", "shutdown-msg"]),
  is("sfc", "Sistem dosyası taraması (SFC)", "sistem dosyaları taranmış", [
    ["Sorun yok", "sistem dosyaları taranmış, herhangi bir bozulma bulunmamış"],
    ["Onarıldı", "sistem dosyaları taranmış, bulunan bozuk dosyalar onarılmış"],
    ["Onarılamadı", "sistem dosyaları taranmış, bazı bozuk dosyaların onarılamadığı görülmüş"]], ["sfc", "dism-sfc"]),
  is("dism", "Windows imaj onarımı (DISM)", "Windows sistem imajı kontrol edilmiş", [
    ["Sorun yok", "Windows sistem imajı kontrol edilmiş, herhangi bir bozulma bulunmamış"],
    ["Onarıldı", "Windows sistem imajındaki bozulmalar onarılmış"],
    ["Onarılamadı", "Windows sistem imajının onarımı denenmiş, işlemin tamamlanamadığı görülmüş"]], ["dism-check", "dism-scan", "dism-restore", "dism-iso", "dism-log", "dism-sfc", "bulk-job"]),
  is("yerinde", "Windows onarım kurulumu", "Windows onarım kurulumu yapılmış", null, ["inplace"]),
  is("geriyukle", "Sistem geri yükleme", "sistem geri yükleme yapılmış", null, ["run-rstrui"]),
  is("guncelleme", "Windows güncellemeleri", "Windows güncellemeleri kontrol edilmiş", [
    ["Güncel", "Windows güncellemeleri kontrol edilmiş, sistemin güncel olduğu görülmüş"],
    ["Kuruldu", "bekleyen Windows güncellemeleri kurulmuş"],
    ["Hata veriyor", "Windows güncellemelerinin hata verdiği görülmüş"]], ["hotfix", "wu-history", "wu-pending", "wu-scan", "wu-msu", "wu-log", "wu-wsus", "run-ms-settings-windowsupdate"]),
  is("wureset", "Windows Update sıfırlama", "Windows Update bileşenleri sıfırlanmış", "güncellemelerin sorunsuz tamamlandığı görülmüş", ["wu-reset"]),
  is("kbsil", "Sorunlu güncellemeyi kaldırma", "soruna neden olduğu düşünülen güncelleme kaldırılmış", null, ["wu-remove", "wusa-remove"]),
  is("performans", "Performans kontrolü", "bilgisayarın performansı kontrol edilmiş", [
    ["Normal", "bilgisayarın performansı kontrol edilmiş, olağan dışı bir durum görülmemiş"],
    ["Yoğun program", "kaynakları yoğun kullanan bir program tespit edilmiş"]], ["cpu-now", "ram-top", "boottime"]),
  is("acikkalma", "Uzun süredir açık PC", "bilgisayarın açık kalma süresi kontrol edilmiş", [
    ["Uzun süredir açık", "bilgisayarın uzun süredir yeniden başlatılmadığı görülmüş, yeniden başlatma yapılmış"]], ["uptime"]),
  is("baslangic", "Başlangıç programları", "başlangıçta çalışan programlar kontrol edilmiş", [["Azaltıldı", "başlangıçta çalışan gereksiz programlar kapatılmış"]], ["startup"]),
  is("program", "Donan program", "yanıt vermeyen program kapatılmış", null, ["kill", "svc-stuck"]),
  is("servis", "Servis yeniden başlatma", "ilgili servis yeniden başlatılmış", null, ["svc-restart", "svc-auto"]),
  is("arayuz", "Masaüstü / Başlat menüsü", "Windows masaüstü arayüzü yeniden başlatılmış", null, ["explorer", "startmenu"]),
  is("olay", "Olay günlüğü incelemesi", "olay günlükleri incelenmiş", [
    ["Sorun yok", "olay günlükleri incelenmiş, kritik bir hata görülmemiş"],
    ["Hata bulundu", "olay günlükleri incelenmiş, soruna neden olan hata tespit edilmiş"]], ["errors", "shutdowns", "bsod", "appcrash", "reliability"]),
  // Disk
  is("diskalan", "Disk doluluğu", "disk doluluğu kontrol edilmiş", [
    ["Yeterli", "disk doluluğu kontrol edilmiş, boş alanın yeterli olduğu görülmüş"],
    ["Dolu", "diskte boş alan kalmadığı görülmüş"]], ["disk-free", "disk-folders", "disk-files", "dism-analyze"]),
  is("temizlik", "Disk temizliği", "disk temizliği yapılmış", [
    ["Yer açıldı", "disk temizliği yapılmış, yeterli boş alan sağlanmış"],
    ["Yetmedi", "disk temizliği yapılmış, boş alanın hâlâ yetersiz olduğu görülmüş"]], ["dism-cleanup", "dism-resetbase", "temp-clean", "cleanmgr", "hiber-off"]),
  is("chkdsk", "Disk hata taraması", "disk hata taraması yapılmış", [
    ["Hata yok", "disk hata taraması yapılmış, herhangi bir hata bulunmamış"],
    ["Onarıldı", "disk hata taraması yapılmış, bulunan hatalar onarılmış"]], ["chkdsk-scan", "chkdsk-fr"]),
  is("disksaglik", "Disk sağlığı", "diskin sağlık durumu kontrol edilmiş", [
    ["Sağlıklı", "diskin sağlık durumu kontrol edilmiş, herhangi bir sorun görülmemiş"],
    ["Arıza belirtisi", "diskin sağlık durumu kontrol edilmiş, arıza belirtileri tespit edilmiş"]], ["disk-health", "diskerr"]),
  is("bolum", "Disk bölümü genişletme", "disk bölümü genişletilmiş", [], ["extend"]),
  is("veri", "Veri taşıma / yedek", "kullanıcı verileri kopyalanmış", [["Doğrulandı", "kullanıcı verileri kopyalanmış, dosyaların eksiksiz aktarıldığı görülmüş"]], ["robocopy"]),
  is("dosyakilit", "Kilitli dosya", "dosyayı açık tutan oturum araştırılmış", [["Kapatıldı", "dosyayı açık tutan oturum kapatılmış, dosyaya erişim sağlanmış"]], ["openfiles", "closefile"]),
  // Ağ
  is("ag", "Ağ bağlantısı kontrolü", "ağ bağlantısı kontrol edilmiş", [
    ["Sorun yok", "ağ bağlantısı kontrol edilmiş, herhangi bir sorun görülmemiş"],
    ["Kesinti var", "ağ bağlantısı kontrol edilmiş, bağlantıda kesinti tespit edilmiş"]],
    ["ipconfig", "netip", "portcheck", "ping", "tracert", "pathping", "resolve", "nslookup", "dns-list", "adapters", "tcpconns", "hosts", "arp", "mtu", "pktmon", "wifi-state", "wifi-profiles", "wifi-report", "fw"]),
  is("ipdns", "IP ve DNS yenileme", "IP ve DNS ayarları yenilenmiş", "bağlantının sorunsuz çalıştığı görülmüş", ["ip-renew", "flushdns", "registerdns", "dns-reset"]),
  is("agsifir", "Ağ ayarlarını sıfırlama", "ağ ayarları sıfırlanmış", "bağlantının sorunsuz çalıştığı görülmüş", ["winsock"]),
  is("proxy", "Proxy ayarı", "proxy ayarları kontrol edilmiş", [
    ["Sorun yok", "proxy ayarları kontrol edilmiş, herhangi bir sorun görülmemiş"], ["Düzeltildi", "hatalı proxy ayarı düzeltilmiş"]], ["proxy-winhttp", "proxy-user"]),
  is("wifi", "Wi-Fi profili", "Wi-Fi ağ profili yenilenmiş", "ağa sorunsuz bağlanıldığı görülmüş", ["wifi-delete", "wifi-add", "wifi-priority", "bulk-wifi"]),
  is("agsurucu", "Ağ sürücüsü", "ağ sürücüsü yeniden bağlanmış", "klasörlere erişim sağlandığı görülmüş", ["netuse-add", "netuse-del"]),
  // Hesap
  is("hesap", "Hesap kontrolü", "kullanıcı hesabı kontrol edilmiş", [
    ["Sorun yok", "kullanıcı hesabı kontrol edilmiş, herhangi bir sorun görülmemiş"],
    ["Kilitli", "kullanıcı hesabının kilitli olduğu görülmüş"], ["Şifre süresi dolmuş", "kullanıcı şifresinin süresinin dolduğu görülmüş"]], ["ad-status", "ad-netuser", "ad-expiry", "ad-locked"]),
  is("kilit", "Hesap kilidi açma", "kullanıcı hesabının kilidi açılmış", "kullanıcının sorunsuz giriş yaptığı görülmüş", ["ad-unlock"]),
  is("kilitkaynak", "Kilitlenme kaynağı", "hesabın kilitlenme nedeni araştırılmış", [["Bulundu", "hesabın kilitlenmesine neden olan cihaz tespit edilmiş"]], ["ad-lockout-src", "failedlogon"]),
  is("eskisifre", "Kayıtlı eski şifre", "kayıtlı eski şifreler temizlenmiş", null, ["cmdkey-del"]),
  is("sifre", "Şifre sıfırlama", "kullanıcı şifresi sıfırlanmış", "kullanıcının sorunsuz giriş yaptığı görülmüş", ["ad-reset"]),
  is("yetkibak", "Yetki kontrolü", "kullanıcının yetkileri kontrol edilmiş", [
    ["Sorun yok", "kullanıcının yetkileri kontrol edilmiş, herhangi bir eksik görülmemiş"], ["Eksik", "kullanıcının yetkisinin eksik olduğu görülmüş"]], ["ad-groups", "ad-compare", "whoami", "acl"]),
  is("yetki", "Yetki verme", "gerekli yetki tanımlanmış", "erişimin sağlandığı görülmüş", ["ad-addgroup", "acl-grant", "local-admin-add"]),
  is("hesapkapat", "Hesabı devre dışı bırakma", "kullanıcı hesabı devre dışı bırakılmış", [], ["ad-disable"]),
  is("profil", "Kullanıcı profili", "kullanıcı profili yeniden oluşturulmuş"),
  is("oturum", "Takılı oturum", "takılı kalan oturum kapatılmış", null, ["logoff"]),
  // Domain
  is("domain", "Domain bağlantısı", "bilgisayarın domain bağlantısı kontrol edilmiş", [
    ["Sorun yok", "bilgisayarın domain bağlantısı kontrol edilmiş, herhangi bir sorun görülmemiş"], ["Onarıldı", "bilgisayarın domain bağlantısı onarılmış"]], ["trust-test", "trust-repair", "nltest-dc", "dsreg"]),
  is("join", "Domain'e alma", "bilgisayar domaine alınmış", [], ["join"]),
  is("ad", "Bilgisayar adı", "bilgisayar adı değiştirilmiş", [], ["rename"]),
  is("gpo", "Grup ilkeleri", "grup ilkeleri güncellenmiş", null, ["gpupdate", "invoke-gpupdate", "gpo-pol"]),
  is("kerberos", "Kerberos biletleri", "Kerberos biletleri yenilenmiş", "erişimin sağlandığı görülmüş", ["klist", "klist-pc"]),
  is("ou", "Bilgisayarın OU'su", "bilgisayar Active Directory'de ilgili OU'ya taşınmış", [], ["ad-move"]),
  is("saat", "Sistem saati", "sistem saati eşitlenmiş", null, ["time-sync"]),
  // Yazıcı
  is("yazicibak", "Yazıcı kontrolü", "yazıcı bağlantısı kontrol edilmiş", [
    ["Sorun yok", "yazıcı bağlantısı kontrol edilmiş, herhangi bir sorun görülmemiş"], ["Yanıt vermiyor", "yazıcının ağ üzerinden yanıt vermediği görülmüş"]], ["printers", "printer-port", "printer-test", "printer-log", "printer-drivers"]),
  is("kuyruk", "Yazdırma kuyruğu", "yazdırma kuyruğu temizlenmiş", "sorunsuz çıktı alındığı görülmüş", ["spooler", "spooler-cmd", "printjobs"]),
  is("yazici", "Yazıcı tanımlama", "yazıcı tanımlaması yapılmış", "sorunsuz çıktı alındığı görülmüş", ["printer-add-user", "printer-add-all", "printer-add-ip"]),
  is("varsayilan", "Varsayılan yazıcı", "varsayılan yazıcı ayarlanmış", [], ["printer-default"]),
  is("yazicisil", "Yazıcı kaldırma", "kullanılmayan yazıcı kaldırılmış", [], ["printer-remove"]),
  // Yazılım, Office
  is("kurulum", "Program kurulumu", "talep edilen program kurulmuş", "programın sorunsuz çalıştığı görülmüş", ["msi-install", "winget-install", "bulk-msi", "bulk-exe"]),
  is("betik", "Betik çalıştırma", "hazırlanan betik çalıştırılmış", null, ["bulk-script", "bulk-system"]),
  is("kaldirma", "Program kaldırma", "program kaldırılmış", [], ["msi-remove"]),
  is("programguncel", "Program güncelleme", "program güncellenmiş"),
  is("netfx", ".NET Framework 3.5", ".NET Framework 3.5 etkinleştirilmiş", "programın sorunsuz çalıştığı görülmüş", ["netfx3"]),
  is("uygulama", "Uygulama onarımı", "uygulama onarılmış", null, ["appx-reregister", "wsreset"]),
  is("outlook", "Outlook güvenli mod", "Outlook güvenli modda denenmiş", [["Eklenti kapatıldı", "soruna Outlook eklentisinin neden olduğu görülmüş, eklenti devre dışı bırakılmış"]], ["outlook-safe"]),
  is("outlookprofil", "Outlook profili", "Outlook profili yeniden oluşturulmuş", "Outlook uygulamasının sorunsuz çalıştığı görülmüş", ["outlook-profile"]),
  is("outlooknav", "Outlook gezinti bölmesi", "Outlook gezinti bölmesi sıfırlanmış", "Outlook uygulamasının sorunsuz çalıştığı görülmüş", ["outlook-nav"]),
  is("ost", "Outlook veri dosyası", "Outlook veri dosyası yeniden oluşturulmuş", "Outlook uygulamasının sorunsuz çalıştığı görülmüş", ["ost-rename"]),
  is("pst", "PST onarımı", "Outlook arşiv dosyası onarılmış", null, ["scanpst"]),
  is("office", "Office onarımı", "Office onarımı yapılmış", "Office uygulamalarının sorunsuz çalıştığı görülmüş", ["office-repair"]),
  is("officeguncel", "Office güncelleme", "Office güncellemesi yapılmış", null, ["office-update"]),
  is("teams", "Teams önbelleği", "Teams önbelleği temizlenmiş", "Teams uygulamasının sorunsuz çalıştığı görülmüş", ["teams-cache"]),
  is("onedrive", "OneDrive sıfırlama", "OneDrive sıfırlanmış", "dosyaların sorunsuz eşitlendiği görülmüş", ["onedrive-reset"]),
  is("lisans", "Lisans", "lisans durumu kontrol edilmiş", [
    ["Etkin", "lisans durumu kontrol edilmiş, lisansın etkin olduğu görülmüş"], ["Etkinleştirildi", "lisans etkinleştirilmiş"]], ["activation", "activate", "office-lic"]),
  // Donanım, güvenlik
  is("aygit", "Aygıt kontrolü", "aygıtlar ve sürücüler kontrol edilmiş", [
    ["Sorun yok", "aygıtlar ve sürücüler kontrol edilmiş, herhangi bir sorun görülmemiş"], ["Sorunlu aygıt", "sorunlu aygıt tespit edilmiş"]], ["badpnp", "driver-ver", "run-devmgmt-msc"]),
  is("aygitac", "Aygıtı yeniden başlatma", "aygıt yeniden başlatılmış", null, ["pnp-restart", "adapter-restart"]),
  is("surucusil", "Sürücü kaldırma", "sorunlu sürücü kaldırılmış", null, ["driver-del"]),
  is("ses", "Ses servisi", "ses servisi yeniden başlatılmış", null, ["audio"]),
  is("bellek", "Bellek testi", "bellek testi yapılmış", [["Hata yok", "bellek testi yapılmış, herhangi bir hata bulunmamış"], ["Hatalı", "bellek testi yapılmış, bellekte arıza tespit edilmiş"]], ["run-mdsched"]),
  is("pil", "Pil kontrolü", "pil sağlığı kontrol edilmiş", [["İyi", "pil sağlığı kontrol edilmiş, herhangi bir sorun görülmemiş"], ["Değişmeli", "pil sağlığı kontrol edilmiş, pilin değişmesi gerektiği görülmüş"]], ["battery"]),
  is("guc", "Güç ve uyku ayarı", "güç ve uyku ayarları kontrol edilmiş", null, ["wake"]),
  is("donanim", "Donanım değişimi", "arızalı donanım değiştirilmiş"),
  is("kablo", "Kablo kontrolü", "kablo bağlantıları kontrol edilmiş", [["Sorun yok", "kablo bağlantıları kontrol edilmiş, herhangi bir sorun görülmemiş"], ["Değiştirildi", "arızalı kablo değiştirilmiş"]]),
  is("bitlocker", "BitLocker anahtarı", "BitLocker kurtarma anahtarı kontrol edilmiş", [["Açıldı", "BitLocker kurtarma anahtarı kullanılarak bilgisayarın açılması sağlanmış"]], ["bl-key-ad"]),
  is("virus", "Virüs taraması", "virüs taraması yapılmış", [["Temiz", "virüs taraması yapılmış, herhangi bir tehdit bulunmamış"], ["Temizlendi", "virüs taraması yapılmış, bulunan tehdit temizlenmiş"]], ["defender-scan"]),
  is("sertifika", "Sertifika kontrolü", "sertifikalar kontrol edilmiş", [["Sorun yok", "sertifikalar kontrol edilmiş, herhangi bir sorun görülmemiş"], ["Süresi dolmuş", "süresi dolmuş sertifika tespit edilmiş"]], ["certs"]),
  // Kapanış
  is("test", "Kullanıcıyla test", "kullanıcı ile birlikte test edilmiş"),
  is("bilgi", "Kullanıcı bilgilendirme", "kullanıcıya bilgi verilmiş", []),
];
export const HIZLI = ["bios", "surucu", "yeniden", "guncelleme", "kurulum", "donanim", "kablo", "test", "bilgi"];
export const SABLON = {
  giris: "Merhabalar,",
  bitis: "İyi çalışmalar dilerim.\n\nAçmış olduğunuz talebe istinaden vermiş olduğumuz desteği mail üzerinden gelen yıldızlı puanlama ile değerlendirirseniz sevinirim.",
};

// kontrol: sonucu seçilmeden bulgusu bilinmeyen iş (duzel() ile kurulan "yapılmış" işler değil)
export const IS = new Map(ISLER.map(([id, ad, notr, sonuc]) => [id, { ad, notr, sonuc, kontrol: sonuc.length > 0 && sonuc[0][0] !== "Düzeldi" }]));
const KOMUTTAN = new Map();
for (const [id, , , , komut] of ISLER) for (const k of komut) KOMUTTAN.set(k, [...(KOMUTTAN.get(k) || []), id]);
export const komuttanIs = id => KOMUTTAN.get(id) || [];

const MIS = /m([ıiuü])ş$/;
// Cümle kuralları; İngilizcede en.js değiştirir.
export const KURAL = {
  dil: "tr", ve: " ve ",
  bitir: c => c.replace(MIS, (m, u) => m + { ı: "tır", i: "tir", u: "tur", ü: "tür" }[u]),
  kendi: ad => `${ad} işlemi uygulanmış`,   // kendi eklediğin komut
  parcali: m => MIS.test(m),                // elle yazılan cümle öbürleriyle birleşebilir mi
};
const buyut = c => c.charAt(0).toLocaleUpperCase(KURAL.dil) + c.slice(1);

// Bir adım: { is, s } (s: seçilen sonucun sırası, yoksa null), { is, ad } (kendi komutun) ya da { metin } (elle yazılan cümle).
function parcalar(a) {
  if (a.metin) { const m = a.metin.trim().replace(/\.+$/, ""); return KURAL.parcali(m) ? { p: m.split(", ") } : { tek: m }; }
  const i = IS.get(a.is);
  if (!i) return a.ad ? { p: [KURAL.kendi(a.ad)] } : null;
  const secilen = i.sonuc[a.s]?.[1];
  return { p: (secilen || i.notr).split(", "), acik: !secilen && i.kontrol };
}

export function aciklama(adimlar) {
  const ogeler = adimlar.map(parcalar).filter(Boolean), cumle = [];
  let biriken = [], acik = false;   // acik: birikende sonucu seçilmemiş bir kontrol var
  const kapat = () => {
    acik = false;
    if (!biriken.length) return;
    const son = KURAL.bitir(biriken.at(-1)), bas = biriken.slice(0, -1);
    cumle.push(buyut(bas.length ? bas.join(", ") + KURAL.ve + son : son) + ".");
    biriken = [];
  };
  for (let i = 0; i < ogeler.length; i++) {
    if (ogeler[i].tek) { kapat(); cumle.push(buyut(ogeler[i].tek) + (/[!?]$/.test(ogeler[i].tek) ? "" : ".")); continue; }
    // Arka arkaya gelen adımların bulgusu aynıysa bir kez, en sonda söylenir.
    const blok = [];
    const bulgu = o => o.p?.length > 1 ? o.p.slice(1).join(", ") : null;
    while (bulgu(ogeler[i]) && ogeler[i + 1] && bulgu(ogeler[i + 1]) === bulgu(ogeler[i])) blok.push(ogeler[i++].p[0]);
    blok.push(...ogeler[i].p);
    // Sonucu seçilmemiş kontrol, sonraki adımın bulgusuyla aynı cümlede durmaz: bulgu ona da aitmiş gibi okunurdu.
    if (biriken.length && (biriken.length + blok.length > 4 || (acik && blok.length > 1))) kapat();
    biriken.push(...blok);
    acik ||= !!ogeler[i].acik;
  }
  kapat();
  return cumle.join(" ");
}

export const mesaj = (adimlar, sablon = SABLON) => [sablon.giris, aciklama(adimlar), sablon.bitis].map(x => x.trim()).filter(Boolean).join("\n\n");
