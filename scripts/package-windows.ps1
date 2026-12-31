# Rebuild the current-user x64 installer from Tauri's generated NSIS script.
# Supply a 64-bit NSIS 3.13 compiler with matching amd64-unicode plugins and stubs.
param(
    [Parameter(Mandatory)][string]$Compiler,
    [Parameter(Mandatory)][string]$NsisDirectory,
    [Parameter(Mandatory)][string]$ReleaseDirectory
)
$ErrorActionPreference = 'Stop'
$compilerPath = (Resolve-Path -LiteralPath $Compiler).Path
$release = (Resolve-Path -LiteralPath $ReleaseDirectory).Path
$nsisRoot = (Resolve-Path -LiteralPath $NsisDirectory).Path
$previousNsis = $env:NSISDIR
Push-Location -LiteralPath (Join-Path $release 'nsis\x64')
try {
    $env:NSISDIR = $nsisRoot
    $source = Get-Content -LiteralPath 'installer.nsi' -Raw -Encoding UTF8
    if (!$source.Contains('!define INSTALLMODE "currentUser"')) { throw 'Expected currentUser installation' }
    $source = $source.Replace('x86-unicode','amd64-unicode')
    # Tauri 2.13 uses a misspelled fallback key. Provide the localized text explicitly.
    foreach ($language in 'TradChinese') {
        $strings = Get-Content -LiteralPath "$language.nsh" -Raw -Encoding UTF8
        Set-Content -LiteralPath "$language.nsh" -Encoding UTF8 -Value ($strings.Replace('{{product_name}}','${PRODUCTNAME}'))
        $translation = Select-String -LiteralPath "$language.nsh" -Pattern '^LangString chooseHowToInstall ' -Encoding UTF8
        $fallback = $translation.Line.Replace('chooseHowToInstall','choowHowToInstall')
        $source = ([regex]'LangString choowHowToInstall 0 ""').Replace($source,
            [System.Text.RegularExpressions.MatchEvaluator]{param($match) $fallback}, 1)
    }
    Set-Content -LiteralPath 'desktop.nsi' -Value $source -Encoding UTF8
    & $compilerPath /INPUTCHARSET UTF8 /V3 desktop.nsi
    if ($LASTEXITCODE -ne 0) { throw "NSIS failed with status $LASTEXITCODE" }
    Get-FileHash -LiteralPath 'nsis-output.exe' -Algorithm SHA256
} finally {
    $env:NSISDIR = $previousNsis
    Pop-Location
}
