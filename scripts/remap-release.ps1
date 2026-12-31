# Dot-source before tauri build. Keep Cargo arguments containing spaces intact.
$cargoRoot = if ($env:CARGO_HOME) { $env:CARGO_HOME } else { Join-Path $HOME '.cargo' }
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$flags = if ($env:CARGO_ENCODED_RUSTFLAGS) {
    @($env:CARGO_ENCODED_RUSTFLAGS -split [char]31)
} elseif ($env:RUSTFLAGS) {
    @($env:RUSTFLAGS -split '\s+' | Where-Object { $_ })
}
$env:CARGO_ENCODED_RUSTFLAGS = (@($flags | Where-Object { $_ }) + @(
    "--remap-path-prefix=$HOME=/local"
    "--remap-path-prefix=$cargoRoot=/build/cargo"
    "--remap-path-prefix=$cargoRoot\registry\src=/deps"
    "--remap-path-prefix=$projectRoot=/app"
    "--remap-path-prefix=/rustc=/std"
)) -join [char]31
# Run python scripts/clean-release.py on the unsigned binary before package-windows.ps1.
