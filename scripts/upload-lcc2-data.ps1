# Upload LCC2 folders to production (run on a PC that holds the scan data).
# Requires the same XSERVER_* env vars as deploy-xserver-production.ps1

param(
    [Parameter(Mandatory = $true)]
    [string]$LocalRoot,

    [string]$RemoteBase = '~/mmh-virtual.jp/public_html/school-3dgs-metaverse/data'
)

$ErrorActionPreference = 'Stop'

if (-not $env:XSERVER_SSH_PRIVATE_KEY) { throw 'XSERVER_SSH_PRIVATE_KEY is not set' }
if (-not $env:XSERVER_SERVER_ID) { throw 'XSERVER_SERVER_ID is not set' }

$user = if ($env:XSERVER_USER_NAME) { $env:XSERVER_USER_NAME } else { 'buildtc' }
$hostName = $env:XSERVER_SERVER_ID
$port = if ($env:XSERVER_SSH_PORT) { $env:XSERVER_SSH_PORT } else { '10022' }

$ver02 = Join-Path $LocalRoot 'ver02\lcc2-result'
$ver03 = Join-Path $LocalRoot 'ver03\lcc2-result'
foreach ($p in @($ver02, $ver03)) {
    if (-not (Test-Path $p)) { throw "Missing folder: $p" }
}

$keyFile = Join-Path $env:TEMP ("xserver-upload-key-{0}" -f [guid]::NewGuid())
[System.IO.File]::WriteAllText($keyFile, ($env:XSERVER_SSH_PRIVATE_KEY -replace "`r`n", "`n").Trim() + "`n")
icacls $keyFile /inheritance:r /grant:r "$($env:USERNAME):(R)" | Out-Null

$scp = 'C:\Program Files\Git\usr\bin\scp.exe'
if (-not (Test-Path $scp)) { $scp = 'scp' }

$remote = "${user}@${hostName}:${RemoteBase}/"
$opts = @('-r', '-P', $port, '-i', $keyFile, '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=accept-new')

try {
    & $scp @opts ($ver02) ($remote + 'ver02/')
    if ($LASTEXITCODE -ne 0) { throw "scp ver02 failed: $LASTEXITCODE" }
    & $scp @opts ($ver03) ($remote + 'ver03/')
    if ($LASTEXITCODE -ne 0) { throw "scp ver03 failed: $LASTEXITCODE" }
    Write-Output 'LCC2 upload finished.'
}
finally {
    Remove-Item -Force $keyFile -ErrorAction SilentlyContinue
}