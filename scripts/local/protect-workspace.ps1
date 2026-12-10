$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$manifest = Get-Content -Raw -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json
if ($manifest.name -ne 'andalucia-props') { throw 'Carpeta de proyecto inesperada.' }

# The private local database, binaries and launch scripts share this checkout.
$owner = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
$trusted = @($owner.Value, 'S-1-5-18', 'S-1-5-32-544')
$acl = Get-Acl -LiteralPath $root
$grants = @($acl.GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier]) |
    Where-Object { $_.AccessControlType -eq 'Allow' })
if (!$acl.AreAccessRulesProtected -or @($grants | Where-Object { $_.IdentityReference.Value -notin $trusted }).Count -or
    @($trusted | Where-Object { $_ -notin $grants.IdentityReference.Value }).Count) {
    $private = New-Object System.Security.AccessControl.DirectorySecurity
    $private.SetAccessRuleProtection($true,$false)
    foreach ($sid in $trusted) {
        $identity = New-Object System.Security.Principal.SecurityIdentifier($sid)
        $rule = New-Object System.Security.AccessControl.FileSystemAccessRule($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
        $private.AddAccessRule($rule)
    }
    Set-Acl -LiteralPath $root -AclObject $private
}
foreach ($name in @('.local','.local/instance.json','.env.local','scripts/local/owner.mjs','supabase/migrations','.tools/native-stack/rest/postgrest.exe')) {
    $path = Join-Path $root $name
    if (Test-Path -LiteralPath $path) {
        $rules = (Get-Acl -LiteralPath $path).GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier])
        if ($rules | Where-Object { $_.AccessControlType -eq 'Allow' -and $_.IdentityReference.Value -notin $trusted }) {
            throw "Se mantienen permisos no privados en $name. Revisa las ACL antes de iniciar el almacén."
        }
    }
}
