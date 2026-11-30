$ErrorActionPreference = "Stop"
Write-Host "Administrador de Andalucia Props en este equipo. Deja iniciar.cmd abierto."
$email = Read-Host "Correo del administrador"
$secure = Read-Host "Contrasena para una cuenta nueva (8 caracteres minimo; para una cuenta ya verificada basta pulsar Intro)" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    $OutputEncoding = New-Object System.Text.UTF8Encoding($false)
    @{email=$email;password=$password} | ConvertTo-Json -Compress | node.exe scripts/local/owner.mjs
    if ($LASTEXITCODE -eq 0) { Start-Process 'http://127.0.0.1:3000/admin' }
} finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
