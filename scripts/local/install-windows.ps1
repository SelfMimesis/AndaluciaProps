[CmdletBinding()]
param([string]$ProjectRoot, [switch]$RebuildAuth, [switch]$DockerAuth)

$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT' -or $env:PROCESSOR_ARCHITECTURE -ne 'AMD64') {
    throw 'This installer targets Windows x64.'
}
if (-not $ProjectRoot) {
    $candidate = Get-Item -LiteralPath $PSScriptRoot
    while ($candidate) {
        $package = Join-Path $candidate.FullName 'package.json'
        if ((Test-Path -LiteralPath $package) -and ((Get-Content -Raw -LiteralPath $package | ConvertFrom-Json).name -eq 'andalucia-props')) { break }
        $candidate = $candidate.Parent
    }
    if (-not $candidate) { throw 'Supply -ProjectRoot pointing to the application checkout.' }
    $ProjectRoot = $candidate.FullName
}
$ProjectRoot = (Resolve-Path -LiteralPath $ProjectRoot).Path
$native = Join-Path $ProjectRoot '.tools/native-stack'
$rest = Join-Path $native 'rest'
New-Item -ItemType Directory -Force $native,$rest | Out-Null

function Test-Digest([string]$Path, [string]$Digest) {
    return (Test-Path -LiteralPath $Path -PathType Leaf) -and ((Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash -eq $Digest)
}

function Get-Archive([string]$Name, [string]$Url, [string]$Digest) {
    $archive = Join-Path $native $Name
    if (-not (Test-Digest $archive $Digest)) {
        $part = "$archive.download"
        & curl.exe --fail --show-error --silent --location --proto '=https' --retry 2 --connect-timeout 20 --max-time 500 --output $part $Url
        if ($LASTEXITCODE -ne 0 -or -not (Test-Digest $part $Digest)) { throw "Download or checksum failed for $Name" }
        Move-Item -LiteralPath $part -Destination $archive -Force
    }
    return $archive
}

function Install-ZipProgram([string]$Name,[string]$Directory,[string]$Digest,[string]$ArchiveName,[string]$Url,[string]$ArchiveDigest) {
    $binary = Join-Path $Directory $Name
    if (Test-Digest $binary $Digest) { return }
    $zip = Get-Archive $ArchiveName $Url $ArchiveDigest
    & tar.exe -xf $zip -C $Directory $Name
    if ($LASTEXITCODE -ne 0 -or -not (Test-Digest $binary $Digest)) { throw "Extraction or checksum failed for $Name" }
}

if (-not $DockerAuth) {
    # The exact package is locked in pnpm-lock.yaml. Both layouts work with pnpm.
    $pgLocations = @(
        (Join-Path $ProjectRoot 'node_modules/@embedded-postgres/windows-x64/native/bin'),
        (Join-Path $ProjectRoot 'node_modules/.pnpm/@embedded-postgres+windows-x64@17.12.0-beta.19/node_modules/@embedded-postgres/windows-x64/native/bin')
    )
    $pgBin = $pgLocations | Where-Object { Test-Path -LiteralPath (Join-Path $_ 'libpq.dll') } | Select-Object -First 1
    if (-not $pgBin) { throw 'Run pnpm install --frozen-lockfile in the project first (embedded-postgres 17.12.0-beta.19).' }
    $dllDigests = @{
        'libpq.dll' = 'd87674d536cb8fcc4897f8d6a1c8445675e33447ca0e6ebac210559029f19d04'
        'libintl-9.dll' = '87fbcee976b4b051e0f3f11a6a2fd5613b42ddb2b97716d069942828f2840d13'
        'libiconv-2.dll' = '6fce90bc8ea4b730e897e8d5bcd4cbb1e83a7f5083e1d2f82acde8c49b1ea41f'
        'libssl-3-x64.dll' = '45a45bc89cd4c6621f84da60356c64a69140bf61b027cc9858c36ea37d7f74c1'
        'libcrypto-3-x64.dll' = '8efe1edb434ea9f44f1fbb9be38374857e33666d4aab058a6413e6db566f1baf'
    }
    foreach ($name in $dllDigests.Keys) {
        $sourceDll = Join-Path $pgBin $name
        $targetDll = Join-Path $rest $name
        if (-not (Test-Digest $sourceDll $dllDigests[$name])) { throw "Unexpected PostgreSQL DLL $name" }
        if (-not (Test-Digest $targetDll $dllDigests[$name])) { Copy-Item -LiteralPath $sourceDll -Destination $targetDll -Force }
    }

    Install-ZipProgram 'postgrest.exe' $rest 'd5ed992d11573fcd3154e2f6114dec65fe436cfcd9623d8b4e23364788aac43b' 'postgrest-v16.6-windows-x86-64.zip' 'https://github.com/PostgREST/postgrest/releases/download/v16.6/postgrest-v16.6-windows-x86-64.zip' '77c9e51d7c177a8e1a1e7399f1c43ebecd4c0a895c231b58a3e524a87df115ea'
}
Install-ZipProgram 'mailpit.exe' $native '0408a79287f5fbd5a87f9c8b609b6aa7f262e497f8320cf73322273ac40edfef' 'mailpit-windows-amd64.zip' 'https://github.com/axllent/mailpit/releases/download/v1.34.0/mailpit-windows-amd64.zip' '8f080d41374bf22686606374a0a483c8563c1bf29ae078179792392ff8c911d7'

$auth = Join-Path $native 'auth.exe'
$authDigest = 'f2d723794cdda96c767f36a29fba24d8e929b13d9de320c037f5fd0ac74ce0a0'
if (-not $DockerAuth -and ($RebuildAuth -or -not (Test-Digest $auth $authDigest))) {
    $goTool = Join-Path $native 'go/bin/go.exe'
    if (-not (Test-Digest $goTool '8328d44e29aafb5779e4424c639fa18cbd0a437cf71faa0b0f1ccc7b2c6fb98c')) {
        $goZip = Get-Archive 'go1.27.4.windows-amd64.zip' 'https://go.dev/dl/go1.27.4.windows-amd64.zip' '178ab98950ac69ab25069307dc6ade79f3816e414cce95b4da166a115cde1e7e'
        & tar.exe -xf $goZip -C $native
        if ($LASTEXITCODE -ne 0 -or -not (Test-Digest $goTool '8328d44e29aafb5779e4424c639fa18cbd0a437cf71faa0b0f1ccc7b2c6fb98c')) { throw 'Go installation failed' }
    }
    $source = Join-Path $native 'auth-src'
    if (-not (Test-Path -LiteralPath $source)) {
        & git -c core.longpaths=true -c core.autocrlf=false clone --depth 1 --single-branch --branch v2.199.0 https://github.com/supabase/auth.git $source
        if ($LASTEXITCODE -ne 0) { throw 'Supabase Auth source download failed' }
    }
    $commit = & git -C $source rev-parse HEAD
    if ($LASTEXITCODE -ne 0 -or $commit -ne '0725a1d90cd9fbbb2a26f3baf18afd400a436f66') { throw 'Unexpected Supabase Auth source commit' }
    $changes = & git -C $source status --porcelain --untracked-files=all
    if ($LASTEXITCODE -ne 0 -or $changes) { throw 'A clean Supabase Auth source checkout is required' }

    # Upstream unconditionally uses Unix SO_REUSEPORT. Replace only these
    # socket options using a Go overlay. Windows uses the default TCP listener.
    $listener = Join-Path $source 'cmd/serve_cmd.go'
    $adapted = Join-Path $native 'serve_windows.go'
    $overlay = Join-Path $native 'overlay.json'
    $encoding = New-Object Text.UTF8Encoding($false)
    $original = [IO.File]::ReadAllText($listener).Replace("`r`n", "`n")
    $imports = $original.Replace("`t`"syscall`"`n", '').Replace("`t`"golang.org/x/sys/unix`"`n", '')
    $begin = $imports.IndexOf("`tlc := net.ListenConfig{")
    $end = $imports.IndexOf("`tlistener, err := lc.Listen", $begin)
    if ($begin -lt 0 -or $end -lt $begin) { throw 'Unexpected upstream TCP listener' }
    [IO.File]::WriteAllText($adapted, $imports.Substring(0, $begin) + "`tlc := net.ListenConfig{}`n" + $imports.Substring($end), $encoding)
    $replacements = @{}
    $replacements[$listener] = $adapted
    [IO.File]::WriteAllText($overlay, (@{Replace=$replacements} | ConvertTo-Json), $encoding)

    $env:GOTOOLCHAIN = 'local'
    $env:CGO_ENABLED = '0'
    $env:GOENV = 'off'
    $env:GOTELEMETRY = 'off'
    $env:GOPATH = Join-Path $native 'gp'
    $env:GOCACHE = Join-Path $native 'gc'
    $env:TEMP = Join-Path $native 'tmp'
    $env:TMP = $env:TEMP
    New-Item -Force -ItemType Directory $env:TEMP | Out-Null
    $built = Join-Path $native 'auth.ready.exe'
    Push-Location $source
    try {
        & $goTool build -mod=readonly -trimpath -buildvcs=false "-overlay=$overlay" -ldflags '-s -w -X github.com/supabase/auth/internal/utilities.Version=v2.199.0+windows.local' -o $built .
        if ($LASTEXITCODE -ne 0) { throw 'Supabase Auth build failed' }
        & $goTool mod verify
        if ($LASTEXITCODE -ne 0) { throw 'Go dependency verification failed' }
        if (-not (Test-Digest $built $authDigest)) { throw 'Unexpected local Auth build checksum' }
        if (-not (Test-Digest $auth $authDigest)) { Move-Item -LiteralPath $built -Destination $auth -Force }
    } finally { Pop-Location }
}
if (-not $DockerAuth) {
    & (Join-Path $rest 'postgrest.exe') --version
    if ($LASTEXITCODE -ne 0) { throw 'PostgREST version check failed' }
    & $auth version
    if ($LASTEXITCODE -ne 0) { throw 'Auth version check failed' }
}
& (Join-Path $native 'mailpit.exe') version --no-release-check
if ($LASTEXITCODE -ne 0) { throw 'Mailpit version check failed' }
