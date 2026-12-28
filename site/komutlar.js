// Komut kütüphanesinin verisi. Alanlar:
//   id  kalıcı kimlik (favoriler buna bağlı, değiştirme)    k  kategori    t  başlık
//   s   kabuk: ps (varsayılan) | cmd | run (Win+R)          c  komut       d  ne yapar
//   n   not / tuzak                                          e  aramada bulunması için ek kelimeler
//   w   nerede çalışır: pc (hedef PC, WinRM ile sarılabilir; varsayılan) | ben (kendi sunucundan) | kul (kullanıcının oturumunda)
//   u   uzak kipte c yerine kullanılacak PowerShell karşılığı (cmd'ye özgü yazımlar için)
//   m   WinRM kapalıyken çalışan karşılığı: winrmsiz.js'ten gelir, buraya yazılmaz
//   a   1: yönetici ister    y  0 okur, 1 değiştirir, 2 dikkat    b  1: yeniden başlatma ister
// Arka arkaya iki ayrı tablo basan komutta her satır Format-Table ile biter; yoksa ikinci tablonun sütunları ekranda kaybolur.
// {{AD}} yer tutucuları sayfadaki alanlardan dolar; varsayılanları DEGISKEN içinde.
import { winrmsizEkle } from "./winrmsiz.js";
const r = String.raw;

export const DEGISKEN = {
  PC: ["Bilgisayar adı", "PC01"], KULLANICI: ["Kullanıcı adı", "ayse.yilmaz"], DOMAIN: ["Domain (kısa)", "SIRKET"],
  ADMIN: ["Admin hesabın", "adm.hesabin"], SUNUCU: ["Dosya / yazıcı sunucusu", "SRV01"], LISTE: ["PC listesi dosyası", r`C:\Temp\pcler.txt`],
  FQDN: ["Domain (tam)", "sirket.local"], HEDEF: ["Hedef adres", "sunucu.sirket.local"], PORT: ["Port", "443"], DNS: ["DNS sunucusu", "10.0.0.10"],
  IP: ["IP adresi", "10.0.0.50"], ADAPTOR: ["Adaptör adı", "Ethernet"], SSID: ["Wi-Fi adı (SSID)", "Kurumsal-WiFi"], MAC: ["MAC adresi", "00-11-22-33-44-55"],
  ISO: ["ISO sürücü harfi", "D"], INDEX: ["Sürüm indeksi", "1"], KB: ["KB numarası (yalnız rakam)", "5000000"], PAKET: ["Paket adı", "Package_for_RollupFix~31bf3856ad364e35~amd64~~26100.1.1"],
  DOSYA: ["Dosya adı", "uygulama.msi"], BETIK: ["Betik adı", "is.ps1"], PAYLASIM: ["Paylaşım yolu", r`\\SRV01\Kurulum`], PAYLASIMADI: ["Paylaşım adı", "Ortak"], HARF: ["Sürücü harfi", "Z"],
  YAZICI: ["Yazıcı adı", "Kat2-HP"], SURUCU: ["Yazıcı sürücüsü", "HP Universal Printing PCL 6"], GRUP: ["Grup adı", "GRP-Muhasebe"], ORNEK: ["Örnek kullanıcı", "mehmet.kaya"],
  OU: ["OU yolu", "OU=Bilgisayarlar,DC=sirket,DC=local"], OTURUM: ["Oturum no", "2"], GUN: ["Gün", "7"], ESKI: ["Kaç günden eski", "180"], UYGULAMA: ["Uygulama adı", "Chrome"],
  WINGET: ["winget kimliği", "7zip.7zip"], URUN: ["Ürün kodu", "{00000000-0000-0000-0000-000000000000}"], KLASOR: ["Klasör", r`C:\Users`], KAYNAK: ["Kaynak", r`C:\Users\ayse.yilmaz\Documents`],
  HEDEFYOL: ["Hedef klasör", r`\\SRV01\Yedek\ayse.yilmaz`], AYGIT: ["Aygıt adı", "Wi-Fi"], INF: ["Sürücü paketi", "oem42.inf"], AYGITID: ["Aygıt örnek kimliği", r`PCI\VEN_8086&DEV_0000`],
  SUREC: ["Süreç adı (.exe'siz)", "excel"], SERVIS: ["Servis adı", "Spooler"], KOD: ["Hata kodu", "0x80070005"], ANAHTARID: ["Anahtar kimliği", "{00000000-0000-0000-0000-000000000000}"],
  YENIAD: ["Yeni bilgisayar adı", "PC-YENI01"], DOSYAID: ["Açık dosya kimliği", "123456789"], KAYIT: ["Kayıtlı kimlik hedefi", "sunucu.sirket.local"],
};
export const GENEL = ["PC", "KULLANICI", "DOMAIN", "ADMIN", "SUNUCU", "LISTE"];

export const KATEGORI = [
  ["onarim", "Windows onarımı"], ["guncelleme", "Windows Update"], ["ag", "Ağ ve Wi-Fi"], ["uzak", "Uzak bağlantı"], ["toplu", "Toplu işlem"],
  ["ad", "Active Directory"], ["domain", "Domain, GPO, saat"], ["oturum", "Oturum ve profil"], ["yazici", "Yazıcı"], ["yazilim", "Yazılım"],
  ["office", "Office ve Teams"], ["disk", "Disk ve dosya"], ["donanim", "Donanım ve sürücü"], ["surec", "Performans ve servis"], ["olay", "Olay günlüğü"],
  ["guvenlik", "Güvenlik ve lisans"], ["kisayol", "Win+R kısayolları"],
];

