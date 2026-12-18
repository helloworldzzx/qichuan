# Run in the project root. Only unpack the two pinned development tools locally.
$ErrorActionPreference = 'Stop'
$base = Join-Path (Split-Path $PSScriptRoot -Parent) 'qa\installer'
New-Item -ItemType Directory -Force -Path $base | Out-Null
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
function Expand-VerifiedTool {
    param([string]$Name, [string]$Digest, [string[]]$Urls, [string]$Subdirectory)
    $file = Join-Path $base ($Name + '.zip')
    if (!(Test-Path -LiteralPath $file) -or (Get-FileHash -LiteralPath $file).Hash -ne $Digest) {
        foreach ($url in $Urls) {
            try {
                Invoke-WebRequest -UseBasicParsing -Uri $url -UserAgent 'Wget/1.21.3' -OutFile $file -TimeoutSec 45
                if ((Get-FileHash -LiteralPath $file).Hash -eq $Digest) { break }
            } catch { Write-Warning $_.Exception.Message }
        }
    }
    if ((Get-FileHash -LiteralPath $file).Hash -ne $Digest) { throw "Unexpected digest for $Name" }
    Expand-Archive -LiteralPath $file -DestinationPath (Join-Path $base $Subdirectory) -Force
    Write-Output "Verified and extracted $Name"
}

Expand-VerifiedTool -Name 'nsis-3.13' -Digest 'ba63dffc4410ee89193e1cb5a41989991bd77c61068da17e3156d136b7b0b3d8' -Subdirectory '.' -Urls @(
    'https://downloads.sourceforge.net/project/nsis/NSIS%203/3.13/nsis-3.13.zip',
    'https://fossies.org/windows/misc/nsis-3.13.zip',
    'https://master.dl.sourceforge.net/project/nsis/NSIS%203/3.13/nsis-3.13.zip?viasf=1'
)
Expand-VerifiedTool -Name 'webview2-sdk' -Digest '1b0146d842344b8462520fb38ad8eff46e52031c19b955376c227bec619faefd' -Subdirectory 'webview2-sdk' -Urls @(
    'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2365.46/microsoft.web.webview2.1.0.2365.46.nupkg'
)
foreach ($dll in 'lib/net45/Microsoft.Web.WebView2.Core.dll','lib/net45/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll') {
    $signature = Get-AuthenticodeSignature -FilePath (Join-Path $base ('webview2-sdk/' + $dll))
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,') {
        throw "Microsoft signature check failed for $dll"
    }
}
