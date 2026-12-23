$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$instance = Join-Path $root '.local'
& (Join-Path $PSScriptRoot 'protect-workspace.ps1')
function Assert-Stopped {
    $listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
    if ($listeners | Where-Object { $_.Port -in 45479,45480,45482,45483,45484,45485,55479,55480,55482,55483,55484,55485 }) {
        throw 'Cierra iniciar.cmd y espera a que se detengan los servicios del almacén.'
    }
    if (Get-CimInstance Win32_Process -Filter "Name='postgres.exe'" |
        Where-Object { $_.CommandLine -like "*$instance\postgres*" }) {
        throw 'PostgreSQL sigue usando la carpeta del almacén.'
    }
}
Assert-Stopped
$files = @('postgres', 'media', 'instance.json')
if (Test-Path -LiteralPath (Join-Path $instance 'mailpit.auth')) { $files += 'mailpit.auth' }
$snapshot = Join-Path (Join-Path $instance 'backups') ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0,8))
foreach ($name in $files) {
    $source = Get-Item -Force -LiteralPath (Join-Path $instance $name)
    if (($source.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
        ($source.PSIsContainer -and (Get-ChildItem -LiteralPath $source.FullName -Recurse -Force -Attributes ReparsePoint | Select-Object -First 1))) {
        throw "Hay enlaces de sistema en $name. Revisa los destinos antes de copiar."
    }
}
New-Item -ItemType Directory -Path $snapshot | Out-Null
foreach ($name in $files) {
    Copy-Item -LiteralPath (Join-Path $instance $name) -Destination $snapshot -Recurse
}
Copy-Item -LiteralPath (Join-Path $root '.env.local') -Destination (Join-Path $snapshot 'app.env')
$media = Join-Path $instance 'media'
$digests = @{}
foreach ($dirName in @('migration', 'uploads')) {
    $folder = Join-Path $media $dirName
    if (Test-Path -LiteralPath $folder) {
        foreach ($photo in (Get-ChildItem -LiteralPath $folder -File -Filter '*.webp')) {
            $digests[$dirName + '/' + $photo.Name] = (Get-FileHash -LiteralPath $photo.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
        }
    }
}
$digests | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $snapshot 'media-sha256.json') -Encoding UTF8
Assert-Stopped
Set-Content -LiteralPath (Join-Path $snapshot 'COMPLETE') -Value 'Copia finalizada' -Encoding UTF8
Write-Output $snapshot