export const KOMUTLAR = [
  // ---------- Windows onarımı
  { id: "dism-check", k: "onarim", s: "cmd", a: 1, t: "DISM: bozulma işareti var mı", c: r`DISM /Online /Cleanup-Image /CheckHealth`, d: "Daha önce işaretlenmiş bir bozulma var mı diye bakar. Tarama yapmaz, saniyeler sürer.", e: "checkhealth bozuk dosya sistem imaj" },
  { id: "dism-scan", k: "onarim", s: "cmd", a: 1, t: "DISM: bileşen deposunu tara", c: r`DISM /Online /Cleanup-Image /ScanHealth`, d: "Bileşen deposunu gerçekten tarar, onarmaz. Sonuç \"repairable\" ise RestoreHealth'e geç.", e: "scanhealth bozuk dosya imaj" },
  { id: "dism-restore", k: "onarim", s: "cmd", a: 1, y: 1, t: "DISM: bileşen deposunu onar", c: r`DISM /Online /Cleanup-Image /RestoreHealth`, d: "Bozuk bileşenleri Windows Update'ten indirip değiştirir. SFC'den önce çalıştır, çünkü SFC onarım için bu depoyu kullanır.", n: "WSUS'a bağlı PC'de 0x800f081f (kaynak bulunamadı) alırsan ISO'dan onarımı kullan. %62 civarında uzun beklemesi normaldir.", e: "restorehealth 0x800f081f 0x800f0906 0x800f0907 bozuk dosya tamir imaj" },
  { id: "dism-iso", k: "onarim", s: "cmd", a: 1, y: 1, t: "DISM: ISO'dan onar", c: r`DISM /Online /Cleanup-Image /RestoreHealth /Source:WIM:{{ISO}}:\sources\install.wim:{{INDEX}} /LimitAccess`, d: "Windows Update'e çıkmadan, takılı ISO'daki install.wim dosyasını kaynak alır.", n: "ISO, PC'deki sürüm ve dille aynı olmalı. İçinde install.esd varsa WIM: yerine ESD: yaz ve uzantıyı değiştir. İndeksi bir alttaki komutla bul.", e: "0x800f081f source limitaccess wim esd wsus" },
  { id: "dism-wiminfo", k: "onarim", s: "cmd", a: 1, t: "ISO içindeki sürümleri ve indeksleri listele", c: r`DISM /Get-WimInfo /WimFile:{{ISO}}:\sources\install.wim`, d: "Pro, Enterprise gibi sürümlerin indeks numarasını gösterir.", e: "wim index imaj" },
  { id: "sfc", k: "onarim", s: "cmd", a: 1, y: 1, t: "SFC: sistem dosyalarını denetle ve onar", c: r`sfc /scannow`, d: "Korunan sistem dosyalarını karşılaştırır, bozuk olanı bileşen deposundan geri koyar.", n: "\"Bazılarını onaramadı\" derse önce DISM RestoreHealth, sonra tekrar SFC.", e: "scannow bozuk dosya tamir" },
  { id: "dism-sfc", k: "onarim", s: "cmd", a: 1, y: 1, t: "DISM + SFC arka arkaya", c: r`DISM /Online /Cleanup-Image /RestoreHealth && sfc /scannow`, u: r`DISM /Online /Cleanup-Image /RestoreHealth
if ($LASTEXITCODE -eq 0) { sfc /scannow }`, d: "İkisini doğru sırayla çalıştırır. DISM hata verirse SFC'ye geçmez.", e: "zincir tek seferde onarım tamir" },
  { id: "sfc-log", k: "onarim", a: 1, t: "SFC neyi onaramadı", c: r`Select-String -Path "$env:windir\Logs\CBS\CBS.log" -Pattern '\[SR\].*(Cannot repair|corrupt)' | Select-Object -Last 30 -ExpandProperty Line`, d: "CBS.log içinden onarılamayan dosyaların satırlarını çıkarır.", e: "cbs log bozuk dosya" },
  { id: "dism-log", k: "onarim", a: 1, t: "DISM günlüğünün sonu", c: r`Get-Content "$env:windir\Logs\DISM\dism.log" -Tail 60`, d: "DISM hata verdiyse asıl sebep genelde son satırlardadır.", e: "log hata" },
  { id: "dism-analyze", k: "onarim", s: "cmd", a: 1, t: "WinSxS boyutunu analiz et", c: r`DISM /Online /Cleanup-Image /AnalyzeComponentStore`, d: "Bileşen deposunun gerçek boyutunu ve temizlik önerilip önerilmediğini söyler.", e: "winsxs disk dolu component store" },
  { id: "dism-cleanup", k: "onarim", s: "cmd", a: 1, y: 1, t: "WinSxS temizliği", c: r`DISM /Online /Cleanup-Image /StartComponentCleanup`, d: "Yerine yenisi gelmiş eski bileşenleri siler, yer açar.", e: "winsxs disk dolu yer acma" },
  { id: "dism-resetbase", k: "onarim", s: "cmd", a: 1, y: 2, t: "WinSxS derin temizlik (ResetBase)", c: r`DISM /Online /Cleanup-Image /StartComponentCleanup /ResetBase`, d: "Daha çok yer açar.", n: "Bundan sonra kurulu güncellemeler geri kaldırılamaz. Sorunlu bir güncelleme şüphesi varken çalıştırma.", e: "winsxs disk dolu" },
  { id: "chkdsk-scan", k: "onarim", s: "cmd", a: 1, y: 1, t: "CHKDSK: çevrimiçi tarama", c: r`chkdsk C: /scan`, d: "Dosya sistemini Windows açıkken tarar, kapatma istemez.", e: "disk hata ntfs bozuk" },
  { id: "chkdsk-fr", k: "onarim", s: "cmd", a: 1, y: 2, b: 1, t: "CHKDSK: açılışta onar", c: r`chkdsk C: /f /r`, u: r`Repair-Volume -DriveLetter C -OfflineScanAndFix`, d: "Sonraki açılışta dosya sistemini onarır, bozuk sektörleri arar.", n: "/r büyük HDD'de saatler sürebilir ve o sırada PC kullanılamaz. Disk fiziksel olarak ölüyorsa önce veriyi kurtar. Uzak kipte onay sorusu sorulamadığı için Repair-Volume karşılığı gelir; o yalnızca dosya sistemini onarır, sektör taramaz.", e: "disk hata bad sector" },
  { id: "reagentc", k: "onarim", s: "cmd", a: 1, t: "Kurtarma ortamı (WinRE) açık mı", c: r`reagentc /info`, d: "WinRE durumunu ve kurtarma bölümünün yerini gösterir.", e: "recovery winre kurtarma 0x80070643" },
  { id: "restore-points", k: "onarim", a: 1, w: "kul", t: "Geri yükleme noktaları", c: r`Get-ComputerRestorePoint | Select-Object SequenceNumber, Description, CreationTime`, d: "Sistem geri yükleme noktalarını listeler. Geri dönmek için Win+R: rstrui.", n: "Yalnızca Windows PowerShell 5.1'de var, PowerShell 7'de yok.", e: "sistem geri yukleme restore" },
  { id: "inplace", k: "onarim", s: "cmd", a: 1, w: "kul", y: 2, b: 1, t: "Yerinde yükseltme ile Windows'u onar", c: r`{{ISO}}:\setup.exe /auto upgrade /dynamicupdate disable /eula accept`, d: "DISM ve SFC çözmediyse son çare: Windows dosyalarını yeniler, uygulamalar ve veriler kalır.", n: "Önce yedek al. ISO aynı dil ve sürümde olmalı, 20 GB kadar boş yer ister. Hazırlık bitince PC kendisi yeniden başlar. /eula accept lisans koşullarını kabul eder.", e: "in-place upgrade repair install format atmadan" },

  // ---------- Windows Update
  { id: "hotfix", k: "guncelleme", t: "Son kurulan güncellemeler", c: r`Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 15 HotFixID, Description, InstalledOn`, d: "KB numarası ve kurulum tarihi.", e: "kb yama patch" },
  { id: "wu-history", k: "guncelleme", t: "Güncelleme geçmişi ve hata kodları", c: r`$s = (New-Object -ComObject Microsoft.Update.Session).CreateUpdateSearcher()
$ad = @{ 1 = 'Devam'; 2 = 'Tamam'; 3 = 'Eksik tamam'; 4 = 'HATA'; 5 = 'Iptal' }
$s.QueryHistory(0, 30) | Select-Object Date, @{n='Sonuc';e={$ad[[int]$_.ResultCode]}}, @{n='Kod';e={'0x{0:X8}' -f $_.HResult}}, Title`, d: "Son 30 işlem, başarısız olanların hata koduyla birlikte.", e: "0x80070643 0x80073712 0x800f0922 windows update hata basarisiz" },
  { id: "wu-pending", k: "guncelleme", t: "Bekleyen güncellemeler", c: r`$s = (New-Object -ComObject Microsoft.Update.Session).CreateUpdateSearcher()
$s.Search('IsInstalled=0 and IsHidden=0').Updates | Select-Object Title, IsDownloaded, @{n='MB';e={[math]::Round($_.MaxDownloadSize / 1MB)}}`, d: "Kurulmamış güncellemeleri listeler, kurmaz.", n: "Windows, uzak oturumda güncelleme kurmaya izin vermez (0x80070005). Kurulum için Toplu işlem'deki SYSTEM görevini kullan.", e: "eksik yama 0x80070005 uzak kurulum" },
  { id: "wu-scan", k: "guncelleme", s: "cmd", a: 1, y: 1, t: "Güncelleme taramasını tetikle", c: r`UsoClient StartScan`, d: "Ekrana bir şey yazmaz, arka planda tarama başlatır.", n: "Microsoft'un belgelemediği bir araçtır, sürüme göre etkisiz kalabilir. Sonucu Ayarlar'dan ya da üstteki bekleyenler listesinden doğrula.", e: "wuauclt detectnow usoclient" },
  { id: "wu-wsus", k: "guncelleme", t: "PC hangi WSUS'a bağlı", c: r`Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate' -ErrorAction SilentlyContinue | Select-Object WUServer, WUStatusServer, TargetGroup`, d: "Boş gelirse politika yok demektir, PC doğrudan Microsoft'tan güncellenir.", e: "wsus sunucu politika" },
  { id: "reboot-pending", k: "guncelleme", t: "Yeniden başlatma bekliyor mu", c: r`$yol = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion'
[pscustomobject]@{
  PC            = $env:COMPUTERNAME
  Bilesen       = Test-Path "$yol\Component Based Servicing\RebootPending"
  WindowsUpdate = Test-Path "$yol\WindowsUpdate\Auto Update\RebootRequired"
  DosyaIslemi   = [bool](Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager' -Name PendingFileRenameOperations -ErrorAction SilentlyContinue)
}`, d: "True olan varsa önce yeniden başlat. Kurulum ve güncelleme hatalarının sık sebebi budur.", e: "pending reboot restart 3010 1618" },
  { id: "wu-reset", k: "guncelleme", a: 1, y: 1, t: "Windows Update önbelleğini sıfırla", c: r`$ek = Get-Date -Format yyyyMMddHHmm
Stop-Service wuauserv, bits, cryptsvc -Force
Rename-Item "$env:windir\SoftwareDistribution" "SoftwareDistribution.$ek"
Rename-Item "$env:windir\System32\catroot2" "catroot2.$ek"
Start-Service cryptsvc, bits, wuauserv`, d: "Servisleri durdurur, önbellek klasörlerini silmek yerine yeniden adlandırır, servisleri açar.", n: "\"Kullanımda\" hatası verirse servis geri açılmıştır, tekrar çalıştır. Güncelleme düzelince eski klasörleri sil. Ayarlar'daki güncelleme geçmişi boşalır.", e: "softwaredistribution catroot2 takildi inmiyor 0x80070002 0x80240034" },
  { id: "wu-packages", k: "guncelleme", a: 1, t: "Kurulu güncelleme paketleri", c: r`Get-WindowsPackage -Online | Where-Object PackageState -eq 'Installed' | Sort-Object InstallTime -Descending | Select-Object -First 10 PackageName, InstallTime`, d: "Kaldırma komutunun istediği tam paket adını verir. RollupFix, aylık toplu güncellemedir.", e: "dism get-packages kb kaldir" },
  { id: "wu-remove", k: "guncelleme", a: 1, y: 2, b: 1, t: "Sorunlu güncellemeyi kaldır", c: r`Remove-WindowsPackage -Online -PackageName '{{PAKET}}' -NoRestart`, d: "Üstteki listeden aldığın paketi kaldırır. Uzaktan da çalışır.", e: "uninstall kb geri al" },
  { id: "wusa-remove", k: "guncelleme", s: "cmd", a: 1, w: "kul", y: 2, b: 1, t: "Güncellemeyi KB numarasıyla kaldır", c: r`wusa /uninstall /kb:{{KB}} /norestart`, d: "PC başındayken en kısa yol, onay penceresi açar.", n: "Toplu güncellemelerde \"gerekli\" diyerek reddederse üstteki paket yöntemini kullan. WinRM ile çalışmaz.", e: "wusa kb uninstall" },
  { id: "wu-msu", k: "guncelleme", a: 1, y: 1, b: 1, t: "Elle indirilen güncellemeyi kur (.msu / .cab)", c: r`Add-WindowsPackage -Online -PackagePath 'C:\Temp\{{DOSYA}}' -NoRestart`, d: "Microsoft Update Catalog'dan indirilen paketi kurar. wusa'nın aksine uzaktan da çalışır.", n: "Windows 11 .msu kabul eder. Windows 10'da .msu hata verirse içindeki .cab dosyasını çıkarıp onu ver.", e: "msu cab catalog offline" },
  { id: "wu-log", k: "guncelleme", a: 1, t: "Windows Update günlüğünü oluştur", c: r`New-Item C:\Temp -ItemType Directory -Force | Out-Null
Get-WindowsUpdateLog -LogPath C:\Temp\WindowsUpdate.log`, d: "ETL izlerini okunur metne çevirir.", e: "log etl" },

  // ---------- Ağ
  { id: "ipconfig", k: "ag", s: "cmd", t: "IP, DNS ve DHCP bilgisi", c: r`ipconfig /all`, d: "169.254 ile başlayan adres, DHCP'den IP alınamadığını gösterir.", e: "ip adresi mac dhcp apipa 169.254" },
  { id: "netip", k: "ag", t: "Ağ özeti (PowerShell)", c: r`Get-NetIPConfiguration | Select-Object InterfaceAlias, @{n='IP';e={$_.IPv4Address.IPAddress}}, @{n='AgGecidi';e={$_.IPv4DefaultGateway.NextHop}}, @{n='DNS';e={($_.DNSServer | Where-Object AddressFamily -eq 2).ServerAddresses -join ', '}}`, d: "Her adaptörün IP, ağ geçidi ve DNS bilgisini tek satırda verir.", e: "gateway ip dns" },
  { id: "ip-renew", k: "ag", s: "cmd", a: 1, w: "kul", y: 1, t: "IP adresini yenile", c: r`ipconfig /release & ipconfig /renew`, d: "DHCP'den yeni adres ister.", n: "WinRM ya da RDP ile yapma: release anında bağlantın kopar.", e: "dhcp release renew internet yok" },
  { id: "flushdns", k: "ag", s: "cmd", y: 1, t: "DNS önbelleğini temizle", c: r`ipconfig /flushdns`, d: "Adresi değişen bir sunucuya hâlâ eskisinden gidiliyorsa.", e: "dns cache site acilmiyor" },
  { id: "registerdns", k: "ag", s: "cmd", a: 1, y: 1, t: "PC'yi DNS'e yeniden kaydet", c: r`ipconfig /registerdns`, d: "PC adı eski IP'ye çözülüyorsa DNS kaydını tazeler.", e: "dns kayit yanlis ip" },
  { id: "portcheck", k: "ag", t: "Porta erişim var mı", c: r`Test-NetConnection {{HEDEF}} -Port {{PORT}}`, d: "TcpTestSucceeded True ise port açık. Ping kapalı olsa bile sonuç verir.", n: "Sık portlar: 443 web, 445 dosya paylaşımı, 3389 RDP, 5985 WinRM, 9100 yazıcı, 389 LDAP, 88 Kerberos.", e: "telnet tnc firewall port acik mi" },
  { id: "ping", k: "ag", s: "cmd", t: "Sürekli ping", c: r`ping {{HEDEF}} -t`, w: "kul", d: "Kopmaları izlemek için. Ctrl+Break ara özet verir, Ctrl+C durdurur.", e: "baglanti kopuyor paket kaybi" },
  { id: "tracert", k: "ag", s: "cmd", t: "Yol izleme", c: r`tracert -d {{HEDEF}}`, d: "Bağlantının hangi noktada kesildiğini gösterir. -d isim çözmez, hızlanır.", e: "traceroute rota" },
  { id: "pathping", k: "ag", s: "cmd", t: "Hat üzerindeki paket kaybı", c: r`pathping -n {{HEDEF}}`, d: "Yol üzerindeki her noktanın kaybını ölçer. Birkaç dakika sürer.", e: "paket kaybi yavas ag" },
  { id: "resolve", k: "ag", t: "DNS sorgusu", c: r`Resolve-DnsName {{HEDEF}}`, d: "İsmin hangi IP'ye çözüldüğünü gösterir, PC'nin önbelleğini de kullanır.", e: "nslookup dns cozumleme" },
  { id: "nslookup", k: "ag", s: "cmd", t: "Belirli DNS sunucusuna sor", c: r`nslookup {{HEDEF}} {{DNS}}`, d: "Sorun PC'de mi DNS sunucusunda mı ayırt etmek için sunucuya doğrudan sorar.", e: "dns" },
  { id: "dns-list", k: "ag", t: "PC hangi DNS'leri kullanıyor", c: r`Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object ServerAddresses | Select-Object InterfaceAlias, ServerAddresses`, d: "Domain PC'sinde 8.8.8.8 gibi dış DNS görürsen domain sorunlarının sebebi budur.", e: "dns ayari" },
  { id: "dns-reset", k: "ag", a: 1, y: 1, t: "DNS ayarını otomatiğe döndür", c: r`Set-DnsClientServerAddress -InterfaceAlias '{{ADAPTOR}}' -ResetServerAddresses`, d: "Elle girilmiş DNS'i siler, DHCP'den gelen kullanılır.", e: "dns otomatik statik" },
  { id: "adapters", k: "ag", t: "Ağ adaptörleri", c: r`Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed, MacAddress, DriverVersion`, d: "Kablo takılı mı, hız kaç, sürücü sürümü ne. 100 Mbps görünüyorsa kablo ya da portu kontrol et.", e: "ethernet wifi kablo mac hiz yavas" },
  { id: "adapter-restart", k: "ag", a: 1, y: 1, t: "Ağ adaptörünü yeniden başlat", c: r`Restart-NetAdapter -Name '{{ADAPTOR}}'`, d: "Kapatıp açar.", n: "Uzaktan çalıştırırsan oturumun kısa süre kopar. Statik ayarı bozuk bir PC'de geri gelmeyebilir.", e: "ag karti kapat ac" },
  { id: "tcpconns", k: "ag", a: 1, t: "Hangi program nereye bağlı", c: r`Get-NetTCPConnection -State Established | Select-Object LocalPort, RemoteAddress, RemotePort, @{n='Program';e={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).Name}} | Sort-Object Program`, d: "Açık bağlantıları program adıyla listeler.", e: "netstat baglanti" },
  { id: "portuser", k: "ag", t: "Portu kim dinliyor", c: r`Get-NetTCPConnection -LocalPort {{PORT}} -State Listen | Select-Object LocalAddress, OwningProcess, @{n='Program';e={(Get-Process -Id $_.OwningProcess).Name}}`, d: "\"Port kullanımda\" hatasında portu tutan süreci bulur.", e: "netstat ano port kullanimda" },
  { id: "winsock", k: "ag", s: "cmd", a: 1, y: 2, b: 1, t: "Winsock ve TCP/IP sıfırlama", c: r`netsh winsock reset & netsh int ip reset`, u: r`netsh winsock reset
netsh int ip reset`, d: "VPN ya da güvenlik yazılımı kalıntısı ağ yığınını bozduysa.", n: "Statik IP ve DNS ayarları silinir, önce not al. VPN istemcisini yeniden kurman gerekebilir.", e: "internet yok ag sifirla vpn" },
  { id: "proxy-winhttp", k: "ag", s: "cmd", t: "Sistem proxy ayarı", c: r`netsh winhttp show proxy`, d: "Servislerin ve Windows Update'in kullandığı proxy. Tarayıcınınkinden ayrıdır.", e: "proxy internet yok" },
  { id: "proxy-user", k: "ag", w: "kul", t: "Kullanıcının proxy ayarı", c: r`Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' | Select-Object ProxyEnable, ProxyServer, ProxyOverride, AutoConfigURL`, d: "Tarayıcıların kullandığı proxy.", e: "proxy pac tarayici site acilmiyor" },
  { id: "hosts", k: "ag", t: "hosts dosyasını göster", c: r`Get-Content "$env:windir\System32\drivers\etc\hosts" | Where-Object { $_ -and $_ -notmatch '^\s*#' }`, d: "Tek bir site yalnızca bir PC'de yanlış yere gidiyorsa.", e: "hosts yonlendirme" },
  { id: "arp", k: "ag", s: "cmd", t: "ARP tablosu", c: r`arp -a`, d: "Yerel ağdaki IP ve MAC eşleşmeleri. IP çakışmasında aynı IP'nin MAC'i değişir.", e: "ip cakismasi mac" },
  { id: "wifi-state", k: "ag", s: "cmd", t: "Wi-Fi bağlantısının durumu", c: r`netsh wlan show interfaces`, d: "SSID, kanal, bant ve sinyal yüzdesi.", n: "Yeni Windows 11 sürümlerinde konum hizmeti kapalıysa hata verir ya da yönetici ister.", e: "kablosuz sinyal ssid bssid" },
  { id: "wifi-profiles", k: "ag", s: "cmd", t: "Kayıtlı Wi-Fi profilleri", c: r`netsh wlan show profiles`, d: "PC'nin bildiği ağlar.", e: "kablosuz ssid" },
  { id: "wifi-report", k: "ag", s: "cmd", a: 1, t: "Wi-Fi raporu", c: r`netsh wlan show wlanreport`, d: "Son üç günün bağlanma ve kopma nedenlerini HTML rapor yapar.", n: r`Dosya: C:\ProgramData\Microsoft\Windows\WlanReport\wlan-report-latest.html`, e: "kablosuz kopuyor" },
  { id: "wifi-delete", k: "ag", s: "cmd", a: 1, y: 1, t: "Wi-Fi profilini sil", c: r`netsh wlan delete profile name="{{SSID}}"`, d: "Şifresi değişen ağa bağlanamıyorsa profili unuttur.", n: "PC o ağ üzerinden bağlıysa uzaktan silme: bir daha ulaşamazsın.", e: "kablosuz unut forget" },
  { id: "wifi-export", k: "ag", s: "cmd", a: 1, t: "Wi-Fi profilini dosyaya al", c: r`mkdir C:\Temp 2>nul & netsh wlan export profile name="{{SSID}}" folder=C:\Temp`, u: r`New-Item C:\Temp -ItemType Directory -Force | Out-Null
netsh wlan export profile name="{{SSID}}" folder=C:\Temp`, d: "Çalışan bir PC'den profili XML olarak çıkarır, diğer PC'lere dağıtmak için.", n: "Kurumsal (802.1X) profilde şifre yoktur, XML olduğu gibi başka PC'de çalışır. Ortak şifreli (PSK) ağda bu XML'deki anahtar yalnızca o PC'de çözülür.", e: "kablosuz ssid xml dagitim" },
  { id: "wifi-add", k: "ag", s: "cmd", a: 1, y: 1, t: "Wi-Fi profilini dosyadan ekle", c: r`netsh wlan add profile filename="C:\Temp\Wi-Fi-{{SSID}}.xml" user=all`, d: "Dışa aktarılan profili PC'deki tüm kullanıcılar için ekler.", e: "kablosuz ssid xml" },
  { id: "wifi-priority", k: "ag", s: "cmd", a: 1, y: 1, t: "Wi-Fi ağını ilk sıraya al", c: r`netsh wlan set profileorder name="{{SSID}}" interface="Wi-Fi" priority=1`, d: "İki ağ da kapsama alanındaysa önce buna bağlanır.", e: "kablosuz oncelik ssid gecis" },
  { id: "mtu", k: "ag", s: "cmd", t: "MTU testi", c: r`ping {{HEDEF}} -f -l 1472`, d: "\"Parçalanması gerekiyor\" derse sayıyı düşürerek dene. VPN'de bazı siteler açılıp bazıları açılmıyorsa.", e: "vpn mtu parcalama" },
  { id: "pktmon", k: "ag", s: "cmd", a: 1, y: 1, w: "kul", t: "Paket yakalama (pktmon)", c: r`mkdir C:\Temp 2>nul & pktmon start --capture --file-name C:\Temp\ag.etl & pause & pktmon stop & pktmon etl2pcap C:\Temp\ag.etl --out C:\Temp\ag.pcapng`, d: "Wireshark kurmadan trafik yakalar. Kayıt başlayınca sorunu tekrarla, sonra bir tuşa bas: kayıt durur ve Wireshark dosyasına çevrilir.", n: "Kayıt kullanıcının trafiğini içerir: haber ver, işin bitince sil.", e: "wireshark sniffer trafik" },

  // ---------- Uzak bağlantı
  { id: "cred", k: "uzak", w: "ben", t: "Admin kimliğini bir kez al", c: r`$cred = Get-Credential '{{DOMAIN}}\{{ADMIN}}'`, d: "Şifreyi bir kez sorar, pencere açık kaldıkça uzak komutlar $cred ile çalışır. Dosyaya yazmaz.", e: "credential sifre kimlik" },
  { id: "wsman", k: "uzak", w: "ben", t: "WinRM cevap veriyor mu", c: r`Test-WSMan -ComputerName {{PC}}`, d: "Cevap gelirse uzak komutlar çalışır.", n: "Hata alırsan sırayla: PC açık mı, isim doğru IP'ye mi çözülüyor, 5985 açık mı.", e: "winrm test baglanti" },
  { id: "winrm-port", k: "uzak", w: "ben", t: "WinRM portunu sına", c: r`Test-NetConnection {{PC}} -Port 5985`, d: "Test-WSMan başarısızsa sorun ağda mı serviste mi ayırır.", e: "5985 winrm firewall" },
  { id: "yol-bul", k: "uzak", w: "ben", t: "WinRM cevap vermiyor: hangi yol açık", c: r`$pc = '{{PC}}'
"DNS : $((Resolve-DnsName $pc -Type A -ErrorAction SilentlyContinue).IPAddress -join ', ')"
"Ping: $(Test-Connection $pc -Count 1 -Quiet)"
foreach ($x in @(5985, 'WinRM'), @(135, 'DCOM'), @(445, 'C$'), @(3389, 'RDP')) {
  $t = New-Object Net.Sockets.TcpClient
  $acik = try { $t.ConnectAsync($pc, $x[0]).Wait(2000) } catch { $false }
  $t.Close()
  [pscustomobject]@{ Port = $x[0]; Yol = $x[1]; Acik = $acik }
}`, d: "\"WinRM cannot complete the operation\" hatasında ilk bakılacak yer. PC mi kapalı, yalnızca WinRM mi, on saniyede ayırır. 135 True ise komutlarda WinRM'siz yolunu seç.", n: "Hepsi False ise PC kapalı, ağda değil ya da DNS eski IP'yi veriyordur; o zaman hiçbir yol çalışmaz. 5985 True olduğu hâlde hata sürüyorsa çoğunlukla kimlik ya da yetki sorunudur. 135 True ama WinRM'siz komut düşüyorsa güvenlik duvarında WMI kuralı kapalıdır.", e: "winrmoperationtimeout pssessionstatebroken psremotingtransportexception openerror cannot complete the operation invoke-command calismiyor baglanti hata port 5985 135 445 dcom alternatif" },
  { id: "winrm-dcom", k: "uzak", w: "ben", y: 1, t: "Durmuş WinRM servisini uzaktan başlat", c: r`if ($c = New-CimSession -ComputerName {{PC}} -Credential $cred -SessionOption (New-CimSessionOption -Protocol Dcom)) {
  $sv = Get-CimInstance Win32_Service -Filter "Name='WinRM'" -CimSession $c
  [pscustomobject]@{ PC = (Get-CimInstance Win32_ComputerSystem -CimSession $c).Name; WinRM = $sv.State; StartMode = $sv.StartMode }
  if ($sv.State -eq 'Stopped' -and $sv.StartMode -ne 'Disabled') { "ReturnValue: $(($sv | Invoke-CimMethod -MethodName StartService).ReturnValue)" }
  Remove-CimSession $c
}`, d: "WinRM'e DCOM (port 135) üzerinden bakar, durmuşsa başlatır. ReturnValue 0 ise başladı, Invoke-Command'ı yeniden dene.", n: "PC sütunundaki ad yazdığın PC değilse DNS seni başka PC'ye götürüyordur. Servis Disabled ise dokunmaz: bilerek kapatılmış olabilir, sistem ekibine sor. Güvenlik duvarını açmaz.", e: "winrmoperationtimeout servis durmus stopped dcom baslat" },
  { id: "netonly", k: "uzak", s: "cmd", w: "ben", t: "Admin kimliğiyle PowerShell penceresi aç", c: r`runas /netonly /user:{{DOMAIN}}\{{ADMIN}} powershell`, d: "Bu pencereden ağa giden her şey admin hesabınla gider, yereldeki işler kendi hesabınla kalır. -Credential almayan araçlar (w32tm, nltest, Invoke-GPUpdate, shutdown /m) için.", n: "Şifreyi yanlış yazsan da pencere açılır, hata ilk uzak komutta çıkar.", e: "runas farkli kullanici credential" },
  { id: "enter", k: "uzak", w: "ben", t: "Uzak PC'de komut satırı aç", c: r`Enter-PSSession -ComputerName {{PC}} -Credential $cred`, d: "Kullanıcıyı rahatsız etmeden PC'nin içinde çalışırsın. Çıkmak için exit.", n: "Buradan \\\\sunucu\\paylaşım'a erişemezsin (çift atlama). Dosyayı önce PC'ye kopyala.", e: "etsn winrm remote shell" },
  { id: "icm", k: "uzak", w: "ben", t: "Uzak PC'de tek komut çalıştır", c: r`Invoke-Command -ComputerName {{PC}} -Credential $cred -ScriptBlock { hostname }`, d: "Süslü parantezin içini değiştir. Kendi değişkenini içeride $using:degisken diye kullan.", e: "icm winrm remote" },
  { id: "session", k: "uzak", w: "ben", t: "Kalıcı oturum aç", c: r`$s = New-PSSession -ComputerName {{PC}} -Credential $cred`, d: "Aynı PC'ye birkaç iş yapacaksan. Dosya kopyalamak için de bu gerekir.", n: "Bitince kapat: Remove-PSSession $s", e: "pssession" },
  { id: "copyto", k: "uzak", w: "ben", y: 1, t: "WinRM üzerinden dosya gönder", c: r`Invoke-Command -Session $s -ScriptBlock { New-Item C:\Temp -ItemType Directory -Force | Out-Null }
Copy-Item 'C:\Temp\{{DOSYA}}' -Destination 'C:\Temp\' -ToSession $s`, d: "Paylaşım (445) kapalı olsa da WinRM açıksa çalışır. Klasör için -Recurse ekle.", n: "Büyük dosyada yavaştır. 445 açıksa C$ yolu daha hızlı.", e: "kopyala tosession" },
  { id: "copyfrom", k: "uzak", w: "ben", t: "Uzak PC'den dosya al", c: r`New-Item C:\Temp -ItemType Directory -Force | Out-Null
Copy-Item 'C:\Temp\{{DOSYA}}' -Destination 'C:\Temp\' -FromSession $s`, d: "Günlük ya da rapor çekmek için.", e: "kopyala fromsession log" },
  { id: "adminshare", k: "uzak", w: "ben", y: 1, t: "C$ yönetim paylaşımıyla dosya gönder", c: r`if (New-PSDrive -Name HedefPC -PSProvider FileSystem -Root '\\{{PC}}\C$' -Credential $cred) {
  New-Item 'HedefPC:\Temp' -ItemType Directory -Force | Out-Null
  Copy-Item 'C:\Temp\{{DOSYA}}' 'HedefPC:\Temp\'
  Remove-PSDrive HedefPC
}`, d: "Büyük dosyada en hızlı yol. Hedefte yerel admin olman ve 445'in açık olması gerekir.", e: "admin share kopyala c$" },
  { id: "doublehop", k: "uzak", w: "ben", y: 1, t: "Uzak PC paylaşımdan kendisi çeksin", c: r`Invoke-Command -ComputerName {{PC}} -Credential $cred -ScriptBlock {
  New-Item C:\Temp -ItemType Directory -Force | Out-Null
  New-PSDrive -Name P -PSProvider FileSystem -Root '{{PAYLASIM}}' -Credential $using:cred | Out-Null
  Copy-Item 'P:\{{DOSYA}}' 'C:\Temp\'
  Remove-PSDrive P
}`, d: "Uzak oturumda paylaşıma gidince çıkan \"Erişim engellendi\" hatasının (çift atlama) çözümü: kimlik bilgisini içeride yeniden verirsin.", n: "Kimlik bilgin o PC'ye gönderilir. Şüpheli ya da zararlı bulaşmış PC'de yapma.", e: "double hop access denied erisim engellendi 0x80070005" },
  { id: "cim", k: "uzak", w: "ben", t: "CIM oturumuyla bilgi çek", c: r`$c = New-CimSession -ComputerName {{PC}} -Credential $cred
Get-CimInstance Win32_OperatingSystem -CimSession $c | Select-Object PSComputerName, Caption, BuildNumber, LastBootUpTime
Remove-CimSession $c`, d: "wmic'in yerini aldı. Yeni Windows 11 sürümlerinde wmic artık kurulu gelmez.", e: "wmic wmi" },
  { id: "rdp", k: "uzak", s: "cmd", w: "ben", t: "Uzak masaüstü", c: r`mstsc /v:{{PC}}`, d: "Kullanıcının oturumu kilitlenir. Ekranı birlikte görmek için gölge oturumu kullan.", e: "rdp mstsc remote desktop" },
  { id: "shadow", k: "uzak", s: "cmd", w: "ben", t: "Kullanıcının ekranına bağlan (gölge)", c: r`mstsc /v:{{PC}} /shadow:{{OTURUM}} /control`, d: "Kullanıcı ekranda onay verir, aynı masaüstünü görürsün. Oturum numarası için quser.", n: "GPO'da gölgeleme izni ve güvenlik duvarında ilgili kural açık olmalı.", e: "shadow ekran paylasim rdp" },
  { id: "msra", k: "uzak", s: "cmd", w: "ben", t: "Uzaktan Yardım teklif et", c: r`msra /offerra {{PC}}`, d: "GPO ile açılmışsa kullanıcı onayıyla ekranına bağlanırsın.", e: "remote assistance yardim ekran" },
  { id: "compmgmt", k: "uzak", s: "cmd", w: "ben", t: "Bilgisayar Yönetimi'ni uzak PC'ye aç", c: r`compmgmt.msc /computer:\\{{PC}}`, d: "Servis, olay günlüğü ve yerel kullanıcılar tek pencerede. Konsolu admin hesabınla aç.", e: "mmc yonetim servis" },
  { id: "restart-wait", k: "uzak", w: "ben", y: 2, b: 1, t: "Yeniden başlat ve açılmasını bekle", c: r`Restart-Computer -ComputerName {{PC}} -Credential $cred -Force -Wait -For PowerShell -Timeout 900`, d: "PC geri gelip PowerShell cevap verince komut biter.", n: "-Force açık belgeleri kaydetmeden kapatır. Önce quser ile içeride biri var mı bak.", e: "reboot restart" },
  { id: "shutdown-msg", k: "uzak", s: "cmd", a: 1, y: 2, b: 1, t: "Mesajlı, gecikmeli yeniden başlatma", c: r`shutdown /r /t 600 /c "Bilgi Islem: guncelleme icin 10 dakika sonra yeniden baslayacak. Lutfen kaydedin."`, d: "Kullanıcıya 10 dakika verir.", n: "Vazgeçmek için: shutdown /a", e: "reboot kapat iptal shutdown /a" },
  { id: "msg", k: "uzak", s: "cmd", a: 1, t: "Kullanıcının ekranına mesaj yaz", c: r`msg * /time:120 "Bilgi Islem: 5 dakika sonra uzaktan baglanacagiz."`, d: "Oturumu açık olan herkese pencere çıkarır.", e: "mesaj bildirim" },
  { id: "winrm-status", k: "uzak", a: 1, w: "kul", t: "WinRM neden cevap vermiyor", c: r`Get-Service WinRM | Select-Object Status, StartType | Format-Table
winrm enumerate winrm/config/listener
Get-NetFirewallRule -Group '@FirewallAPI.dll,-30267' | Select-Object Name, Enabled, Profile | Format-Table
Get-NetConnectionProfile | Select-Object InterfaceAlias, NetworkCategory | Format-Table`, d: "PC'nin başında çalıştır: servis, dinleyici, güvenlik duvarı kuralı ve ağ profili. Ağ \"Public\" ise kural dar kapsamlıdır.", e: "winrm kapali listener public" },
  { id: "enable-psr", k: "uzak", a: 1, w: "kul", y: 2, t: "Bu PC'de WinRM'i aç", c: r`Enable-PSRemoting -Force`, d: "Servisi başlatır, dinleyiciyi ve güvenlik duvarı kuralını ekler.", n: "Bir güvenlik ayarını değiştirir. Tek PC'de sınama dışında doğrusu sistem ekibinin GPO ile açması. Önce onay al.", e: "winrm quickconfig ac" },
  { id: "wol", k: "uzak", w: "ben", t: "Kapalı PC'yi ağdan uyandır", c: r`$mac = '{{MAC}}' -replace '[^0-9A-Fa-f]'
$bayt = 0..5 | ForEach-Object { [Convert]::ToByte($mac.Substring($_ * 2, 2), 16) }
$paket = [byte[]]((,0xFF * 6) + ($bayt * 16))
$udp = New-Object System.Net.Sockets.UdpClient
$udp.EnableBroadcast = $true
[void]$udp.Send($paket, $paket.Length, '255.255.255.255', 9)
$udp.Close()`, d: "Wake-on-LAN paketi yollar. BIOS'ta ve ağ kartında açık olmalı.", n: "Yalnızca aynı ağ parçasındaki (VLAN) PC'lere ulaşır.", e: "wake on lan ac" },

  // ---------- Toplu işlem
  { id: "bulk-ou", k: "toplu", w: "ben", t: "PC listesini AD'den çıkar", c: r`Get-ADComputer -Filter 'Enabled -eq $true' -SearchBase '{{OU}}' | Select-Object -ExpandProperty Name | Sort-Object | Set-Content '{{LISTE}}'`, d: "Bir OU'daki etkin PC'leri dosyaya yazar. Listeyi elle de yapabilirsin: her satıra bir PC adı.", e: "ou liste rsat" },
  { id: "bulk-sweep", k: "toplu", w: "ben", t: "Listeyi yokla: kim açık, kimde WinRM var", c: r`New-Item C:\Temp -ItemType Directory -Force | Out-Null
$pcler = Get-Content '{{LISTE}}' | Where-Object { $_.Trim() }
$durum = foreach ($pc in $pcler) {
  [pscustomobject]@{
    PC    = $pc
    Ping  = Test-Connection $pc -Count 1 -Quiet
    WinRM = [bool](Test-WSMan $pc -ErrorAction SilentlyContinue)
  }
}
$durum | Export-Csv 'C:\Temp\durum.csv' -NoTypeInformation -Encoding UTF8
$durum | Where-Object WinRM | Select-Object -ExpandProperty PC | Set-Content 'C:\Temp\hazir.txt'
$durum`, d: "Dağıtımdan önce çalıştır. Ulaşılabilenleri hazir.txt dosyasına yazar, dağıtımı onunla yap.", e: "ping toplu envanter" },
  { id: "bulk-icm", k: "toplu", w: "ben", t: "Hepsinde çalıştır, sonuç ve hataları ayır", c: r`New-Item C:\Temp -ItemType Directory -Force | Out-Null
$sonuc = Invoke-Command -ComputerName (Get-Content '{{LISTE}}') -Credential $cred -ThrottleLimit 32 -ErrorAction SilentlyContinue -ErrorVariable hatalar -ScriptBlock {
  $v = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
  [pscustomobject]@{ Surum = $v.DisplayVersion; Derleme = "$($v.CurrentBuild).$($v.UBR)" }
}
$sonuc | Select-Object PSComputerName, Surum, Derleme | Export-Csv 'C:\Temp\sonuc.csv' -NoTypeInformation -Encoding UTF8
$hatalar | ForEach-Object { "$($_.TargetObject): $($_.Exception.Message)" } | Set-Content 'C:\Temp\hatalar.txt'`, d: "Toplu işin iskeleti. Ortadaki bloğu değiştir, başarısız PC'ler hatalar.txt dosyasında kalır.", n: "Her yeni betiği önce tek PC'de, sonra 3-5 PC'de dene.", e: "invoke-command paralel sablon envanter surum" },
  { id: "bulk-sessions", k: "toplu", w: "ben", t: "Listedeki PC'lere oturum aç", c: r`$s = New-PSSession -ComputerName (Get-Content '{{LISTE}}') -Credential $cred -ErrorAction SilentlyContinue
"$($s.Count) PC'ye baglanildi"`, d: "Alttaki dağıtım komutları bu $s değişkenini kullanır.", n: "Bitince: Remove-PSSession $s", e: "pssession toplu" },
  { id: "bulk-copy", k: "toplu", w: "ben", y: 1, t: "Dosyayı hepsine gönder", c: r`Invoke-Command -Session $s -ScriptBlock { New-Item C:\Temp -ItemType Directory -Force | Out-Null }
foreach ($x in $s) { Copy-Item 'C:\Temp\{{DOSYA}}' 'C:\Temp\' -ToSession $x }`, d: "Sunucundaki dosyayı her PC'nin C:\\Temp klasörüne koyar. Sürücü klasörü için -Recurse ekle.", e: "dagitim kopyala bas" },
  { id: "bulk-msi", k: "toplu", w: "ben", y: 1, t: "MSI'ı hepsine sessiz kur", c: r`Invoke-Command -Session $s -ScriptBlock {
  $p = Start-Process msiexec.exe -ArgumentList '/i "C:\Temp\{{DOSYA}}" /qn /norestart /L*v C:\Temp\kurulum.log' -Wait -PassThru
  [pscustomobject]@{ Kod = $p.ExitCode }
} | Select-Object PSComputerName, Kod`, d: "Önce dosyayı göndermiş ol. Her PC'nin çıkış kodunu listeler.", n: "0 tamam, 3010 tamam ama yeniden başlatma ister, 1618 başka kurulum sürüyor, 1603 genel hata (kurulum.log'a bak).", e: "dagitim program bas 1603 1618 3010 msiexec" },
  { id: "bulk-exe", k: "toplu", w: "ben", y: 1, t: "EXE'yi hepsine sessiz kur", c: r`Invoke-Command -Session $s -ScriptBlock {
  $p = Start-Process 'C:\Temp\{{DOSYA}}' -ArgumentList '/S' -Wait -PassThru
  [pscustomobject]@{ Kod = $p.ExitCode }
} | Select-Object PSComputerName, Kod`, d: "Sessiz kurulum anahtarı üreticiye göre değişir: /S, /silent, /quiet, /verysilent.", n: "Anahtar yanlışsa kurulum görünmeyen bir pencerede bekler ve komut dönmez. Önce kendi PC'nde dene.", e: "dagitim program bas silent" },
  { id: "bulk-script", k: "toplu", w: "ben", y: 1, t: "Betik dosyasını hepsinde çalıştır", c: r`Invoke-Command -ComputerName (Get-Content '{{LISTE}}') -Credential $cred -FilePath 'C:\Temp\{{BETIK}}'`, d: "Betik sende durur, kopyalamana gerek yok.", e: "ps1 filepath toplu" },
  { id: "bulk-driver", k: "toplu", w: "ben", y: 1, t: "Sürücüyü hepsine kur", c: r`Invoke-Command -Session $s -ScriptBlock { New-Item C:\Temp -ItemType Directory -Force | Out-Null }
foreach ($x in $s) { Copy-Item 'C:\Temp\surucu' 'C:\Temp\' -Recurse -Force -ToSession $x }
Invoke-Command -Session $s -ScriptBlock {
  $cikti = pnputil /add-driver 'C:\Temp\surucu\*.inf' /subdirs /install
  [pscustomobject]@{ Kod = $LASTEXITCODE; Son = $cikti | Select-Object -Last 1 }
} | Select-Object PSComputerName, Kod, Son`, d: "Üreticinin .inf paketini surucu klasörüne aç, bu komut hepsine basar. RDP ile tek tek girmenin yerine.", n: "Wi-Fi sürücüsü kurulurken bağlantı kopabilir: oturum düşse de kurulum çoğunlukla tamamlanır, sürümü sonra sorgula. 0 tamam, 259 zaten güncel, 3010 yeniden başlatma ister.", e: "wifi surucu dagitim driver 75 pc inf" },
  { id: "bulk-wifi", k: "toplu", w: "ben", y: 1, t: "Yeni Wi-Fi ağını hepsine ekle", c: r`Invoke-Command -Session $s -ScriptBlock { New-Item C:\Temp -ItemType Directory -Force | Out-Null }
foreach ($x in $s) { Copy-Item 'C:\Temp\Wi-Fi-{{SSID}}.xml' 'C:\Temp\wifi.xml' -ToSession $x }
Invoke-Command -Session $s -ScriptBlock {
  netsh wlan add profile filename="C:\Temp\wifi.xml" user=all
  netsh wlan set profileorder name="{{SSID}}" interface="Wi-Fi" priority=1
  Remove-Item C:\Temp\wifi.xml
}`, d: "Profili çalışan bir PC'den al (Ağ bölümündeki dışa aktarma), sonra hepsine ekle ve ilk sıraya koy.", n: "Eski ağı hemen silme. PC'lerin yeni ağa geçtiğini gördükten sonra sil. Kurumsal (802.1X) ağda sertifika ve kullanıcı izni de gerekir.", e: "ssid degistir kablosuz dagitim gecis" },
  { id: "bulk-job", k: "toplu", w: "ben", t: "Uzun işi arka planda yürüt", c: r`$is = Invoke-Command -ComputerName (Get-Content '{{LISTE}}') -Credential $cred -AsJob -ScriptBlock { DISM /Online /Cleanup-Image /RestoreHealth | Select-Object -Last 3 }
$is.ChildJobs | Select-Object Location, State`, d: "Pencere boşta kalır. İkinci satırla durumu izle, bitince: Receive-Job $is -Keep", n: "Pencereyi kapatırsan iş de durur.", e: "asjob job arka plan" },
  { id: "bulk-system", k: "toplu", a: 1, y: 2, t: "Betiği SYSTEM olarak bir kez çalıştır", c: r`$is = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -ExecutionPolicy Bypass -File C:\Temp\{{BETIK}}'
Register-ScheduledTask -TaskName 'BT-TekSefer' -Action $is -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
Start-ScheduledTask -TaskName 'BT-TekSefer'`, d: "WinRM oturumunda reddedilen işler için (ör. Windows Update kurulumu). Betiği önce PC'ye kopyala.", n: "Güvenlik yazılımı bunu saldırı davranışı sayabilir. Güvenlik ekibine haber verip kullan ve işin bitince görevi sil.", e: "scheduled task zamanlanmis gorev system windows update uzak" },
  { id: "bulk-system-clean", k: "toplu", a: 1, y: 1, t: "SYSTEM görevinin sonucu ve temizliği", c: r`$gorev = Get-ScheduledTaskInfo -TaskName 'BT-TekSefer'
$gorev | Select-Object LastRunTime, LastTaskResult
if ($gorev.LastTaskResult -ne 267009) { Unregister-ScheduledTask -TaskName 'BT-TekSefer' -Confirm:$false }`, d: "LastTaskResult 0 ise tamam. 267009 hâlâ çalışıyor demektir: görev silinmez, bitince yeniden çalıştır.", e: "scheduled task sil" },

  // ---------- Active Directory
  { id: "ad-status", k: "ad", w: "ben", t: "Hesabın durumu: kilit, şifre, son giriş", c: r`Get-ADUser {{KULLANICI}} -Properties LockedOut, PasswordExpired, PasswordLastSet, LastBadPasswordAttempt, BadLogonCount, LastLogonDate, AccountExpirationDate |
  Select-Object Name, Enabled, LockedOut, PasswordExpired, PasswordLastSet, LastBadPasswordAttempt, BadLogonCount, LastLogonDate, AccountExpirationDate`, d: "\"Giriş yapamıyorum\" çağrısında ilk bakılacak yer.", e: "kullanici giris yapamiyor kilitli sifre" },
  { id: "ad-netuser", k: "ad", s: "cmd", w: "ben", t: "Hesap bilgisi (RSAT olmadan)", c: r`net user {{KULLANICI}} /domain`, d: "Domain'deki her PC'de çalışır: etkin mi, şifre ne zaman bitiyor, hangi gruplarda.", e: "kullanici sifre suresi" },
  { id: "ad-unlock", k: "ad", w: "ben", y: 1, t: "Hesabın kilidini aç", c: r`Unlock-ADAccount {{KULLANICI}}`, d: "Tekrar kilitleniyorsa kaynağını bul, yoksa çağrı geri gelir.", e: "kilit unlock" },
  { id: "ad-lockout-src", k: "ad", w: "ben", t: "Hesabı hangi PC kilitliyor", c: r`$pdc = (Get-ADDomain).PDCEmulator
Get-WinEvent -ComputerName $pdc -Credential $cred -FilterHashtable @{ LogName = 'Security'; Id = 4740 } -MaxEvents 500 |
  Where-Object { $_.Properties[0].Value -eq '{{KULLANICI}}' } |
  Select-Object TimeCreated, @{n='KaynakPC';e={$_.Properties[1].Value}}`, d: "Kilitlenmenin geldiği bilgisayarı gösterir. Genelde eski şifre kalmış bir telefon, kayıtlı kimlik ya da açık unutulmuş oturumdur.", n: "Domain controller'ın güvenlik günlüğünü okuma yetkisi ister. Yetkin yoksa sistem ekibinden iste.", e: "4740 lockout surekli kilitleniyor" },
  { id: "ad-locked", k: "ad", w: "ben", t: "Şu an kilitli olan hesaplar", c: r`Search-ADAccount -LockedOut -UsersOnly | Select-Object Name, SamAccountName, LastLogonDate`, d: "Birden çok kişi aynı anda kilitliyse sorun tek kullanıcıda değildir.", e: "kilit lockout" },
  { id: "ad-reset", k: "ad", w: "ben", y: 1, t: "Şifre sıfırla, ilk girişte değiştirt", c: r`Set-ADAccountPassword {{KULLANICI}} -Reset -NewPassword (Read-Host 'Yeni sifre' -AsSecureString)
Set-ADUser {{KULLANICI}} -ChangePasswordAtLogon $true`, d: "Şifreyi ekranda göstermeden sorar.", n: "Önce arayanın kimliğini kurum prosedürüne göre doğrula. VPN ile çalışan uzak kullanıcıda PC eski şifreyi bilmeye devam eder.", e: "parola reset password" },
  { id: "ad-expiry", k: "ad", w: "ben", t: "Şifre ne zaman bitiyor", c: r`Get-ADUser {{KULLANICI}} -Properties 'msDS-UserPasswordExpiryTimeComputed' | Select-Object Name, @{n='SifreBitis';e={[datetime]::FromFileTime($_.'msDS-UserPasswordExpiryTimeComputed')}}`, d: "Boş gelirse şifresi süresizdir.", e: "parola suresi expire" },
  { id: "ad-groups", k: "ad", w: "ben", t: "Kullanıcının grupları", c: r`Get-ADPrincipalGroupMembership {{KULLANICI}} | Sort-Object Name | Select-Object Name, GroupCategory`, d: "Klasöre ya da uygulamaya erişemiyorsa.", e: "grup uyelik yetki erisim" },
  { id: "ad-compare", k: "ad", w: "ben", t: "İki kullanıcının gruplarını karşılaştır", c: r`$a = @((Get-ADPrincipalGroupMembership {{KULLANICI}}).Name)
$b = @((Get-ADPrincipalGroupMembership {{ORNEK}}).Name)
Compare-Object $a $b | Select-Object InputObject, @{n='Kimde';e={ if ($_.SideIndicator -eq '=>') { '{{ORNEK}}' } else { '{{KULLANICI}}' } }}`, d: "\"Arkadaşım girebiliyor, ben giremiyorum\" çağrısı için.", e: "yetki fark erisim" },
  { id: "ad-addgroup", k: "ad", w: "ben", y: 1, t: "Gruba ekle", c: r`Add-ADGroupMember -Identity '{{GRUP}}' -Members {{KULLANICI}}`, d: "Kullanıcı oturumu kapatıp açınca geçerli olur.", n: "Çıkarmak için Remove-ADGroupMember, aynı parametrelerle.", e: "yetki uyelik" },
  { id: "ad-disable", k: "ad", w: "ben", y: 2, t: "Hesabı devre dışı bırak", c: r`Disable-ADAccount {{KULLANICI}}`, d: "İşten ayrılan kullanıcı için. Geri almak için Enable-ADAccount.", e: "isten ayrilan pasif" },
  { id: "ad-pc", k: "ad", w: "ben", t: "Bilgisayarın AD kaydı", c: r`Get-ADComputer {{PC}} -Properties OperatingSystem, OperatingSystemVersion, LastLogonDate, IPv4Address, Description | Select-Object Name, Enabled, OperatingSystem, OperatingSystemVersion, LastLogonDate, IPv4Address, Description, DistinguishedName`, d: "PC hangi OU'da, en son ne zaman görülmüş.", e: "bilgisayar ou" },
  { id: "ad-move", k: "ad", w: "ben", y: 1, t: "Bilgisayarı başka OU'ya taşı", c: r`Get-ADComputer {{PC}} | Move-ADObject -TargetPath '{{OU}}'`, d: "Doğru GPO'ları alması için.", e: "ou tasi gpo" },
  { id: "ad-stale", k: "ad", w: "ben", t: "90 gündür görünmeyen PC'ler", c: r`Search-ADAccount -ComputersOnly -AccountInactive -TimeSpan 90.00:00:00 | Select-Object Name, LastLogonDate, Enabled | Sort-Object LastLogonDate`, d: "Envanter temizliği için aday listesi.", e: "eski bilgisayar pasif" },
  { id: "rsat", k: "ad", a: 1, y: 1, t: "AD araçlarını (RSAT) kur", c: r`Add-WindowsCapability -Online -Name 'Rsat.ActiveDirectory.DS-LDS.Tools~~~~0.0.1.0'
Add-WindowsCapability -Online -Name 'Rsat.GroupPolicy.Management.Tools~~~~0.0.1.0'`, d: "Bu bölümdeki komutların modülünü ve gpmc.msc'yi kurar. Sunucuda: Install-WindowsFeature RSAT-AD-PowerShell, GPMC", n: "WSUS ortamında 0x800f0954 verirse paket WSUS'ta yoktur, sistem ekibine sor.", e: "0x800f0954 rsat modul activedirectory dsa" },
  { id: "local-admins", k: "ad", a: 1, t: "PC'nin yerel yöneticileri", c: r`Get-LocalGroupMember -SID S-1-5-32-544 | Select-Object Name, PrincipalSource, ObjectClass`, d: "SID kullandığı için Türkçe ve İngilizce Windows'ta aynı çalışır.", n: "Silinmiş hesap kalıntısı varsa hata verir, o zaman: net localgroup Administrators (grup adı Windows diline göre değişebilir).", e: "local admin administrators yonetici" },
  { id: "local-admin-add", k: "ad", a: 1, y: 2, t: "Kullanıcıyı yerel yönetici yap", c: r`Add-LocalGroupMember -SID S-1-5-32-544 -Member '{{DOMAIN}}\{{KULLANICI}}'`, d: "Çıkarmak için Remove-LocalGroupMember, aynı parametrelerle.", n: "Onaylı talep olmadan verme. Geçici verdiysen geri almayı çağrıya not düş.", e: "local admin yetki" },
  { id: "whoami", k: "ad", s: "cmd", w: "kul", t: "Oturumdaki kullanıcı ve grupları", c: r`whoami /all`, d: "Gruba eklendi ama erişemiyorsa: grup burada görünmüyorsa oturumu kapatıp açmamıştır.", e: "yetki token grup" },
  { id: "cmdkey", k: "ad", s: "cmd", w: "kul", t: "Windows'ta kayıtlı şifreler", c: r`cmdkey /list`, d: "Sürekli kilitlenen hesapta eski şifreyle kalmış kayıtları bulur.", e: "credential manager kimlik bilgisi yoneticisi" },
  { id: "cmdkey-del", k: "ad", s: "cmd", w: "kul", y: 1, t: "Kayıtlı şifreyi sil", c: r`cmdkey /delete:{{KAYIT}}`, d: "Hedef adını üstteki listeden al. Sonraki bağlantıda yeniden sorar.", e: "credential manager" },

  // ---------- Domain, GPO, saat
  { id: "trust-test", k: "domain", a: 1, t: "Domain güven ilişkisi sağlam mı", c: r`Test-ComputerSecureChannel -Verbose`, d: "False ise PC'nin AD'deki şifresi tutmuyordur.", n: "Windows PowerShell 5.1'de çalıştır, PowerShell 7'de yok.", e: "trust relationship guven iliskisi secure channel" },
  { id: "trust-repair", k: "domain", a: 1, w: "kul", y: 1, t: "Güven ilişkisini onar", c: r`Test-ComputerSecureChannel -Repair -Credential (Get-Credential '{{DOMAIN}}\{{ADMIN}}')`, d: "PC'yi domainden çıkarıp yeniden almadan onarır. Yerel yönetici hesabıyla girip çalıştır.", n: "Güven koptuğunda WinRM de domain hesabını tanımaz, o yüzden PC başında yapılır. Saat 5 dakikadan fazla kaymışsa önce saati düzelt.", e: "trust relationship failed guven iliskisi basarisiz" },
  { id: "nltest-dc", k: "domain", s: "cmd", t: "PC hangi domain controller'ı buluyor", c: r`nltest /dsgetdc:{{FQDN}}`, d: "Hata verirse çoğunlukla DNS ayarı yanlıştır.", e: "dc logon server 1355" },
  { id: "gpupdate", k: "domain", s: "cmd", y: 1, t: "Grup ilkelerini yenile", c: r`gpupdate /force`, d: "Bazı ilkeler (yazılım, klasör yönlendirme) oturum ya da PC yeniden açılınca uygulanır.", e: "gpo politika" },
  { id: "invoke-gpupdate", k: "domain", w: "ben", y: 1, t: "Uzak PC'de ilkeleri yenile", c: r`Invoke-GPUpdate -Computer {{PC}} -RandomDelayInMinutes 0 -Force`, d: "Zamanlanmış görevle, oturum açmış kullanıcının ilkelerini de yeniler.", n: "RSAT Grup İlkesi modülü ister. Kullanıcının ekranında kısa bir pencere çıkabilir.", e: "gpo gpupdate uzak" },
  { id: "gpresult", k: "domain", s: "cmd", a: 1, w: "kul", t: "Hangi GPO'lar uygulanmış (HTML)", c: r`mkdir C:\Temp 2>nul & gpresult /h C:\Temp\gpo.html /f & start C:\Temp\gpo.html`, d: "Uygulanan ve reddedilen ilkeleri sebebiyle gösterir.", n: "Yönetici olarak başka hesapla açarsan o hesabın raporu gelir. Kullanıcı ilkeleri için kullanıcının oturumunda çalıştır.", e: "gpo rapor politika" },
  { id: "gpresult-remote", k: "domain", s: "cmd", w: "ben", t: "Uzak PC'nin GPO raporu", c: r`mkdir C:\Temp 2>nul & gpresult /s {{PC}} /user {{DOMAIN}}\{{KULLANICI}} /h C:\Temp\gpo.html /f`, d: "Kullanıcı o PC'de en az bir kez oturum açmış olmalı.", e: "gpo rapor uzak rsop" },
  { id: "gpo-pol", k: "domain", a: 1, y: 1, t: "Bozuk yerel ilke dosyasını yenile", c: r`Rename-Item "$env:windir\System32\GroupPolicy\Machine\Registry.pol" "Registry.pol.$(Get-Date -Format yyyyMMddHHmm)"
gpupdate /force`, d: "gpupdate \"kayıt defteri tabanlı ilke ayarları uygulanamadı\" diyorsa. Domain ilkeleri yeniden iner.", n: "gpedit ile elle yapılmış yerel ayarlar da sıfırlanır.", e: "registry.pol 1096 gpupdate hata" },
  { id: "time-status", k: "domain", s: "cmd", a: 1, t: "Saat nereden alınıyor", c: r`w32tm /query /status`, d: "Source satırında domain controller görünmeli. \"Local CMOS Clock\" ise eşitlenmiyordur.", e: "saat zaman ntp yanlis" },
  { id: "time-sync", k: "domain", s: "cmd", a: 1, y: 1, t: "Saati eşitle", c: r`w32tm /resync /rediscover`, d: "Kerberos 5 dakikadan fazla farkı kabul etmez; giriş ve paylaşım hataları başlar.", e: "saat zaman kerberos" },
  { id: "klist", k: "domain", s: "cmd", w: "kul", t: "Kerberos biletlerini yenile", c: r`klist purge`, d: "Grup üyeliği değişince ya da paylaşım hatasında biletleri düşürür, yenisi alınır. Görmek için: klist", e: "kerberos ticket" },
  { id: "klist-pc", k: "domain", s: "cmd", a: 1, y: 1, t: "Bilgisayar hesabının biletlerini yenile", c: r`klist -li 0x3e7 purge`, d: "PC bir AD grubuna eklendiyse yeniden başlatmadan geçerli olması için. Ardından gpupdate /force.", e: "kerberos computer group" },
  { id: "dsreg", k: "domain", s: "cmd", w: "kul", t: "Entra ID / domain katılım durumu", c: r`dsregcmd /status`, d: "AzureAdJoined, DomainJoined ve SSO için AzureAdPrt satırlarına bak. PRT NO ise Office sürekli şifre sorar.", e: "azure ad entra hybrid prt sso sifre soruyor" },
  { id: "join", k: "domain", a: 1, w: "kul", y: 2, b: 1, t: "Domain'e al", c: r`Add-Computer -DomainName {{FQDN}} -OUPath '{{OU}}' -Credential (Get-Credential '{{DOMAIN}}\{{ADMIN}}') -Restart`, d: "Doğrudan doğru OU'ya ekler, ilk açılışta ilkeleri alır.", n: "PC hemen yeniden başlar, kaydedilmemiş işler gider.", e: "domain katil ekle join" },
  { id: "rename", k: "domain", w: "ben", y: 2, b: 1, t: "Bilgisayar adını değiştir", c: r`Rename-Computer -ComputerName {{PC}} -NewName {{YENIAD}} -DomainCredential $cred -Force -Restart`, d: "AD kaydını da değiştirir ve PC'yi hemen yeniden başlatır.", e: "isim ad degistir" },

  // ---------- Oturum ve profil
  { id: "quser", k: "oturum", s: "cmd", t: "PC'de kim oturum açmış", c: r`quser`, d: "Oturum numarası, durumu ve boşta kalma süresi. Uzak işten önce bak.", e: "query user oturum session" },
  { id: "logoff", k: "oturum", s: "cmd", a: 1, y: 2, t: "Oturumu kapat", c: r`logoff {{OTURUM}}`, d: "Takılı kalmış ya da bağlantısı kesik oturum için. Numarayı quser verir.", n: "Kaydedilmemiş işler kaybolur.", e: "oturum kapat takildi" },
  { id: "profiles", k: "oturum", a: 1, t: "PC'deki kullanıcı profilleri", c: r`Get-CimInstance Win32_UserProfile -Filter 'Special=False' | Sort-Object LastUseTime | Select-Object LocalPath, LastUseTime, Loaded, SID`, d: "Kimlerin profili var, hangisi açık.", e: "profil kullanici klasoru" },
  { id: "profile-del", k: "oturum", a: 1, y: 2, t: "Bozuk profili doğru şekilde sil", c: r`Get-CimInstance Win32_UserProfile | Where-Object LocalPath -eq 'C:\Users\{{KULLANICI}}' | Remove-CimInstance -WhatIf`, d: "Klasörü ve kayıt defterindeki izini birlikte siler. Yalnızca klasörü silmek geçici profil sorununa yol açar.", n: "Önce masaüstü, belgeler ve tarayıcı verisini yedekle; geri dönüşü yok. -WhatIf yalnızca ne yapacağını gösterir, doğruysa onu silip tekrar çalıştır.", e: "gecici profil temp profile sil" },
  { id: "profile-old", k: "oturum", a: 1, y: 2, t: "Uzun süredir kullanılmayan profilleri sil", c: r`Get-CimInstance Win32_UserProfile | Where-Object { -not $_.Special -and -not $_.Loaded -and $_.LastUseTime -lt (Get-Date).AddDays(-{{ESKI}}) } | Remove-CimInstance -WhatIf`, d: "Ortak kullanılan PC'de yer açar.", n: "LastUseTime her zaman doğru değildir. Önce -WhatIf çıktısındaki listeyi gözden geçir.", e: "disk dolu profil temizlik" },
  { id: "profilelist", k: "oturum", a: 1, t: "Geçici profil sorununu teşhis et", c: r`Get-ChildItem 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList' | ForEach-Object {
  [pscustomobject]@{ Anahtar = $_.PSChildName; Klasor = $_.GetValue('ProfileImagePath'); Durum = $_.GetValue('State') }
}`, d: "Aynı SID'in bir de .bak uzantılısı varsa Windows geçici profil açıyordur.", e: "temp profile bak registry gecici profil" },
  { id: "logon-history", k: "oturum", a: 1, t: "Oturum açma ve kapama geçmişi", c: r`Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Winlogon'; Id = 7001, 7002 } -MaxEvents 30 |
  Select-Object TimeCreated, @{n='Olay';e={ if ($_.Id -eq 7001) { 'Acildi' } else { 'Kapandi' } }}, @{n='Hesap';e={ try { ([System.Security.Principal.SecurityIdentifier]$_.Properties[1].Value).Translate([System.Security.Principal.NTAccount]).Value } catch { $_.Properties[1].Value } }}`, d: "PC'yi en son kimler kullanmış.", e: "logon login gecmis kim kullandi" },
  { id: "netuse", k: "oturum", s: "cmd", w: "kul", t: "Bağlı ağ sürücüleri", c: r`net use`, d: "Hangi harf hangi paylaşıma bağlı, durumu ne.", e: "map network drive ag surucusu" },
  { id: "netuse-add", k: "oturum", s: "cmd", w: "kul", y: 1, t: "Ağ sürücüsü bağla", c: r`net use {{HARF}}: \\{{SUNUCU}}\{{PAYLASIMADI}} /persistent:yes`, d: "Oturum her açıldığında geri gelir.", n: "Yönetici penceresinde çalıştırırsan kullanıcının Gezgin'inde görünmez.", e: "map network drive ag surucusu ekle" },
  { id: "netuse-del", k: "oturum", s: "cmd", w: "kul", y: 1, t: "Tüm ağ bağlantılarını kes", c: r`net use * /delete /y`, d: "\"Aynı sunucuya birden çok kullanıcı adıyla bağlanılamaz\" (1219) hatasını çözer. Sonra sürücüleri yeniden bağla.", e: "1219 map drive" },
  { id: "explorer", k: "oturum", s: "cmd", w: "kul", y: 1, t: "Görev çubuğu / masaüstünü yeniden başlat", c: r`taskkill /f /im explorer.exe & start explorer.exe`, d: "Görev çubuğu donduysa ya da masaüstü gelmediyse. Yönetici olmayan pencerede çalıştır.", e: "explorer dondu baslat menusu acilmiyor siyah ekran" },
  { id: "startmenu", k: "oturum", w: "kul", y: 1, t: "Başlat menüsünü yeniden başlat", c: r`Stop-Process -Name StartMenuExperienceHost, SearchHost, ShellExperienceHost -Force -ErrorAction SilentlyContinue`, d: "Başlat ya da arama açılmıyorsa. Windows süreçleri kendisi yeniden açar.", e: "start menu arama acilmiyor" },

  // ---------- Yazıcı
  { id: "spooler", k: "yazici", a: 1, y: 1, t: "Takılan yazdırma kuyruğunu temizle", c: r`Stop-Service Spooler -Force
Remove-Item "$env:windir\System32\spool\PRINTERS\*" -Force -ErrorAction SilentlyContinue
Start-Service Spooler`, d: "Silinmeyen işleri siler. Bekleyen bütün yazdırmalar gider, kullanıcı yeniden gönderir.", e: "spooler yazici printer yazdirmiyor silinmiyor" },
  { id: "spooler-cmd", k: "yazici", s: "cmd", a: 1, y: 1, t: "Yazdırma kuyruğunu temizle (CMD)", c: r`net stop spooler & del /q /f "%systemroot%\System32\spool\PRINTERS\*.*" & net start spooler`, u: r`Stop-Service Spooler -Force
Remove-Item "$env:windir\System32\spool\PRINTERS\*" -Force -ErrorAction SilentlyContinue
Start-Service Spooler`, d: "Aynı işin tek satırlık CMD hali.", e: "spooler yazici printer" },
  { id: "printers", k: "yazici", t: "Yazıcıları listele", c: r`Get-Printer | Select-Object Name, DriverName, PortName, PrinterStatus, Shared`, d: "Ad, sürücü, port ve durum.", n: "Uzaktan bakınca kullanıcının kendi eklediği ağ yazıcıları görünmez, onlar kullanıcının oturumuna aittir.", e: "printer liste" },
  { id: "printjobs", k: "yazici", a: 1, y: 1, t: "Bir yazıcının işlerini sil", c: r`Get-PrintJob -PrinterName '{{YAZICI}}' | Remove-PrintJob`, d: "Yalnızca o yazıcının kuyruğunu boşaltır. Görmek için boru işaretinden sonrasını sil.", e: "kuyruk belge iptal" },
  { id: "printer-port", k: "yazici", t: "Yazıcı ağda cevap veriyor mu", c: r`Test-NetConnection {{IP}} -Port 9100`, d: "9100 kapalıysa sorun PC'de değil; yazıcı kapalı, IP'si değişmiş ya da ağdan kopmuştur.", e: "9100 yazdirmiyor offline cevrimdisi" },
  { id: "printer-add-user", k: "yazici", w: "kul", y: 1, t: "Sunucudan yazıcı ekle (bu kullanıcıya)", c: r`Add-Printer -ConnectionName '\\{{SUNUCU}}\{{YAZICI}}'`, d: "Sürücüyü yazıcı sunucusundan alır.", n: "0x0000011b ya da sürücü yönetici istiyorsa PC'ye sürücü önceden kurulmalı.", e: "0x0000011b 0x00000bcb 0x0000007c ag yazicisi ekle" },
  { id: "printer-add-all", k: "yazici", s: "cmd", a: 1, y: 1, t: "Sunucudan yazıcı ekle (PC'deki herkese)", c: r`rundll32 printui.dll,PrintUIEntry /ga /n"\\{{SUNUCU}}\{{YAZICI}}"`, u: r`rundll32 'printui.dll,PrintUIEntry' /ga '/n\\{{SUNUCU}}\{{YAZICI}}'
Start-Sleep -Seconds 5
Restart-Service Spooler -Force`, d: "Bundan sonra oturum açan her kullanıcıda görünür. Kuyruk servisi yeniden başlayınca geçerli olur.", n: "Kaldırmak için /ga yerine /gd.", e: "printui tum kullanicilar ag yazicisi" },
  { id: "printer-add-ip", k: "yazici", a: 1, y: 1, t: "IP ile yazıcı kur", c: r`Add-PrinterPort -Name 'IP_{{IP}}' -PrinterHostAddress '{{IP}}'
Add-Printer -Name '{{YAZICI}}' -DriverName '{{SURUCU}}' -PortName 'IP_{{IP}}'`, d: "PC'deki tüm kullanıcılara kurar. Sürücü önceden yüklü olmalı, adını alttaki listeden birebir al.", e: "tcp ip port yazici kur" },
  { id: "printer-drivers", k: "yazici", t: "Yüklü yazıcı sürücüleri", c: r`Get-PrinterDriver | Select-Object Name, Manufacturer, MajorVersion`, d: "MajorVersion 3 klasik, 4 yeni tür sürücüdür.", e: "driver surucu" },
  { id: "printer-remove", k: "yazici", a: 1, y: 1, t: "Yazıcıyı kaldır", c: r`Remove-Printer -Name '{{YAZICI}}'`, d: "Ayarlar ekranından silinmeyen yazıcı için.", e: "sil" },
  { id: "printer-default", k: "yazici", s: "cmd", w: "kul", y: 1, t: "Varsayılan yazıcıyı sabitle", c: r`reg add "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Windows" /v LegacyDefaultPrinterMode /t REG_DWORD /d 1 /f
rundll32 printui.dll,PrintUIEntry /y /n "{{YAZICI}}"`, d: "Windows'un varsayılanı son kullanılan yazıcıya çevirmesini kapatır, sonra istediğini seçer.", e: "varsayilan yazici degisiyor default" },
  { id: "printer-test", k: "yazici", s: "cmd", w: "kul", t: "Sınama sayfası yazdır", c: r`rundll32 printui.dll,PrintUIEntry /k /n "{{YAZICI}}"`, d: "Sınama sayfası çıkıyorsa sorun yazdırılan programdadır.", e: "test page" },
  { id: "printer-log", k: "yazici", a: 1, t: "Yazdırma hataları", c: r`Get-WinEvent -LogName 'Microsoft-Windows-PrintService/Admin' -MaxEvents 30 | Select-Object TimeCreated, Id, Message`, d: "Sürücü ve bağlantı hatalarının açıklaması.", e: "log olay" },

  // ---------- Yazılım
  { id: "apps", k: "yazilim", t: "Kurulu programlar", c: r`$yol = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
Get-ItemProperty $yol -ErrorAction SilentlyContinue | Where-Object DisplayName | Sort-Object DisplayName | Select-Object DisplayName, DisplayVersion, Publisher, InstallDate`, d: "Kayıt defterinden okur, hızlıdır.", n: "Win32_Product kullanma: her sorguda bütün MSI'ları denetleyip onarmaya kalkar.", e: "yazilim liste envanter program" },
  { id: "app-find", k: "yazilim", t: "Program kurulu mu, nasıl kaldırılır", c: r`$yol = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
Get-ItemProperty $yol -ErrorAction SilentlyContinue | Where-Object DisplayName -like '*{{UYGULAMA}}*' | Select-Object DisplayName, DisplayVersion, PSChildName, UninstallString, QuietUninstallString`, d: "Sürümü ve kaldırma komutunu verir. PSChildName süslü parantezliyse MSI ürün kodudur.", e: "uninstall string surum" },
  { id: "msi-install", k: "yazilim", s: "cmd", a: 1, y: 1, t: "MSI'ı sessiz kur", c: r`msiexec /i "C:\Temp\{{DOSYA}}" /qn /norestart /L*v C:\Temp\kurulum.log`, u: r`$p = Start-Process msiexec.exe -ArgumentList '/i "C:\Temp\{{DOSYA}}" /qn /norestart /L*v C:\Temp\kurulum.log' -Wait -PassThru
"Kod: $($p.ExitCode)"`, d: "Günlük tutar. Hatada kurulum.log içinde \"return value 3\" ara.", n: "0 tamam, 3010 yeniden başlatma ister, 1603 genel hata, 1618 başka kurulum sürüyor.", e: "1603 1618 3010 msiexec sessiz" },
  { id: "msi-remove", k: "yazilim", s: "cmd", a: 1, y: 2, t: "MSI programı sessiz kaldır", c: r`msiexec /x {{URUN}} /qn /norestart`, u: r`$p = Start-Process msiexec.exe -ArgumentList '/x {{URUN}} /qn /norestart' -Wait -PassThru
"Kod: $($p.ExitCode)"`, d: "Ürün kodunu \"Program kurulu mu\" komutundan al.", e: "uninstall kaldir" },
  { id: "winget-install", k: "yazilim", s: "cmd", w: "kul", a: 1, y: 1, t: "winget ile kur", c: r`winget install --id {{WINGET}} -e --silent --accept-package-agreements --accept-source-agreements`, d: "Kimliği bulmak için: winget search ad", n: "Uzak (WinRM) oturumda winget çoğu PC'de bulunamaz, kullanıcı oturumuna bağlıdır. --accept anahtarları lisansı kabul eder.", e: "paket yoneticisi" },
  { id: "winget-upgrade", k: "yazilim", s: "cmd", w: "kul", a: 1, y: 1, t: "winget ile güncellenebilenler", c: r`winget upgrade`, d: "Yalnızca listeler. Tek program için sonuna --id ve kimliği, hepsi için --all ekle.", e: "guncelle program" },
  { id: "appx-list", k: "yazilim", w: "kul", t: "Mağaza uygulamasını bul", c: r`Get-AppxPackage '*{{UYGULAMA}}*' | Select-Object Name, Version, PackageFullName`, d: "Hesap Makinesi, Fotoğraflar, yeni Teams gibi uygulamalar.", e: "store appx msix" },
  { id: "appx-reregister", k: "yazilim", w: "kul", y: 1, t: "Açılmayan mağaza uygulamasını yeniden kaydet", c: r`Get-AppxPackage '*{{UYGULAMA}}*' | ForEach-Object { Add-AppxPackage -DisableDevelopmentMode -Register "$($_.InstallLocation)\AppxManifest.xml" }`, d: "Uygulama açılıp kapanıyorsa ya da hiç açılmıyorsa. Veriyi silmez.", e: "hesap makinesi fotograflar store acilmiyor" },
  { id: "wsreset", k: "yazilim", s: "cmd", w: "kul", y: 1, t: "Microsoft Store önbelleğini sıfırla", c: r`wsreset.exe`, d: "Boş pencere açılır, bitince Store kendisi gelir.", e: "store magaza" },
  { id: "netfx3", k: "yazilim", s: "cmd", a: 1, y: 1, t: ".NET Framework 3.5'i ISO'dan aç", c: r`DISM /Online /Enable-Feature /FeatureName:NetFx3 /All /LimitAccess /Source:{{ISO}}:\sources\sxs`, d: "Eski muhasebe ve üretim programları ister. WSUS ortamında çevrimiçi kurulum 0x800f081f ya da 0x800f0954 verir, ISO çözer.", e: "dotnet 3.5 0x800f081f 0x800f0954" },
  { id: "features", k: "yazilim", s: "cmd", a: 1, t: "Windows özelliklerini listele", c: r`DISM /Online /Get-Features /Format:Table`, d: "Açık ve kapalı özellikler.", e: "optional features hyper-v smb1" },
  { id: "netver", k: "yazilim", t: "Yüklü .NET Framework 4 sürümü", c: r`(Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full').Release`, d: "528040 ve üstü 4.8, 533320 ve üstü 4.8.1.", e: "dotnet framework surum" },
  { id: "startup", k: "yazilim", t: "Açılışta çalışan programlar", c: r`Get-CimInstance Win32_StartupCommand | Select-Object Name, Command, Location, User`, d: "Yavaş açılan PC'de fazlalıkları bulmak için.", e: "baslangic startup yavas acilis" },
  { id: "assoc", k: "yazilim", s: "cmd", a: 1, t: "Varsayılan uygulama eşleşmelerini dışa aktar", c: r`mkdir C:\Temp 2>nul & DISM /Online /Export-DefaultAppAssociations:C:\Temp\varsayilan.xml`, d: "PDF, tarayıcı gibi varsayılanları GPO ile dağıtmak için XML üretir.", n: "Oturumu açık kullanıcının ayarını alır. PC'nin başında çalıştır.", w: "kul", e: "pdf varsayilan tarayici" },

  // ---------- Office
  { id: "outlook-safe", k: "office", s: "run", w: "kul", t: "Outlook'u güvenli kipte aç", c: r`outlook.exe /safe`, d: "Açılıyorsa sorun bir eklentidedir: Dosya > Seçenekler > Eklentiler.", e: "outlook acilmiyor eklenti addin" },
  { id: "outlook-nav", k: "office", s: "run", w: "kul", y: 1, t: "Outlook gezinti bölmesini sıfırla", c: r`outlook.exe /resetnavpane`, d: "\"Outlook penceresi açılamıyor\" hatasında. Sık kullanılan klasörler sıfırlanır.", e: "outlook acilmiyor pencere" },
  { id: "outlook-profile", k: "office", s: "run", w: "kul", t: "Outlook posta profilleri", c: r`control mlcfg32.cpl`, d: "Yeni profil açıp varsayılan yap. Eskisini, yenisi çalıştığını görmeden silme.", e: "mail profil outlook posta" },
  { id: "ost-size", k: "office", a: 1, t: "OST dosyalarının boyutu", c: r`Get-ChildItem 'C:\Users\*\AppData\Local\Microsoft\Outlook\*.ost' -Force -ErrorAction SilentlyContinue | Select-Object FullName, @{n='GB';e={[math]::Round($_.Length / 1GB, 1)}}, LastWriteTime`, d: "50 GB sınırına yaklaşan OST, Outlook'u yavaşlatır ve eşitlemeyi durdurur.", e: "outlook yavas disk dolu ost" },
  { id: "ost-rename", k: "office", w: "kul", y: 2, t: "OST'yi yeniden oluştur", c: r`Stop-Process -Name OUTLOOK -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3
Get-ChildItem "$env:LOCALAPPDATA\Microsoft\Outlook\*.ost" | Rename-Item -NewName { $_.Name + '.eski' }`, d: "Outlook açılınca posta kutusunu sunucudan yeniden indirir.", n: "Outlook'u kaydetmeden kapatır, açık taslak gider. Yalnızca Exchange / Microsoft 365 hesabında. Sunucuya gitmemiş öğeler (Giden Kutusu, \"yalnızca bu bilgisayar\" klasörleri) eski dosyada kalır, önce kontrol et. PST'ye dokunmaz.", e: "outlook esitlenmiyor bozuk ost" },
  { id: "office-ver", k: "office", t: "Office sürümü ve kanalı", c: r`Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Office\ClickToRun\Configuration' | Select-Object VersionToReport, Platform, ProductReleaseIds, UpdateChannel`, d: "32 bit mi 64 bit mi, hangi ürün kurulu.", e: "office 365 surum x64 x86" },
  { id: "office-update", k: "office", s: "cmd", w: "kul", y: 1, t: "Office'i güncelle", c: r`"%CommonProgramFiles%\microsoft shared\ClickToRun\OfficeC2RClient.exe" /update user`, d: "Güncelleme penceresini açar. Kullanıcı açık belgelerini kaydetsin.", e: "office 365 guncelle" },
  { id: "office-repair", k: "office", s: "run", w: "kul", a: 1, y: 1, t: "Office onarımını aç", c: r`appwiz.cpl`, d: "Microsoft 365'i seç > Değiştir > Hızlı Onarım. Çözmezse Çevrimiçi Onarım, o Office'i yeniden indirir.", e: "office tamir repair excel word acilmiyor" },
  { id: "office-lic", k: "office", t: "Microsoft 365 lisans durumu", w: "kul", c: r`powershell -NoProfile -ExecutionPolicy Bypass -File "$env:ProgramFiles\Microsoft Office\root\Office16\vNextDiag.ps1" -action list`, d: "Office'in hangi hesapla etkinleştiğini gösterir. 32 bit Office'te klasör Program Files (x86).", e: "aktivasyon lisans etkinlestirme" },
  { id: "teams-cache", k: "office", w: "kul", y: 1, t: "Yeni Teams önbelleğini temizle", c: r`Stop-Process -Name ms-teams -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3
Remove-Item "$env:LOCALAPPDATA\Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams\*" -Recurse -Force`, d: "Mesajlar gelmiyor, resimler açılmıyor ya da Teams donuyorsa. Mesajlar sunucudadır, silinmez.", n: "Teams'i zorla kapatır, toplantıdaysa düşer. Kullanıcının eklediği özel toplantı arka planları silinir.", e: "teams cache donuyor beyaz ekran" },
  { id: "onedrive-reset", k: "office", s: "cmd", w: "kul", y: 1, t: "OneDrive'ı sıfırla", c: r`"%localappdata%\Microsoft\OneDrive\onedrive.exe" /reset`, d: "Eşitleme takıldıysa. Dosyaları silmez, baştan tarar.", n: r`"Bulunamadı" derse: "C:\Program Files\Microsoft OneDrive\onedrive.exe" /reset. İki dakika içinde simgesi dönmezse OneDrive'ı elle aç.`, e: "onedrive esitlenmiyor sync" },
  { id: "scanpst", k: "office", s: "cmd", w: "kul", y: 1, t: "Bozuk PST'yi onar", c: r`"C:\Program Files\Microsoft Office\root\Office16\SCANPST.EXE"`, d: "Outlook'u kapat, PST'nin yedeğini al, sonra çalıştır. 32 bit Office'te Program Files (x86).", e: "pst outlook arsiv bozuk" },

  // ---------- Disk ve dosya
  { id: "disk-free", k: "disk", t: "Diskte ne kadar yer kaldı", c: r`Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | Select-Object DeviceID, @{n='ToplamGB';e={[math]::Round($_.Size / 1GB)}}, @{n='KalanGB';e={[math]::Round($_.FreeSpace / 1GB, 1)}}, @{n='KalanYuzde';e={[math]::Round(100 * $_.FreeSpace / $_.Size)}}`, d: "Yüzde 10'un altı güncellemeleri ve performansı bozar.", e: "disk dolu bos alan" },
  { id: "disk-folders", k: "disk", a: 1, t: "Yeri hangi klasör yiyor", c: r`Get-ChildItem '{{KLASOR}}' -Directory -Force -ErrorAction SilentlyContinue | ForEach-Object {
  $b = (Get-ChildItem $_.FullName -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
  [pscustomobject]@{ Klasor = $_.FullName; GB = [math]::Round($b / 1GB, 2) }
} | Sort-Object GB -Descending`, d: "Verilen klasörün altındakileri büyükten küçüğe sıralar. Büyük klasörde birkaç dakika sürer.", n: "OneDrive'da yalnızca bulutta duran dosyalar da sayılır, gerçek kullanım daha az olabilir.", e: "disk dolu treesize buyuk klasor" },
  { id: "disk-files", k: "disk", a: 1, t: "En büyük 20 dosya", c: r`Get-ChildItem C:\ -Recurse -File -Force -ErrorAction SilentlyContinue | Sort-Object Length -Descending | Select-Object -First 20 @{n='GB';e={[math]::Round($_.Length / 1GB, 2)}}, LastWriteTime, FullName`, d: "Tüm C: sürücüsünü gezer, sabır ister.", e: "disk dolu buyuk dosya" },
  { id: "temp-clean", k: "disk", a: 1, y: 1, t: "Geçici dosyaları temizle", c: r`Remove-Item "$env:windir\Temp\*", 'C:\Users\*\AppData\Local\Temp\*' -Recurse -Force -ErrorAction SilentlyContinue`, d: "Kullanımdaki dosyaları atlar.", n: "Kurulum sürerken çalıştırma. Bazı kullanıcılar Outlook'tan açtığı eki orada düzenler, kapattığından emin ol.", e: "disk dolu temp temizlik" },
  { id: "cleanmgr", k: "disk", s: "run", a: 1, w: "kul", y: 1, t: "Disk Temizleme", c: r`cleanmgr /d C: /lowdisk`, d: "Bütün kutular işaretli açılır. Eski Windows kurulumu (Windows.old) buradan silinir.", n: "\"İndirilenler\" kutusu işaretliyse kullanıcının dosyalarını siler, işaretini kaldır.", e: "disk dolu windows.old temizlik" },
  { id: "hiber-off", k: "disk", s: "cmd", a: 1, y: 1, t: "Hazırda bekletmeyi kapat, yer aç", c: r`powercfg /h off`, d: "RAM'in yarısına yakın yer açar, Hızlı Başlatma'yı da kapatır. Geri açmak için /h on.", n: "Dizüstünde pil bitince açık işler kaybolur.", e: "hiberfil.sys disk dolu hizli baslatma" },
  { id: "disk-health", k: "disk", a: 1, t: "Disk sağlığı", c: r`Get-PhysicalDisk | Select-Object FriendlyName, MediaType, HealthStatus, @{n='GB';e={[math]::Round($_.Size / 1GB)}}, @{n='Asinma';e={($_ | Get-StorageReliabilityCounter).Wear}}, @{n='Derece';e={($_ | Get-StorageReliabilityCounter).Temperature}}`, d: "HealthStatus Healthy değilse önce yedek al. Asinma SSD ömrünün kullanılan yüzdesidir.", e: "smart ssd hdd ariza yavas" },
  { id: "robocopy", k: "disk", s: "cmd", w: "kul", y: 1, t: "Klasörü güvenle kopyala (robocopy)", c: r`mkdir C:\Temp 2>nul & robocopy "{{KAYNAK}}" "{{HEDEFYOL}}" /E /COPY:DAT /DCOPY:T /R:2 /W:5 /MT:16 /XJ /LOG:C:\Temp\kopya.log /TEE`, d: "Kesilirse aynı komutla kaldığı yerden sürer. PC değişiminde veri taşımak için.", n: "/MIR kullanma: hedefte fazla olan her şeyi siler. Çıkış kodu 0-7 başarılı, 8 ve üstü hata demektir. Önce sonuna /L ekleyip prova yapabilirsin.", e: "yedek tasima kopyala profil" },
  { id: "acl", k: "disk", s: "cmd", a: 1, t: "Klasör izinlerini göster", c: r`icacls "{{KLASOR}}"`, d: "(OI)(CI) alt dosya ve klasörlere geçer, F tam denetim, M değiştirme, RX okuma.", e: "ntfs yetki izin erisim engellendi" },
  { id: "acl-grant", k: "disk", s: "cmd", a: 1, y: 2, t: "Klasöre değiştirme izni ver", c: r`icacls "{{KLASOR}}" /grant "{{DOMAIN}}\{{KULLANICI}}:(OI)(CI)M"`, d: "Alt klasörlere kalıtımla geçer.", n: "Paylaşımlarda kişiye değil gruba izin ver. Önce yedekle: icacls klasör /save C:\\Temp\\acl.txt /T /C", e: "ntfs yetki izin" },
  { id: "openfiles", k: "disk", w: "ben", t: "Paylaşımdaki dosyayı kim açık tutuyor", c: r`Get-SmbOpenFile | Where-Object Path -like '*{{DOSYA}}*' | Select-Object FileId, ClientUserName, ClientComputerName, Path`, d: "Dosya sunucusunda çalıştır. \"Başka kullanıcı tarafından kilitli\" çağrısı için.", e: "excel kilitli salt okunur smb" },
  { id: "closefile", k: "disk", w: "ben", y: 2, t: "Açık kalmış dosyayı kapat", c: r`Close-SmbOpenFile -FileId {{DOSYAID}} -Force`, d: "Kimliği üstteki komuttan al.", n: "Önce kullanıcıyı ara: kaydetmediği değişiklikler gider.", e: "excel kilitli" },
  { id: "extend", k: "disk", a: 1, y: 2, t: "C: bölümünü sonraki boş alana genişlet", c: r`Resize-Partition -DriveLetter C -Size (Get-PartitionSupportedSize -DriveLetter C).SizeMax`, d: "Büyük diske klonladıktan sonra. Boş alan C:'nin hemen sağında olmalı; arada kurtarma bölümü varsa genişlemez.", e: "disk buyut partition" },
  { id: "shadows", k: "disk", s: "cmd", a: 1, t: "Dosyanın önceki sürümleri var mı", c: r`vssadmin list shadows`, d: "Gölge kopya varsa klasöre sağ tık > Önceki sürümler ile geri alınır.", e: "silinen dosya geri getir vss" },
  { id: "hash", k: "disk", t: "Dosyanın SHA256 özeti", c: r`Get-FileHash 'C:\Temp\{{DOSYA}}' -Algorithm SHA256`, d: "İndirilen kurulum dosyasını üreticinin sitesindeki değerle karşılaştır.", e: "checksum dogrula" },

  // ---------- Donanım
  { id: "sysinfo", k: "donanim", t: "PC özeti: model, seri no, RAM, Windows", c: r`$os = Get-CimInstance Win32_OperatingSystem; $cs = Get-CimInstance Win32_ComputerSystem; $b = Get-CimInstance Win32_BIOS
[pscustomobject]@{
  PC        = $env:COMPUTERNAME
  Model     = "$($cs.Manufacturer) $($cs.Model)"
  SeriNo    = $b.SerialNumber
  BIOS      = $b.SMBIOSBIOSVersion
  CPU       = (Get-CimInstance Win32_Processor | Select-Object -First 1).Name
  RAM_GB    = [math]::Round($cs.TotalPhysicalMemory / 1GB)
  Windows   = "$($os.Caption) $((Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion').DisplayVersion) ($($os.BuildNumber))"
  SonAcilis = $os.LastBootUpTime
  Kullanici = $cs.UserName
}`, d: "Çağrıya yapıştırmalık özet. PC listesi kipinde envanter çıkarır.", e: "envanter seri numarasi serial model ram surum" },
  { id: "serial", k: "donanim", t: "Seri numarası", c: r`(Get-CimInstance Win32_BIOS).SerialNumber`, d: "Garanti sorgusu ve üretici sürücüleri için.", e: "service tag garanti" },
  { id: "badpnp", k: "donanim", t: "Sorunlu aygıtlar", c: r`Get-PnpDevice -PresentOnly | Where-Object Status -ne 'OK' | Select-Object Status, Class, FriendlyName, InstanceId`, d: "Aygıt Yöneticisi'ndeki sarı ünlemlerin listesi.", e: "device manager surucu eksik unlem" },
  { id: "driver-ver", k: "donanim", t: "Sürücü sürümü", c: r`Get-CimInstance Win32_PnPSignedDriver | Where-Object DeviceName -like '*{{AYGIT}}*' | Select-Object DeviceName, DriverVersion, DriverDate, InfName`, d: "Toplu sürücü dağıtımından sonra doğrulama için iyi.", e: "driver version wifi ekran" },
  { id: "driver-add", k: "donanim", s: "cmd", a: 1, y: 1, t: "INF sürücüsü kur", c: r`pnputil /add-driver "C:\Temp\surucu\*.inf" /subdirs /install`, d: "Klasördeki bütün sürücüleri depoya ekler, uyan aygıta kurar.", e: "driver wifi ethernet pnputil" },
  { id: "driver-list", k: "donanim", s: "cmd", a: 1, t: "Sonradan eklenen sürücü paketleri", c: r`pnputil /enum-drivers`, d: "oemXX.inf adını buradan bul.", e: "driver liste oem" },
  { id: "driver-del", k: "donanim", s: "cmd", a: 1, y: 2, t: "Sürücü paketini kaldır", c: r`pnputil /delete-driver {{INF}} /uninstall`, d: "Sorunlu sürücüyü depodan da siler, Windows yeniden kuramaz.", n: "Ağ sürücüsünü uzaktan kaldırma: PC'ye bir daha ulaşamazsın.", e: "driver sil geri al" },
  { id: "driver-export", k: "donanim", s: "cmd", a: 1, t: "Sürücüleri yedekle", c: r`mkdir C:\Temp\suruculer & pnputil /export-driver * C:\Temp\suruculer`, u: r`New-Item C:\Temp\suruculer -ItemType Directory -Force | Out-Null
pnputil /export-driver * C:\Temp\suruculer`, d: "Format öncesi ya da aynı model PC'lere basmak için.", e: "driver yedek" },
  { id: "pnp-restart", k: "donanim", a: 1, y: 1, t: "Aygıtı kapatıp aç", c: r`pnputil /restart-device '{{AYGITID}}'`, d: "Kamera, ses ya da dokunmatik takılınca PC'yi yeniden başlatmadan. Kimliği \"Sorunlu aygıtlar\" komutundan al.", n: "Windows 10 2004 ve sonrası.", e: "kamera ses usb takildi" },
  { id: "ram", k: "donanim", t: "RAM modülleri", c: r`Get-CimInstance Win32_PhysicalMemory | Select-Object DeviceLocator, @{n='GB';e={$_.Capacity / 1GB}}, ConfiguredClockSpeed, Manufacturer, PartNumber`, d: "Boş yuva var mı, hangi RAM alınmalı.", e: "bellek yukseltme" },
  { id: "monitors", k: "donanim", a: 1, t: "Bağlı monitörler ve seri numaraları", c: r`Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorID | ForEach-Object {
  [pscustomobject]@{
    Model  = -join [char[]]($_.UserFriendlyName | Where-Object { $_ })
    SeriNo = -join [char[]]($_.SerialNumberID | Where-Object { $_ })
  }
}`, d: "Masaya gitmeden demirbaş kaydı.", e: "ekran envanter demirbas" },
  { id: "battery", k: "donanim", s: "cmd", a: 1, t: "Pil raporu", c: r`mkdir C:\Temp 2>nul & powercfg /batteryreport /output C:\Temp\pil.html`, u: r`New-Item C:\Temp -ItemType Directory -Force | Out-Null
powercfg /batteryreport /output C:\Temp\pil.html`, d: "Tasarım kapasitesiyle bugünkü tam şarj kapasitesini karşılaştır. Yüzde 60'ın altı değişim adayıdır.", e: "batarya laptop sarj" },
  { id: "wake", k: "donanim", s: "cmd", a: 1, t: "PC neden uyumuyor ya da uyanıyor", c: r`powercfg /requests & powercfg /lastwake`, u: r`powercfg /requests
powercfg /lastwake`, d: "İlki uykuyu engelleyen programı, ikincisi son uyandıranı gösterir.", e: "uyku sleep guc" },
  { id: "audio", k: "donanim", a: 1, y: 1, t: "Ses servisini yeniden başlat", c: r`Restart-Service Audiosrv -Force`, d: "Ses birden kesildiyse. Çözmezse Win+R: mmsys.cpl ile varsayılan aygıta bak.", e: "ses yok hoparlor kulaklik" },
  { id: "tpm", k: "donanim", a: 1, t: "TPM ve Secure Boot", c: r`Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, LockedOut
Confirm-SecureBootUEFI`, d: "Windows 11 ve BitLocker için ikisi de gerekir. Eski BIOS kipinde ikinci satır hata verir.", e: "windows 11 uyumluluk" },

  // ---------- Performans ve servis
  { id: "cpu-now", k: "surec", t: "Şu an işlemciyi kim kullanıyor", c: r`$cekirdek = (Get-CimInstance Win32_ComputerSystem).NumberOfLogicalProcessors
Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $_.Name -notin '_Total', 'Idle' } | Sort-Object PercentProcessorTime -Descending |
  Select-Object -First 10 Name, IDProcess, @{n='CPU';e={[math]::Round($_.PercentProcessorTime / $cekirdek, 1)}}, @{n='RAM_MB';e={[math]::Round($_.WorkingSetPrivate / 1MB)}}`, d: "Görev Yöneticisi'ni açmadan anlık yüzde.", e: "yavas kasma fan cpu islemci" },
  { id: "ram-top", k: "surec", t: "Belleği en çok kullananlar", c: r`Get-Process | Group-Object Name | Select-Object Name, Count, @{n='RAM_MB';e={[math]::Round(($_.Group | Measure-Object WorkingSet64 -Sum).Sum / 1MB)}} | Sort-Object RAM_MB -Descending | Select-Object -First 15`, d: "Aynı programın bütün süreçlerini toplar (Chrome, Teams).", e: "yavas ram bellek" },
  { id: "uptime", k: "surec", t: "Ne zamandır açık", c: r`(Get-Date) - (Get-CimInstance Win32_OperatingSystem).LastBootUpTime | Select-Object Days, Hours, Minutes`, d: "\"Kapatıp açtım\" dese de günler görünebilir: Hızlı Başlatma yüzünden Kapat tam kapatmaz, Yeniden Başlat kapatır.", e: "acik kalma suresi hizli baslatma yavas" },
  { id: "kill", k: "surec", s: "cmd", a: 1, y: 2, t: "Donan programı kapat", c: r`taskkill /f /im {{SUREC}}.exe`, d: "O adla çalışan hepsini kapatır.", n: "Kaydedilmemiş işler gider.", e: "yanit vermiyor dondu" },
  { id: "svc-stopped", k: "surec", t: "Çalışması gereken ama durmuş servisler", c: r`Get-CimInstance Win32_Service -Filter "StartMode='Auto' AND State<>'Running'" | Select-Object Name, DisplayName, State, ExitCode`, d: "Birkaç tetiklemeli servisin durmuş görünmesi normaldir. ExitCode 0 değilse incele.", e: "servis durmus" },
  { id: "svc-restart", k: "surec", a: 1, y: 1, t: "Servisi yeniden başlat", c: r`Restart-Service '{{SERVIS}}' -Force -PassThru`, d: "Bağlı servisleri de yeniden başlatır.", e: "servis" },
  { id: "svc-stuck", k: "surec", a: 1, y: 2, t: "\"Durduruluyor\"da takılan servisi sonlandır", c: r`$id = (Get-CimInstance Win32_Service -Filter "Name='{{SERVIS}}'").ProcessId
Get-CimInstance Win32_Service -Filter "ProcessId=$id" | Select-Object Name, ProcessId
if ($id) { Stop-Process -Id $id -Force -Confirm }`, d: "Aynı süreci paylaşan servisleri gösterir, sonra onay sorar.", n: "Listede birden çok servis varsa hepsi kapanır. Uzak kipte onay sorusu da gelir; PC listesi kipinde kullanma.", e: "servis stopping takildi" },
  { id: "svc-auto", k: "surec", a: 1, y: 1, t: "Servisi otomatik başlat", c: r`Set-Service '{{SERVIS}}' -StartupType Automatic
Start-Service '{{SERVIS}}'`, d: "Her açılışta kendisi başlar.", e: "servis startup" },
  { id: "boottime", k: "surec", a: 1, t: "Açılış süreleri", c: r`Get-WinEvent -FilterHashtable @{ LogName = 'Microsoft-Windows-Diagnostics-Performance/Operational'; Id = 100 } -MaxEvents 10 | ForEach-Object {
  $x = ([xml]$_.ToXml()).Event.EventData.Data
  [pscustomobject]@{ Zaman = $_.TimeCreated; AcilisSn = [math]::Round(($x | Where-Object Name -eq 'BootTime').'#text' / 1000) }
}`, d: "Son açılışların saniyesi. Yavaşlama ne zaman başlamış, buradan görünür.", e: "yavas acilis boot" },
  { id: "tasks-failed", k: "surec", a: 1, t: "Hata veren zamanlanmış görevler", c: r`Get-ScheduledTask | Where-Object { $_.State -ne 'Disabled' -and $_.TaskPath -notlike '\Microsoft\*' } | Get-ScheduledTaskInfo | Where-Object LastTaskResult -ne 0 | Select-Object TaskName, LastRunTime, LastTaskResult`, d: "Windows'un kendi görevlerini dışarıda bırakır. 267011 hiç çalışmamış demektir.", e: "scheduled task gorev zamanlayici" },

  // ---------- Olay günlüğü
  { id: "errors", k: "olay", a: 1, t: "Son günlerin kritik hataları", c: r`Get-WinEvent -FilterHashtable @{ LogName = 'System', 'Application'; Level = 1, 2; StartTime = (Get-Date).AddDays(-{{GUN}}) } -MaxEvents 60 |
  Select-Object TimeCreated, LogName, ProviderName, Id, @{n='Mesaj';e={ ($_.Message -split '\r?\n')[0] }}`, d: "Sistem ve uygulama günlüğündeki hataların ilk satırı.", e: "event viewer olay goruntuleyicisi" },
  { id: "shutdowns", k: "olay", t: "Kim kapattı, neden kapandı", c: r`Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41, 1074, 6006, 6008 } -MaxEvents 20 | Select-Object TimeCreated, Id, @{n='Mesaj';e={ ($_.Message -split '\r?\n')[0] }}`, d: "1074: bir program ya da kullanıcı kapattı. 41 ve 6008: elektrik kesildi, dondu ya da çöktü. 6006: düzgün kapandı.", e: "kendi kendine kapaniyor yeniden basliyor kernel-power" },
  { id: "bsod", k: "olay", a: 1, t: "Mavi ekran kayıtları", c: r`Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-WER-SystemErrorReporting' } -MaxEvents 10 -ErrorAction SilentlyContinue | Format-List TimeCreated, Message
Get-ChildItem "$env:windir\Minidump" -ErrorAction SilentlyContinue | Select-Object Name, LastWriteTime`, d: "Hata kodlarını ve inceleme için döküm dosyalarını listeler. Kod hep aynıysa sürücü, her seferinde farklıysa RAM'den şüphelen.", e: "bsod bugcheck mavi ekran minidump cokme" },
  { id: "appcrash", k: "olay", t: "Çöken programlar", c: r`Get-WinEvent -FilterHashtable @{ LogName = 'Application'; ProviderName = 'Application Error'; Id = 1000 } -MaxEvents 15 | Select-Object TimeCreated, @{n='Program';e={$_.Properties[0].Value}}, @{n='Modul';e={$_.Properties[3].Value}}, @{n='Kod';e={$_.Properties[6].Value}}`, d: "Modül sütunu suçluyu gösterir: programın kendisi mi, bir eklenti mi, ekran kartı sürücüsü mü.", e: "crash kapaniyor excel outlook" },
  { id: "diskerr", k: "olay", t: "Disk hataları", c: r`Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 1, 2, 3; Id = 7, 51, 55, 98, 129, 153 } -MaxEvents 200 -ErrorAction SilentlyContinue | Where-Object ProviderName -match 'disk|ntfs|stor|nvme' | Select-Object TimeCreated, ProviderName, Id, LevelDisplayName, Message`, d: "7 bozuk sektör, 129 ve 153 gecikme ya da kablo, 55 bozuk dosya sistemi. Tekrarlıyorsa önce yedek.", e: "bad block ssd hdd ariza" },
  { id: "failedlogon", k: "olay", a: 1, t: "Başarısız oturum açmalar", c: r`Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4625 } -MaxEvents 20 | Select-Object TimeCreated, @{n='Hesap';e={$_.Properties[5].Value}}, @{n='Tur';e={$_.Properties[10].Value}}, @{n='KaynakPC';e={$_.Properties[13].Value}}, @{n='IP';e={$_.Properties[19].Value}}`, d: "Tur 2 klavyeden, 3 ağdan, 7 kilit ekranından, 10 RDP'den.", e: "4625 yanlis sifre login failed kilitleniyor" },
  { id: "reliability", k: "olay", s: "run", w: "kul", t: "Güvenilirlik İzleyicisi", c: r`perfmon /rel`, d: "Çökme, güncelleme ve kurulumları gün gün gösterir. \"Dün çalışıyordu\" çağrısında ne değişmiş, burada.", e: "reliability monitor ne degisti" },
  { id: "evtx", k: "olay", s: "cmd", a: 1, t: "Günlüğü dosyaya al", c: r`mkdir C:\Temp 2>nul & wevtutil epl System C:\Temp\system.evtx /ow:true`, u: r`New-Item C:\Temp -ItemType Directory -Force | Out-Null
wevtutil epl System C:\Temp\system.evtx /ow:true`, d: "Üst ekibe ya da üreticiye göndermek için. System yerine Application da yazılır.", e: "export event log" },
  { id: "errcode", k: "olay", s: "cmd", w: "ben", t: "Hata kodu ne demek", c: r`certutil -error {{KOD}}`, d: "0x80070005 gibi Windows kodlarının adını ve açıklamasını verir, internet istemez.", n: "Kısa ondalık kodlarda: net helpmsg 53", e: "hresult 0x hata kodu anlami" },

  // ---------- Güvenlik
  { id: "bl-status", k: "guvenlik", a: 1, t: "BitLocker durumu", c: r`Get-BitLockerVolume | Select-Object MountPoint, VolumeStatus, ProtectionStatus, EncryptionPercentage, EncryptionMethod`, d: "ProtectionStatus Off ise disk şifreli olsa bile koruma askıdadır.", e: "sifreleme manage-bde" },
  { id: "bl-key-ad", k: "guvenlik", w: "ben", t: "BitLocker kurtarma anahtarını AD'den bul", c: r`Get-ADObject -SearchBase (Get-ADComputer {{PC}}).DistinguishedName -Filter "objectClass -eq 'msFVE-RecoveryInformation'" -Properties 'msFVE-RecoveryPassword', whenCreated | Sort-Object whenCreated -Descending | Select-Object Name, 'msFVE-RecoveryPassword'`, d: "Name içindeki kimliğin başı, kullanıcının ekranındaki anahtar kimliğiyle aynı olmalı.", n: "Yetki ister. Anahtarı vermeden önce arayanı doğrula.", e: "recovery key mavi ekran kurtarma 48 hane" },
  { id: "bl-key-local", k: "guvenlik", a: 1, t: "Açık PC'den kurtarma anahtarını oku", c: r`(Get-BitLockerVolume -MountPoint C:).KeyProtector | Where-Object KeyProtectorType -eq 'RecoveryPassword' | Select-Object KeyProtectorId, RecoveryPassword`, d: "BIOS güncellemesi ya da anakart değişiminden önce.", n: "Anahtarı çağrıya ya da sohbete yapıştırma.", e: "recovery key" },
  { id: "bl-backup", k: "guvenlik", a: 1, y: 1, t: "Kurtarma anahtarını AD'ye yedekle", c: r`Backup-BitLockerKeyProtector -MountPoint C: -KeyProtectorId '{{ANAHTARID}}'`, d: "AD'de anahtarı görünmeyen PC için. Kimliği üstteki komuttan al.", e: "recovery key escrow" },
  { id: "bl-suspend", k: "guvenlik", a: 1, y: 1, t: "BIOS güncellemesi için BitLocker'ı askıya al", c: r`Suspend-BitLocker -MountPoint C: -RebootCount 1`, d: "Bir yeniden başlatma boyunca anahtar sormaz, sonra koruma kendisi açılır.", e: "bios update firmware" },
  { id: "defender", k: "guvenlik", t: "Defender durumu", c: r`Get-MpComputerStatus | Select-Object AMRunningMode, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated, QuickScanEndTime`, d: "AMRunningMode Passive ise asıl antivirüs başka bir üründür.", e: "antivirus virus" },
  { id: "defender-scan", k: "guvenlik", a: 1, y: 1, t: "İmzaları güncelle, hızlı tarama yap", c: r`Update-MpSignature
Start-MpScan -ScanType QuickScan`, d: "Şüpheli dosya açan kullanıcıda ilk adım.", n: "Zararlı yazılım şüphesi varsa PC'yi ağdan ayır ve güvenlik ekibine bildir. Kendi başına temizleyip kapatma.", e: "antivirus virus tarama" },
  { id: "defender-hits", k: "guvenlik", a: 1, t: "Defender ne buldu", c: r`Get-MpThreatDetection | Sort-Object InitialDetectionTime -Descending | Select-Object -First 10 InitialDetectionTime, @{n='Tehdit';e={(Get-MpThreat -ThreatID $_.ThreatID).ThreatName}}, ActionSuccess, Resources`, d: "Son tespitler ve dosya yolları.", e: "virus tehdit karantina" },
  { id: "fw", k: "guvenlik", t: "Güvenlik duvarı ve ağ profili", c: r`Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction | Format-Table
Get-NetConnectionProfile | Select-Object InterfaceAlias, Name, NetworkCategory | Format-Table`, d: "Domain PC'sinde ağ DomainAuthenticated olmalı. Public ise PC, domain controller'ı görememiştir ve kurallar sıkılaşır.", e: "firewall public domain" },
  { id: "laps", k: "guvenlik", w: "ben", t: "Yerel yönetici şifresi (Windows LAPS)", c: r`Get-LapsADPassword {{PC}} -AsPlainText | Select-Object ComputerName, Account, Password, ExpirationTimestamp`, d: "Domain'e giremeyen PC'de yerel yönetici olarak girmek için.", n: "Yetki ister ve okuma kayda geçer. İşin bitince şifreyi yenilet: Reset-LapsPassword (PC'de çalışır).", e: "laps local administrator parola" },
  { id: "certs", k: "guvenlik", a: 1, t: "Süresi yaklaşan sertifikalar", c: r`Get-ChildItem Cert:\LocalMachine\My | Where-Object NotAfter -lt (Get-Date).AddDays(60) | Select-Object Subject, NotAfter, Thumbprint`, d: "Kurumsal Wi-Fi ya da VPN birden bağlanmıyorsa.", e: "sertifika 802.1x vpn wifi" },
  { id: "activation", k: "guvenlik", s: "cmd", t: "Windows etkinleştirme durumu", c: r`cscript //nologo %windir%\System32\slmgr.vbs /dlv`, u: r`cscript //nologo "$env:windir\System32\slmgr.vbs" /dlv`, d: "Lisans türü, KMS sunucusu ve kalan süre.", e: "aktivasyon slmgr lisans kms" },
  { id: "activate", k: "guvenlik", s: "cmd", a: 1, y: 1, t: "Windows'u etkinleştirmeyi dene", c: r`cscript //nologo %windir%\System32\slmgr.vbs /ato`, u: r`cscript //nologo "$env:windir\System32\slmgr.vbs" /ato`, d: "Şirket ağında ya da VPN'deyken çalıştır.", n: "0xC004F074: KMS sunucusuna ulaşılamıyor ya da saat yanlış.", e: "aktivasyon slmgr 0xc004f074 kms" },

  // ---------- Win+R
  ...[
    ["devmgmt.msc", "Aygıt Yöneticisi", "surucu driver"], ["ncpa.cpl", "Ağ Bağlantıları", "ethernet wifi adaptor"], ["appwiz.cpl", "Programlar ve Özellikler", "kaldir uninstall"],
    ["services.msc", "Hizmetler", "servis"], ["eventvwr.msc", "Olay Görüntüleyicisi", "log event"], ["taskschd.msc", "Görev Zamanlayıcı", "scheduled task"],
    ["compmgmt.msc", "Bilgisayar Yönetimi", ""], ["diskmgmt.msc", "Disk Yönetimi", "partition bolum"], ["lusrmgr.msc", "Yerel Kullanıcılar ve Gruplar", "local admin"],
    ["gpedit.msc", "Yerel Grup İlkesi", "gpo"], ["regedit", "Kayıt Defteri", "registry"], ["dsa.msc", "AD Kullanıcıları ve Bilgisayarları", "active directory rsat"],
    ["gpmc.msc", "Grup İlkesi Yönetimi", "gpo rsat"], ["certlm.msc", "Bilgisayar sertifikaları", "certificate"], ["certmgr.msc", "Kullanıcı sertifikaları", "certificate"],
    ["wf.msc", "Gelişmiş Güvenlik Duvarı", "firewall"], ["printmanagement.msc", "Yazdırma Yönetimi", "printer"], ["control printers", "Aygıtlar ve Yazıcılar", "printer"],
    ["sysdm.cpl", "Sistem Özellikleri", "domain isim uzak masaustu"], ["inetcpl.cpl", "İnternet Seçenekleri", "proxy"], ["mmsys.cpl", "Ses aygıtları", "hoparlor mikrofon"],
    ["powercfg.cpl", "Güç Seçenekleri", "uyku"], ["timedate.cpl", "Tarih ve Saat", ""], ["optionalfeatures", "Windows Özellikleri", "net 3.5 hyper-v"],
    ["netplwiz", "Kullanıcı Hesapları", ""], ["rundll32.exe keymgr.dll,KRShowKeyMgr", "Kayıtlı kullanıcı adları ve parolalar", "credential manager sifre"],
    ["msinfo32", "Sistem Bilgisi", "bios"], ["msconfig", "Sistem Yapılandırması", "guvenli mod safe boot"], ["resmon", "Kaynak İzleyicisi", "disk cpu dosya kilitli"],
    ["winver", "Windows sürümü", "build"], ["rstrui", "Sistem Geri Yükleme", "restore"], ["mdsched", "Windows Bellek Tanılama", "ram test"],
    ["dxdiag", "DirectX tanılama", "ekran karti"], ["shell:startup", "Başlangıç klasörü", "startup"], ["%temp%", "Geçici dosyalar klasörü", "temp"],
    ["ms-settings:windowsupdate", "Ayarlar: Windows Update", "guncelleme"], ["ms-settings:printers", "Ayarlar: Yazıcılar", "printer"], ["ms-quick-assist:", "Hızlı Yardım", "quick assist uzak destek ekran"],
  ].map(([c, t, e]) => ({ id: "run-" + c.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), k: "kisayol", s: "run", w: "kul", t, c, e })),
];

