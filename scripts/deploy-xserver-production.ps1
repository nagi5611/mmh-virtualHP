# Deploy mmh-virtual.jp public_html from origin/main (dynamic data protected).
# Requires env: XSERVER_SSH_PRIVATE_KEY, XSERVER_SERVER_ID
# Optional env: XSERVER_USER_NAME (default buildtc)

$ErrorActionPreference = 'Stop'

if (-not $env:XSERVER_SSH_PRIVATE_KEY) { throw 'XSERVER_SSH_PRIVATE_KEY is not set' }
if (-not $env:XSERVER_SERVER_ID) { throw 'XSERVER_SERVER_ID is not set' }

$user = if ($env:XSERVER_USER_NAME) { $env:XSERVER_USER_NAME } else { 'buildtc' }
$hostName = $env:XSERVER_SERVER_ID
$port = if ($env:XSERVER_SSH_PORT) { $env:XSERVER_SSH_PORT } else { '10022' }

$keyFile = Join-Path $env:TEMP ("xserver-deploy-key-{0}" -f [guid]::NewGuid())
[System.IO.File]::WriteAllText($keyFile, ($env:XSERVER_SSH_PRIVATE_KEY -replace "`r`n", "`n").Trim() + "`n")
icacls $keyFile /inheritance:r /grant:r "$($env:USERNAME):(R)" | Out-Null

$remoteScript = @'
set -euo pipefail
cd ~/mmh-virtual.jp/public_html
git fetch origin main
if [ -x scripts/xserver-deploy-remote.sh ]; then
  bash scripts/xserver-deploy-remote.sh
elif [ -f scripts/xserver-deploy-remote.sh ]; then
  bash scripts/xserver-deploy-remote.sh
else
  git show origin/main:scripts/xserver-deploy-remote.sh | bash
fi
test -f school-3dgs-metaverse/index.html && echo deploy_ok=school-3dgs-metaverse
'@

$logFile = Join-Path $env:TEMP 'xserver-deploy.log'
$bashPath = 'C:\Program Files\Git\bin\bash.exe'
$remoteB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($remoteScript))

$sshCmd = "ssh -i ""$keyFile"" -p $port -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o LogLevel=ERROR ${user}@${hostName} ""bash -lc 'echo $remoteB64 | base64 -d | bash'"""

try {
    & $bashPath -lc "$sshCmd" 2>&1 | Tee-Object -FilePath $logFile
    if ($LASTEXITCODE -ne 0) { throw "SSH deploy failed with exit $LASTEXITCODE" }
    Get-Content $logFile
}
finally {
    Remove-Item -Force $keyFile -ErrorAction SilentlyContinue
}