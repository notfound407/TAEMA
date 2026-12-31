fn main() {
    let manifest = tauri_build::AppManifest::new().commands(&["open_bilibili", "bili_player", "music_status", "music_cover", "music_control"]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("Cannot configure desktop permissions");
}