// Sık gelen çağrılar: adımlar bu sırayla gösterilir.
export const CAGRI = [
  ["yavas", "Bilgisayar yavaş", ["uptime", "cpu-now", "ram-top", "disk-free", "disk-health", "boottime", "startup", "reboot-pending"]],
  ["ag-yok", "İnternet ya da ağ yok", ["adapters", "ipconfig", "portcheck", "resolve", "dns-list", "flushdns", "ip-renew", "proxy-user", "winsock"]],
  ["yazici", "Yazıcı yazdırmıyor", ["printers", "printer-port", "spooler", "printer-test", "printer-log", "printer-drivers"]],
  ["kilit", "Hesap sürekli kilitleniyor", ["ad-status", "ad-lockout-src", "failedlogon", "cmdkey", "cmdkey-del", "netuse", "quser", "ad-unlock"]],
  ["guncelleme", "Güncelleme hata veriyor", ["reboot-pending", "disk-free", "wu-history", "errcode", "dism-restore", "sfc", "wu-reset", "wu-pending"]],
  ["baglanti", "Uzak PC'ye bağlanamıyorum", ["yol-bul", "winrm-dcom", "sysinfo", "netonly", "ad-pc", "wol", "winrm-status"]],
  ["guven", "Domain güven ilişkisi koptu", ["nltest-dc", "time-status", "time-sync", "trust-test", "laps", "trust-repair"]],
  ["disk", "C: sürücüsü doldu", ["disk-free", "disk-folders", "ost-size", "profiles", "temp-clean", "cleanmgr", "dism-cleanup", "hiber-off"]],
  ["outlook", "Outlook açılmıyor", ["outlook-safe", "appcrash", "outlook-nav", "ost-size", "outlook-profile", "ost-rename", "office-repair"]],
  ["mavi", "Mavi ekran, kendi kapanıyor", ["shutdowns", "bsod", "diskerr", "disk-health", "driver-ver", "run-mdsched", "dism-sfc"]],
  ["dagitim", "Çok PC'ye sürücü ya da program bas", ["cred", "bulk-sweep", "bulk-sessions", "bulk-copy", "bulk-msi", "bulk-driver", "bulk-wifi", "driver-ver"]],
];

winrmsizEkle(KOMUTLAR);
