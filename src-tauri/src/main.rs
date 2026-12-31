#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod bili;
mod cloud_music;
mod cloud_metadata;
mod music;
mod player;

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager,
};

fn restore(app: &AppHandle) {
    if let Some(window) = app.get_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            bili::open_bilibili, player::bili_player,
            music::music_status, music::music_cover, music::music_control
        ])
        .plugin(tauri_plugin_single_instance::init(|app, _, _| restore(app)))
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let config = app.config().app.windows.first().ok_or("Missing main window")?;
            let main = tauri::WebviewWindowBuilder::from_config(app, config)?
                .auto_resize()
                .initialization_script_for_all_frames(include_str!("bilibili.js"))
                .build()?;
            app.manage(main);
            let show = MenuItem::with_id(app, "show", "顯示 STILL / FOCUS", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "結束程式", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &quit])?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().ok_or("Missing application icon")?.clone())
                .tooltip("STILL / FOCUS")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => restore(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        restore(tray.app_handle());
                    }
                })
                .build(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Unable to run STILL / FOCUS");
}
