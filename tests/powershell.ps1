# Komutları çalıştırmadan denetler: sözdizimi, cmdlet adı, parametre adları ve WinRM'siz komutta uzak oturumun unutulmadığı. Kullanım: powershell -File tests\powershell.ps1 <dok.json>
param([Parameter(Mandatory)][string]$Dosya)
$kayit = Get-Content $Dosya -Raw -Encoding UTF8 | ConvertFrom-Json
$hata = 0; $yok = @{}; $bilgi = @{}
$yerelde = 'New-CimSessionOption', 'Remove-CimSession', 'New-ScheduledTaskAction', 'Start-Sleep', 'Get-Date', 'New-PSDrive', 'Remove-PSDrive', 'New-Object'
foreach ($k in $kayit) {
  $t = $null; $e = $null
  $agac = [System.Management.Automation.Language.Parser]::ParseInput($k.metin, [ref]$t, [ref]$e)
  foreach ($x in $e) { $hata++; "SOZDIZIMI $($k.id) [$($k.kip)]: $($x.Message)" }
  if ($k.kip -notin 'yerel', 'winrmsiz-uzak', 'surec-uzak') { continue }
  foreach ($c in $agac.FindAll({ param($n) $n -is [System.Management.Automation.Language.CommandAst] }, $true)) {
    $ad = $c.GetCommandName()
    if (-not $ad -or $ad -notmatch '^[A-Za-z]+-[A-Za-z]+$') { continue }
    if (-not $bilgi.ContainsKey($ad)) { $bilgi[$ad] = Get-Command $ad -ErrorAction SilentlyContinue }
    $b = $bilgi[$ad]
    if (-not $b) { $yok[$ad] = $k.id; continue }
    # Oturum verilmeyen komut sessizce kendi PC'nde çalışır. Borudan gelen nesne oturumunu yanında taşır.
    if ($k.kip -eq 'winrmsiz-uzak' -and $ad -notin $yerelde) {
      $verilen = @($c.CommandElements | Where-Object { $_ -is [System.Management.Automation.Language.CommandParameterAst] } | ForEach-Object ParameterName)
      $boruda = $c.Parent -is [System.Management.Automation.Language.PipelineAst] -and $c.Parent.PipelineElements.IndexOf($c) -gt 0
      if (-not $boruda -and -not ($verilen | Where-Object { $_ -in 'CimSession', 'ComputerName', 'Computer' }) -and $c.Extent.Text -notmatch 'U:\\') { $hata++; "OTURUMSUZ $($k.id): $($c.Extent.Text)" }
    }
    foreach ($p in $c.CommandElements | Where-Object { $_ -is [System.Management.Automation.Language.CommandParameterAst] }) {
      $es = @($b.Parameters.Keys | Where-Object { $_ -like "$($p.ParameterName)*" }) + @($b.Parameters.Values | ForEach-Object Aliases | Where-Object { $_ -eq $p.ParameterName })
      if (-not $es.Count) { $hata++; "PARAMETRE $($k.id): $ad -$($p.ParameterName)" }
    }
  }
}
"PS $($PSVersionTable.PSVersion): $($kayit.Count) metin, $hata hata"
if ($yok.Count) { "Bu PC'de olmayan cmdlet'ler: " + (($yok.Keys | Sort-Object) -join ', ') }
exit [int]($hata -gt 0)
