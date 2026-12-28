// WinRM kapalıyken aynı işi yapan karşılıklar. Anahtar komutun kimliği, değer ya metin ya da asıl komuttan türeten kural.
//   $c     DCOM oturumu: hazirla() açar ve kapatır, bağlanamazsa içerideki hiçbir satır çalışmaz
//   $pc    aracın kendi uzak parametresine giden bilgisayar adı ($c ile birlikte kullanılmaz, orada $c.ComputerName var)
// DCOM oturumu -Confirm ve -WhatIf anahtarlarını reddeder (CimCmdlets dışındakilerde): onay istenmesin diye $global:ConfirmPreference kullan, modül komutu yereldekini görmez.
// "-Credential $cred" sayfadaki kutu kapatılınca metinden silinir. İkisi de yoksa araç, pencerenin kimliğiyle çalışır.
// Burada olmayan komutun (sfc, DISM, netsh...) uzak karşılığı yoktur; sayfa bunu söyler.
const r = String.raw;

const OTURUMLU = new RegExp(r`(?<![\w-])(?:Get-(?:CimInstance|NetIPConfiguration|DnsClientServerAddress|NetAdapter|Printer|PrintJob|PrinterDriver|PhysicalDisk|PartitionSupportedSize|PnpDevice|ScheduledTask|ScheduledTaskInfo|NetFirewallProfile|NetConnectionProfile)|Set-DnsClientServerAddress|Restart-NetAdapter|Add-PrinterPort|Add-Printer|Remove-Printer|Resize-Partition|Register-ScheduledTask|Start-ScheduledTask)(?![\w-])`, "g");
const CIM = c => c.replace(OTURUMLU, x => x + " -CimSession $c");
const OLAY = c => c.replaceAll("Get-WinEvent ", () => "Get-WinEvent -ComputerName $pc -Credential $cred ");

// Defender cmdlet'leri PowerShell 7'de uyumluluk katmanından yüklenir ve DCOM oturumunu kabul etmez; sınıfları doğrudan sorulur.
const DEFENDER = "-Namespace root/Microsoft/Windows/Defender -CimSession $c";
// Paylaşım bağlanamazsa içerisi çalışmaz: önceki PC'den kalmış bir U: sürücüsü okunmasın.
const dosya = (govde, kok = r`\C$`) => r`if (New-PSDrive -Name U -PSProvider FileSystem -Root "\\$pc${kok}" -Credential $cred) {
  ${govde}
  Remove-PSDrive U
}`;
const kayit = (yontem, anahtar, ad) => `Invoke-CimMethod -CimSession $c -Namespace root/default -ClassName StdRegProv -MethodName ${yontem} -Arguments @{ sSubKeyName = ${anahtar}; sValueName = ${ad} }`;
const anahtarlar = anahtar => `(Invoke-CimMethod -CimSession $c -Namespace root/default -ClassName StdRegProv -MethodName EnumKey -Arguments @{ sSubKeyName = ${anahtar} }).sNames`;
const KLASOR = r`\$('{{KLASOR}}'.Replace(':', '$'))`;   // C:\Users -> \C$\Users
const servis = (ad, arada = "") => `$sv = Get-CimInstance Win32_Service -Filter "Name='${ad}'" -CimSession $c
$dur = $sv | Invoke-CimMethod -MethodName StopService
for ($i = 0; $i -lt 20 -and ($sv | Get-CimInstance).State -ne 'Stopped'; $i++) { Start-Sleep -Seconds 1 }
${arada}$bas = $sv | Invoke-CimMethod -MethodName StartService
$sv | Get-CimInstance | Select-Object PSComputerName, Name, State, @{n='Durdurma';e={$dur.ReturnValue}}, @{n='Baslatma';e={$bas.ReturnValue}}`;
const KUYRUK = servis("Spooler", r`Get-CimInstance CIM_DataFile -Filter "Drive='C:' AND Path='\\Windows\\System32\\spool\\PRINTERS\\'" -CimSession $c | Invoke-CimMethod -MethodName Delete | Out-Null
`);

