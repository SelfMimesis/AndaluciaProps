param([Parameter(Mandatory = $true)][string]$ArchivePath)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$target = Join-Path $PSScriptRoot '../../public/fonts/md-ui'
$weights = [ordered]@{ Thin = 200; Light = 300; Regular = 400; Medium = 500; Semibold = 600; Bold = 700; Black = 800; Ultra = 900 }
$archive = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $ArchivePath).Path)
try {
    [void][IO.Directory]::CreateDirectory($target)
    $rules = foreach ($family in 'MD UI', 'MD UI XS', 'MD UI XL') {
        foreach ($weight in $weights.Keys) {
            foreach ($style in 'normal', 'italic') {
                $cut = $weight
                if ($style -eq 'italic') {
                    $cut = if ($weight -eq 'Regular') { 'Italic' } else { $weight + 'Italic' }
                }
                $name = $family.Replace(' ', '') + 'Trial-' + $cut + '.otf'
                $entry = $archive.GetEntry("Mass-Driver Trial Fonts/MD UI/$family/OTF/$name")
                if (!$entry) { throw "Missing MD UI font: $name" }
                [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path $target $name), $true)
                "@font-face { font-family: '$family'; src: url('./$name') format('opentype'); font-style: $style; font-weight: $($weights[$weight]); font-display: swap; }"
            }
        }
    }
    [IO.File]::WriteAllLines((Join-Path $target 'faces.css'), [string[]]$rules)
} finally {
    $archive.Dispose()
}
