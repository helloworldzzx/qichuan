# Compare every frame in the default Windows icon group without loading or running an EXE.
param([string]$Icon=(Join-Path $PSScriptRoot 'qichuan.ico'))
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$release=Join-Path $root '发布包'
$meta=Get-Content -LiteralPath (Join-Path $release '版本信息.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($meta.filename -ne [IO.Path]::GetFileName($meta.filename)) {throw 'Unexpected installer path'}
$bytes=[IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $Icon).Path)
$sizes=16,20,24,32,40,48,64,96,128,256

# Ask the Windows decoder to verify the source ICO (both BMP and PNG frames).
Add-Type -AssemblyName PresentationCore
$stream=[IO.MemoryStream]::new($bytes)
try {
    $decoder=[Windows.Media.Imaging.IconBitmapDecoder]::new($stream,0,'OnLoad')
    $decoded=$decoder.Frames | Where-Object { $_.PixelWidth -eq $_.PixelHeight } |
        Select-Object -ExpandProperty PixelWidth | Sort-Object
    if (($decoded -join ',') -ne ($sizes -join ',')) {throw "ICO sizes: $decoded"}
} finally { $stream.Dispose() }

function Read-Word([int]$at) { [BitConverter]::ToUInt16($bytes,$at) }
function Read-Dword([int]$at) { [BitConverter]::ToUInt32($bytes,$at) }
function Get-IconDirectory([int]$start,[int]$stride) {
    if ((Read-Dword $start) -ne 65536 -or (Read-Word ($start+4)) -ne $sizes.Count) {throw 'Invalid icon directory'}
    $entries=@{}
    foreach ($i in 0..($sizes.Count-1)) {
        $p=$start+6+$i*$stride
        $size=if ($bytes[$p]) {[int]$bytes[$p]} else {256}
        if ($bytes[$p] -ne $bytes[$p+1] -or (Read-Word ($p+6)) -ne 32) {throw "Unexpected frame at $size px"}
        $entries.Add($size,$p)
    }
    return $entries
}

# Resource directory offsets are relative to the root. Image data uses RVAs.
function Get-ResourceNodes([int]$at) {
    $nodes=@{}
    $n=(Read-Word ($at+12))+(Read-Word ($at+14))
    for ($i=0;$i -lt $n;$i++) {
        $p=$at+16+$i*8
        $key=[int](Read-Dword $p)
        $nodes.Add($key,($rsrc+((Read-Dword ($p+4)) -band 0x7fffffff)))
    }
    return $nodes
}
function Get-ResourceData([int]$node) {
    $langs=Get-ResourceNodes $node
    if ($langs.Count -ne 1) {throw 'Expected one icon language'}
    $leaf=@($langs.Values)[0]
    return (Read-Dword $leaf)+$delta
}

$sha=[Security.Cryptography.SHA256]::Create()
try {
    $source=Get-IconDirectory 0 16
    $hashes=@{}
    foreach ($size in $sizes) {
        $p=$source[$size]
        $hashes[$size]=[BitConverter]::ToString($sha.ComputeHash($bytes,(Read-Dword ($p+12)),(Read-Dword ($p+8))))
    }
    foreach ($path in @((Join-Path $root '栖川志.exe'),(Join-Path $release $meta.filename))) {
        $bytes=[IO.File]::ReadAllBytes($path)
        $pe=Read-Dword 60
        if ((Read-Dword $pe) -ne 0x4550) {throw "Invalid PE in $path"}
        $opt=$pe+24
        $data=if ((Read-Word $opt) -eq 523) {$opt+112} else {$opt+96}
        $rva=Read-Dword ($data+16)
        $rsrc=$null
        $section=$opt+(Read-Word ($pe+20))
        for ($i=0;$i -lt (Read-Word ($pe+6));$i++) {
            $p=$section+40*$i
            $base=Read-Dword ($p+12)
            if ($rva -ge $base -and $rva -lt ($base+(Read-Dword ($p+16)))) {
                $delta=[int](Read-Dword ($p+20))-[int]$base
                $rsrc=$rva+$delta
                break
            }
        }
        if (!$rsrc) {throw "Missing resources in $path"}
        $types=Get-ResourceNodes $rsrc
        $groups=Get-ResourceNodes $types[14] # RT_GROUP_ICON
        $icons=Get-ResourceNodes $types[3]   # RT_ICON
        if ($groups.Count -ne 1) {throw "Ambiguous main icon in $path"}
        $frames=Get-IconDirectory (Get-ResourceData @($groups.Values)[0]) 14
        foreach ($size in $sizes) {
            $p=$frames[$size]
            $id=[int](Read-Word ($p+12))
            if (!$p -or !$icons[$id]) {throw "Missing $size px resource in $path"}
            $offset=Get-ResourceData $icons[$id]
            $hash=[BitConverter]::ToString($sha.ComputeHash($bytes,$offset,(Read-Dword ($p+8))))
            if ($hash -ne $hashes[$size]) {throw "Different $size px icon in $path"}
        }
        Write-Output "OK  $([IO.Path]::GetFileName($path))  $sizes px match $Icon"
    }
} finally { $sha.Dispose() }
