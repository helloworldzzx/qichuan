param(
    [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{16}$')][string]$Id,
    [Parameter(Mandatory=$true)][string]$Version,
    [Parameter(Mandatory=$true)][string]$GameHash
)
$ErrorActionPreference='Stop'
$root=Join-Path (Split-Path $PSScriptRoot -Parent) ('qa\installer\verify-'+$Id)
$app=Join-Path $root '应用'
$exe=Join-Path $app '栖川志.exe'
$remove=Join-Path $app '卸载栖川志.exe'
$installer=Join-Path $root 'Qichuan-Test.exe'
$previous=Join-Path $root 'Previous.exe'
$key='HKCU:\Software\QichuanInstallerTest-'+$Id
$desktop=Join-Path $root '桌面'
$menu=Join-Path $root '菜单'
$testData=Join-Path $root 'qa\desktop-test'
if ((Test-Path -LiteralPath $key) -or (Test-Path -LiteralPath $app)) {throw 'Test must use a fresh isolated folder.'}
New-Item -ItemType Directory -Path $desktop,$menu -Force | Out-Null

function Invoke-VerifiedProcess([string]$Path,[string]$Arguments,[int]$Expected=0) {
    $p=Start-Process -FilePath $Path -ArgumentList $Arguments -WorkingDirectory $root -WindowStyle Hidden -PassThru
    if(!$p.WaitForExit(65000)){throw "Timeout $Path"}
    if ($p.ExitCode -ne $Expected) {
        $log=Join-Path $testData 'error.log'
        if(Test-Path -LiteralPath $log){Get-Content -LiteralPath $log -Tail 15}
        throw "Exit $($p.ExitCode) (expected $Expected) for $Path"
    }
}
function Assert-Installed([string]$Label) {
    if ((Get-ItemProperty -LiteralPath $key).DisplayVersion -ne $Label){throw "Wrong version in registry $Label"}
    $sha=[System.Security.Cryptography.SHA256]::Create()
    try { $digest=[System.BitConverter]::ToString($sha.ComputeHash([IO.File]::ReadAllBytes($exe))).Replace('-','') }
    finally { $sha.Dispose() }
    if ($digest -ne $GameHash) {throw 'Game hash mismatch'}
    $names=Get-ChildItem -LiteralPath $app
    if ($names.Count -ne 3 -or !(Test-Path -LiteralPath $remove) -or !(Test-Path -LiteralPath (Join-Path $app '第三方声明.txt'))){throw 'Unexpected installation contents'}
    $shell=New-Object -ComObject WScript.Shell
    foreach($dir in @($desktop,$menu)){
        $link=$shell.CreateShortcut((Join-Path $dir '栖川志.lnk'))
        if($link.TargetPath -ne $exe){throw "Wrong shortcut in $dir"}
    }
}
try {
Invoke-VerifiedProcess $previous '/S'
Assert-Installed '2.0.0'
Write-Output 'OK  Previous label installed with start menu and desktop shortcuts'
Invoke-VerifiedProcess $exe '--verify'
$profile=Join-Path $testData 'profile'
$saved=Join-Path $testData 'index.html'
if (!(Test-Path -LiteralPath $profile) -or (Get-Item -LiteralPath $saved).Length -gt 2048){throw 'Incorrect profile or bootstrap'}
$proof=(Get-Item -LiteralPath $profile).CreationTimeUtc
[System.IO.File]::WriteAllText((Join-Path $testData 'verify-resume'),'Expect a saved village with two expansions')
Write-Output 'OK  Installed app ran offline in a fresh WebView2 profile'
Invoke-VerifiedProcess $installer '/S'
Assert-Installed $Version
Invoke-VerifiedProcess $previous '/S' 13
Assert-Installed $Version
Write-Output 'OK  Upgraded, refused downgrade and retained the current binary'
Invoke-VerifiedProcess $exe '--verify'
Write-Output 'OK  Reopened the three-village save and confirmed both expansion destinations'
# NSIS uses a temporary uninstaller process. Observe the final state instead
# of assuming the parent's exit code means the child already finished.
Invoke-VerifiedProcess $remove '/S'
for($n=0;$n -lt 100 -and (Test-Path -LiteralPath $app);$n++){Start-Sleep -Milliseconds 150}
if ((Test-Path -LiteralPath $app) -or (Test-Path -LiteralPath $key) -or (Get-ChildItem -LiteralPath $desktop,$menu -Force)){throw 'Uninstall left application files or registry entries'}
if ((Get-Item -LiteralPath $profile).CreationTimeUtc -ne $proof -or !(Test-Path -LiteralPath $saved)){throw 'Profile changed during uninstall'}
Write-Output 'OK  Uninstalled, removed shortcuts and program entry, retained the profile'
Invoke-VerifiedProcess $installer '/S'
Assert-Installed $Version
Invoke-VerifiedProcess $exe '--verify'
Write-Output 'OK  Reinstalled and resumed the original three-village save again'
Invoke-VerifiedProcess $remove '/S'
for($n=0;$n -lt 100 -and (Test-Path -LiteralPath $app);$n++){Start-Sleep -Milliseconds 150}
if((Test-Path -LiteralPath $key) -or (Test-Path -LiteralPath $app)) {throw 'Final cleanup failed'}
} finally {
    if((Test-Path -LiteralPath $key) -and (Test-Path -LiteralPath $remove)){
        Invoke-VerifiedProcess $remove '/S'
    }
}