export const WINRMSIZ = {
  // Windows onarımı, güncelleme
  "chkdsk-scan": "Repair-Volume -DriveLetter C -Scan -CimSession $c",
  "chkdsk-fr": "Repair-Volume -DriveLetter C -OfflineScanAndFix -CimSession $c",
  "sfc-log": dosya(r`Select-String -Path U:\Windows\Logs\CBS\CBS.log -Pattern '\[SR\].*(Cannot repair|corrupt)' | Select-Object -Last 30 -ExpandProperty Line`),
  "dism-log": dosya(r`Get-Content U:\Windows\Logs\DISM\dism.log -Tail 60`),
  hotfix: "Get-CimInstance Win32_QuickFixEngineering -CimSession $c | Sort-Object InstalledOn -Descending | Select-Object -First 15 HotFixID, Description, InstalledOn",
  "wu-wsus": `foreach ($v in 'WUServer', 'WUStatusServer', 'TargetGroup') {
  [pscustomobject]@{ Ayar = $v; Deger = (${kayit("GetStringValue", r`'SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate'`, "$v")}).sValue }
}`,
  "reboot-pending": `$yol = 'SOFTWARE\\Microsoft\\Windows\\CurrentVersion'
$bak = { param($k) (Invoke-CimMethod -CimSession $c -Namespace root/default -ClassName StdRegProv -MethodName EnumKey -Arguments @{ sSubKeyName = $k }).ReturnValue -eq 0 }
[pscustomobject]@{
  PC            = $c.ComputerName
  Bilesen       = & $bak "$yol\\Component Based Servicing\\RebootPending"
  WindowsUpdate = & $bak "$yol\\WindowsUpdate\\Auto Update\\RebootRequired"
  DosyaIslemi   = [bool](${kayit("GetMultiStringValue", r`'SYSTEM\CurrentControlSet\Control\Session Manager'`, "'PendingFileRenameOperations'")}).sValue
}`,
  // Ağ
  ipconfig: "Get-CimInstance Win32_NetworkAdapterConfiguration -Filter 'IPEnabled=True' -CimSession $c | Select-Object Description, IPAddress, DefaultIPGateway, DNSServerSearchOrder, DHCPServer, MACAddress",
  netip: CIM, "dns-list": CIM, "dns-reset": CIM, adapters: CIM, "adapter-restart": CIM, fw: CIM,
  flushdns: "Clear-DnsClientCache -CimSession $c",
  registerdns: "Register-DnsClient -CimSession $c",
  tcpconns: `$ad = @{}
Get-CimInstance Win32_Process -CimSession $c | ForEach-Object { $ad[$_.ProcessId] = $_.Name }
Get-NetTCPConnection -State Established -CimSession $c | Select-Object LocalPort, RemoteAddress, RemotePort, @{n='Program';e={$ad[$_.OwningProcess]}} | Sort-Object Program`,
  portuser: `Get-NetTCPConnection -LocalPort {{PORT}} -State Listen -CimSession $c | Select-Object LocalAddress, OwningProcess, @{n='Program';e={(Get-CimInstance Win32_Process -Filter "ProcessId=$($_.OwningProcess)" -CimSession $c).Name}}`,
  hosts: dosya(r`Get-Content U:\Windows\System32\drivers\etc\hosts | Where-Object { $_ -and $_ -notmatch '^\s*#' }`),
  arp: "Get-NetNeighbor -AddressFamily IPv4 -CimSession $c | Where-Object LinkLayerAddress | Select-Object InterfaceAlias, IPAddress, LinkLayerAddress, State",
  "shutdown-msg": r`shutdown /r /m \\$pc /t 600 /c "Bilgi Islem: guncelleme icin 10 dakika sonra yeniden baslayacak. Lutfen kaydedin."`,
  // Toplu işlem, AD, domain
  "bulk-system": CIM, "bulk-system-clean": `$gorev = Get-ScheduledTaskInfo -TaskName 'BT-TekSefer' -CimSession $c
$gorev | Select-Object LastRunTime, LastTaskResult
if ($gorev.LastTaskResult -ne 267009) {
  $onay = $global:ConfirmPreference; $global:ConfirmPreference = 'None'
  try { Unregister-ScheduledTask -TaskName 'BT-TekSefer' -CimSession $c } finally { $global:ConfirmPreference = $onay }
}`,
  "local-admins": `Get-CimInstance Win32_Group -Filter "LocalAccount=True AND SID='S-1-5-32-544'" -CimSession $c | Get-CimAssociatedInstance -Association Win32_GroupUser | Select-Object Domain, Name, SID`,
  "trust-test": "nltest /server:$pc /sc_query:{{DOMAIN}}",
  "nltest-dc": "nltest /server:$pc /dsgetdc:{{FQDN}}",
  gpupdate: "Invoke-GPUpdate -Computer $pc -RandomDelayInMinutes 0 -Force",
  "time-status": "w32tm /query /computer:$pc /status",
  "time-sync": "w32tm /resync /computer:$pc /rediscover",
  // Oturum
  quser: `Get-CimInstance Win32_Process -Filter "Name='explorer.exe'" -CimSession $c | Select-Object SessionId, CreationDate, @{n='Hesap';e={ $x = $_ | Invoke-CimMethod -MethodName GetOwner; "$($x.Domain)\\$($x.User)" }}`,
  logoff: "logoff {{OTURUM}} /server:$pc",
  profilelist: `$yol = 'SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\ProfileList'
${anahtarlar("$yol")} | ForEach-Object {
  [pscustomobject]@{ Anahtar = $_; Klasor = (${kayit("GetExpandedStringValue", '"$yol\\$_"', "'ProfileImagePath'")}).sValue; Durum = (${kayit("GetDWORDValue", '"$yol\\$_"', "'State'")}).uValue }
}`,
  profiles: CIM, "profile-del": CIM, "profile-old": CIM, "logon-history": OLAY,
  // Yazıcı
  spooler: KUYRUK, "spooler-cmd": KUYRUK,
  printers: CIM, printjobs: CIM, "printer-add-ip": CIM, "printer-drivers": CIM, "printer-remove": CIM, "printer-log": OLAY,
  // Yazılım, Office
  apps: "Get-CimInstance Win32_InstalledWin32Program -CimSession $c | Sort-Object Name | Select-Object Name, Version, Vendor",
  "app-find": `Get-CimInstance Win32_InstalledWin32Program -Filter "Name LIKE '%{{UYGULAMA}}%'" -CimSession $c | Select-Object Name, Version, Vendor, MsiProductCode`,
  "msi-install": r`Invoke-CimMethod -CimSession $c -ClassName Win32_Product -MethodName Install -Arguments @{ PackageLocation = 'C:\Temp\{{DOSYA}}'; Options = ''; AllUsers = $true } | Select-Object PSComputerName, ReturnValue`,
  features: "Get-CimInstance Win32_OptionalFeature -CimSession $c | Sort-Object Name | Select-Object Name, @{n='Etkin';e={$_.InstallState -eq 1}}, Caption",
  netver: `(${kayit("GetDWORDValue", r`'SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full'`, "'Release'")}).uValue`,
  startup: CIM,
  "ost-size": dosya(r`Get-ChildItem 'U:\Users\*\AppData\Local\Microsoft\Outlook\*.ost' -Force -ErrorAction SilentlyContinue | Select-Object FullName, @{n='GB';e={[math]::Round($_.Length / 1GB, 1)}}, LastWriteTime`),
  "office-ver": `foreach ($v in 'VersionToReport', 'Platform', 'ProductReleaseIds', 'UpdateChannel') {
  [pscustomobject]@{ Ayar = $v; Deger = (${kayit("GetStringValue", r`'SOFTWARE\Microsoft\Office\ClickToRun\Configuration'`, "$v")}).sValue }
}`,
  // Disk, donanım
  "disk-free": CIM, "disk-health": CIM, extend: CIM,
  "disk-folders": dosya(r`Get-ChildItem U:\ -Directory -Force -ErrorAction SilentlyContinue | ForEach-Object {
    $b = (Get-ChildItem "U:\$($_.Name)" -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
    [pscustomobject]@{ Klasor = $_.FullName; GB = [math]::Round($b / 1GB, 2) }
  } | Sort-Object GB -Descending`, KLASOR),
  "temp-clean": dosya(r`Remove-Item U:\Windows\Temp\*, U:\Users\*\AppData\Local\Temp\* -Recurse -Force -ErrorAction SilentlyContinue`),
  acl: dosya(r`(Get-Acl U:\).Access | Select-Object IdentityReference, FileSystemRights, AccessControlType, IsInherited`, KLASOR),
  shadows: "Get-CimInstance Win32_ShadowCopy -CimSession $c | Select-Object InstallDate, VolumeName, ID",
  sysinfo: r`$os = Get-CimInstance Win32_OperatingSystem -CimSession $c; $cs = Get-CimInstance Win32_ComputerSystem -CimSession $c; $b = Get-CimInstance Win32_BIOS -CimSession $c
[pscustomobject]@{
  PC        = $cs.Name
  Model     = "$($cs.Manufacturer) $($cs.Model)"
  SeriNo    = $b.SerialNumber
  BIOS      = $b.SMBIOSBIOSVersion
  CPU       = (Get-CimInstance Win32_Processor -CimSession $c | Select-Object -First 1).Name
  RAM_GB    = [math]::Round($cs.TotalPhysicalMemory / 1GB)
  Windows   = "$($os.Caption) ($($os.BuildNumber))"
  SonAcilis = $os.LastBootUpTime
  Kullanici = $cs.UserName
}`,
  serial: CIM, badpnp: CIM, "driver-ver": CIM, ram: CIM, monitors: CIM,
  audio: servis("Audiosrv"),
  tpm: `$t = Get-CimInstance Win32_Tpm -Namespace root/cimv2/Security/MicrosoftTpm -CimSession $c
[pscustomobject]@{ TPM = $t.IsEnabled_InitialValue; SpecVersion = $t.SpecVersion; SecureBoot = (${kayit("GetDWORDValue", r`'SYSTEM\CurrentControlSet\Control\SecureBoot\State'`, "'UEFISecureBootEnabled'")}).uValue -eq 1 }`,
  // Performans, servis
  "cpu-now": CIM, uptime: CIM, "svc-stopped": CIM, "tasks-failed": CIM, boottime: OLAY,
  "ram-top": "Get-CimInstance Win32_Process -CimSession $c | Group-Object Name | Select-Object Name, Count, @{n='RAM_MB';e={[math]::Round(($_.Group | Measure-Object WorkingSetSize -Sum).Sum / 1MB)}} | Sort-Object RAM_MB -Descending | Select-Object -First 15",
  kill: `Get-CimInstance Win32_Process -Filter "Name='{{SUREC}}.exe'" -CimSession $c | Invoke-CimMethod -MethodName Terminate | Select-Object PSComputerName, ReturnValue`,
  "svc-restart": servis("{{SERVIS}}"),
  "svc-stuck": `$id = (Get-CimInstance Win32_Service -Filter "Name='{{SERVIS}}'" -CimSession $c).ProcessId
Get-CimInstance Win32_Service -Filter "ProcessId=$id" -CimSession $c | Select-Object Name, ProcessId
if ($id) { Get-CimInstance Win32_Process -Filter "ProcessId=$id" -CimSession $c | Invoke-CimMethod -MethodName Terminate -Confirm }`,
  "svc-auto": `$sv = Get-CimInstance Win32_Service -Filter "Name='{{SERVIS}}'" -CimSession $c
$sv | Invoke-CimMethod -MethodName ChangeStartMode -Arguments @{ StartMode = 'Automatic' } | Select-Object PSComputerName, ReturnValue
$sv | Invoke-CimMethod -MethodName StartService | Select-Object PSComputerName, ReturnValue`,
  // Olay günlüğü
  errors: OLAY, shutdowns: OLAY, appcrash: OLAY, diskerr: OLAY, failedlogon: OLAY,
  bsod: r`Get-WinEvent -ComputerName $c.ComputerName -Credential $cred -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-WER-SystemErrorReporting' } -MaxEvents 10 -ErrorAction SilentlyContinue | Format-List TimeCreated, Message
Get-CimInstance CIM_DataFile -Filter "Drive='C:' AND Path='\\Windows\\Minidump\\'" -CimSession $c | Select-Object Name, LastModified`,
  // Güvenlik
  "bl-status": "Get-CimInstance Win32_EncryptableVolume -Namespace root/cimv2/Security/MicrosoftVolumeEncryption -CimSession $c | Select-Object DriveLetter, @{n='Koruma';e={$_.ProtectionStatus -eq 1}}, @{n='Sifreli';e={$_.ConversionStatus -eq 1}}, EncryptionMethod",
  "bl-key-local": `$v = Get-CimInstance Win32_EncryptableVolume -Namespace root/cimv2/Security/MicrosoftVolumeEncryption -Filter "DriveLetter='C:'" -CimSession $c
($v | Invoke-CimMethod -MethodName GetKeyProtectors -Arguments @{ KeyProtectorType = [uint32]3 }).VolumeKeyProtectorID | Where-Object { $_ } | ForEach-Object {
  [pscustomobject]@{ KeyProtectorId = $_; RecoveryPassword = ($v | Invoke-CimMethod -MethodName GetKeyProtectorNumericalPassword -Arguments @{ VolumeKeyProtectorID = $_ }).NumericalPassword }
}`,
  // Kayıt defterindeki Blob, sertifikanın kendisidir (Cert: sürücüsü uzak PC'yi okuyamaz).
  certs: `$yol = 'SOFTWARE\\Microsoft\\SystemCertificates\\MY\\Certificates'
${anahtarlar("$yol")} | Where-Object { $_ } | ForEach-Object {
  New-Object Security.Cryptography.X509Certificates.X509Certificate2 (, [byte[]](${kayit("GetBinaryValue", '"$yol\\$_"', "'Blob'")}).uValue)
} | Where-Object NotAfter -lt (Get-Date).AddDays(60) | Select-Object Subject, NotAfter, Thumbprint`,
  defender: `Get-CimInstance MSFT_MpComputerStatus ${DEFENDER} | Select-Object AMRunningMode, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated, QuickScanEndTime`,
  "defender-scan": `Invoke-CimMethod -ClassName MSFT_MpSignature -MethodName Update ${DEFENDER} | Select-Object PSComputerName, ReturnValue
Invoke-CimMethod -ClassName MSFT_MpScan -MethodName Start -Arguments @{ ScanType = [byte]1 } ${DEFENDER} | Select-Object PSComputerName, ReturnValue`,
  "defender-hits": `$ad = @{}
Get-CimInstance MSFT_MpThreat ${DEFENDER} | ForEach-Object { $ad[$_.ThreatID] = $_.ThreatName }
Get-CimInstance MSFT_MpThreatDetection ${DEFENDER} | Sort-Object InitialDetectionTime -Descending | Select-Object -First 10 InitialDetectionTime, @{n='Tehdit';e={$ad[$_.ThreatID]}}, ActionSuccess, Resources`,
  activation: `Get-CimInstance SoftwareLicensingProduct -Filter "PartialProductKey IS NOT NULL AND ApplicationID='55c92734-d682-4d71-983e-d6ec3f16059f'" -CimSession $c | Select-Object Name, Description, @{n='Lisansli';e={$_.LicenseStatus -eq 1}}, GracePeriodRemaining, DiscoveredKeyManagementServiceMachineName`,
  activate: r`cscript //nologo "$env:windir\System32\slmgr.vbs" $pc /ato`,
};

export function winrmsizEkle(komutlar) {
  for (const k of komutlar) {
    const m = WINRMSIZ[k.id];
    if (m) k.m = typeof m === "function" ? m(k.u || k.c) : m;
  }
}
