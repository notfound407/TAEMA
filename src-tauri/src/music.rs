use serde::Serialize;
use tauri::{ipc::Response, Webview};
use windows::{
    Media::Control::{
        GlobalSystemMediaTransportControlsSession as Session,
        GlobalSystemMediaTransportControlsSessionManager as Manager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status,
    },
    Storage::Streams::{Buffer, DataReader, InputStreamOptions},
    Win32::System::WinRT::{RoInitialize, RoUninitialize, RO_INIT_MULTITHREADED},
};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Track {
    source: &'static str,
    title: String,
    artist: String,
    album: String,
    playing: bool,
    title_only: bool,
    artwork: Option<String>,
    position: i64,
    duration: i64,
    updated: i64,
    rate: f64,
    previous: bool,
    next: bool,
    toggle: bool,
}

// Never send executable paths or metadata from unrelated sessions to the UI.
fn identify(id: &str) -> Option<&'static str> {
    let lower = id.to_ascii_lowercase();
    let file = lower.rsplit(['\\', '/']).next()?;
    if file == "applemusic.exe" || lower.starts_with("appleinc.applemusicwin_") {
        Some("Apple Music")
    } else if matches!(file, "cloudmusic.exe" | "cloudmusic" | "netease.cloudmusic")
        || lower.starts_with("netease.163music_")
        || lower.starts_with("netease.cloudmusic_")
        || lower.starts_with("neteasecloudmusic_")
    {
        Some("網易雲音樂")
    } else {
        None
    }
}

fn select(manager: &Manager, requested: Option<&str>) -> Option<(&'static str, Session)> {
    let current = manager.GetCurrentSession().ok();
    let sessions = manager.GetSessions().ok()?;
    (0..sessions.Size().ok()?).filter_map(|i| {
        let session = sessions.GetAt(i).ok()?;
        let source = identify(&session.SourceAppUserModelId().ok()?.to_string_lossy())?;
        if requested.is_some_and(|s| source != s) { return None }
        let status = session.GetPlaybackInfo().ok()?.PlaybackStatus().ok()?;
        if status != Status::Playing && status != Status::Paused { return None }
        let rank = (status == Status::Playing, Some(&session) == current.as_ref());
        Some((rank, source, session))
    }).max_by_key(|item| item.0).map(|(_, source, session)| (source, session))
}

fn snapshot(manager: &Manager) -> Option<Track> {
    let (source, session) = select(manager, None)?;
    let props = session.TryGetMediaPropertiesAsync().ok()?.join().ok()?;
    let title = props.Title().ok()?.to_string_lossy();
    if title.trim().is_empty() { return None }
    let info = session.GetPlaybackInfo().ok()?;
    let controls = info.Controls().ok()?;
    let playing = info.PlaybackStatus().ok()? == Status::Playing;
    let timeline = session.GetTimelineProperties().ok();
    let ticks = |t: windows::Foundation::TimeSpan| t.Duration / 10_000;
    let start = timeline.as_ref().and_then(|v| v.StartTime().ok()).map(ticks).unwrap_or(0);
    let end = timeline.as_ref().and_then(|v| v.EndTime().ok()).map(ticks).unwrap_or(0);
    let position = timeline.as_ref().and_then(|v| v.Position().ok()).map(ticks).unwrap_or(0);
    // Windows DateTime is measured from 1601 in 100 ns units.
    let updated = timeline.and_then(|v| v.LastUpdatedTime().ok())
        .map(|v| v.UniversalTime / 10_000 - 11_644_473_600_000).unwrap_or(0);
    Some(Track {
        source, title, playing, updated, title_only: false, artwork: None,
        artist: props.Artist().map(|v| v.to_string_lossy()).unwrap_or_default(),
        album: props.AlbumTitle().map(|v| v.to_string_lossy()).unwrap_or_default(),
        position: (position - start).max(0),
        duration: (end - start).max(0),
        rate: info.PlaybackRate().and_then(|r| r.Value()).ok()
            .filter(|r| r.is_finite() && *r > 0.0).unwrap_or(1.0),
        previous: controls.IsPreviousEnabled().unwrap_or(false),
        next: controls.IsNextEnabled().unwrap_or(false),
        toggle: controls.IsPlayPauseToggleEnabled().unwrap_or(false)
            || if playing { controls.IsPauseEnabled() } else { controls.IsPlayEnabled() }.unwrap_or(false),
    })
}

fn thumbnail(manager: &Manager, source: &str, title: &str) -> Option<Vec<u8>> {
    let (_, session) = select(manager, Some(source))?;
    let props = session.TryGetMediaPropertiesAsync().ok()?.join().ok()?;
    if props.Title().ok()?.to_string_lossy() != title { return None }
    let stream = props.Thumbnail().ok()?.OpenReadAsync().ok()?.join().ok()?;
    let size = stream.Size().ok()?;
    if !(1..=4 * 1024 * 1024).contains(&size) { return None }
    let buffer = Buffer::Create(size as u32).ok()?;
    let result = stream.ReadAsync(&buffer, size as u32, InputStreamOptions::None).ok()?.join().ok()?;
    if result.Length().ok()? != size as u32 { return None }
    let mut bytes = vec![0; size as usize];
    DataReader::FromBuffer(&result).ok()?.ReadBytes(&mut bytes).ok()?;
    Some(bytes)
}

fn control(manager: &Manager, source: &str, action: &str) -> Option<bool> {
    let (_, session) = select(manager, Some(source))?;
    let info = session.GetPlaybackInfo().ok()?;
    let controls = info.Controls().ok()?;
    let playing = info.PlaybackStatus().ok()? == Status::Playing;
    let op = match action {
        "previous" if controls.IsPreviousEnabled().ok()? => session.TrySkipPreviousAsync(),
        "next" if controls.IsNextEnabled().ok()? => session.TrySkipNextAsync(),
        "pause" if playing && controls.IsPauseEnabled().ok()? => session.TryPauseAsync(),
        "play" if !playing && controls.IsPlayEnabled().ok()? => session.TryPlayAsync(),
        "pause" | "play" if playing == (action == "pause") && controls.IsPlayPauseToggleEnabled().ok()? =>
            session.TryTogglePlayPauseAsync(),
        _ => return None,
    };
    op.ok()?.join().ok()
}

fn with_manager<T>(job: impl FnOnce(&Manager) -> T) -> Result<T, &'static str> {
    struct Apartment;
    impl Drop for Apartment {
        fn drop(&mut self) { unsafe { RoUninitialize() } }
    }
    // Pair initialization and teardown on the same blocking thread, after all WinRT objects drop.
    unsafe { RoInitialize(RO_INIT_MULTITHREADED) }.map_err(|_| "WinRT unavailable")?;
    let _apartment = Apartment;
    let manager = Manager::RequestAsync().and_then(|op| op.join()).map_err(|_err| {
        #[cfg(test)]
        eprintln!("SMTC error: {_err:?}");
        if _err.code().0 as u32 == 0x80070005 { "Windows denied" } else { "Media unavailable" }
    })?;
    Ok(job(&manager))
}

async fn run<T: Send + 'static>(webview: Webview, job: impl FnOnce(&Manager) -> T + Send + 'static) -> Result<T, &'static str> {
    if webview.label() != "main" || webview.window().label() != "main" { return Err("Denied") }
    tauri::async_runtime::spawn_blocking(move || with_manager(job)).await.map_err(|_| "Media unavailable")?
}

#[tauri::command]
pub async fn music_status(webview: Webview) -> Result<Option<Track>, &'static str> {
    if webview.label() != "main" || webview.window().label() != "main" { return Err("Denied") }
    tauri::async_runtime::spawn_blocking(|| {
        let result = with_manager(|manager| {
            let track = snapshot(manager);
            if track.as_ref().is_some_and(|t| t.playing || t.source == "網易雲音樂") {
                return track;
            }
            let Some((title, artist)) = crate::cloud_music::current() else { return track };
            if track.is_some() && !crate::cloud_music::has_active_output() { return track }
            Some(caption_track(title, artist))
        });
        result.or_else(|err| match crate::cloud_music::current() {
            Some((title, artist)) => Ok(Some(caption_track(title, artist))),
            None => Err(err),
        })
    }).await.map_err(|_| "Media unavailable")?
}

fn caption_track(title: String, artist: String) -> Track {
    let details = crate::cloud_metadata::current(&title, &artist);
    Track {
        source: "網易雲音樂", title, artist, title_only: true,
        album: String::new(), previous: false, next: false, toggle: false,
        playing: false, updated: 0, rate: 1.0, position: 0,
        duration: details.as_ref().map_or(0, |d| d.duration),
        artwork: details.and_then(|d| d.artwork),
    }
}

#[tauri::command]
pub async fn music_cover(webview: Webview, source: String, title: String) -> Result<Response, &'static str> {
    let bytes = run(webview, move |manager| thumbnail(manager, &source, &title)).await?;
    Ok(Response::new(bytes.unwrap_or_default()))
}

#[tauri::command]
pub async fn music_control(webview: Webview, source: String, action: String) -> Result<bool, &'static str> {
    run(webview, move |manager| control(manager, &source, &action).unwrap_or(false)).await
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_selected_apps() {
        assert_eq!(identify("AppleInc.AppleMusicWin_nzyj5cx40ttqa!App"), Some("Apple Music"));
        assert_eq!(identify(r"C:\Music\CloudMusic.exe"), Some("網易雲音樂"));
        assert_eq!(identify("Netease.163Music_xyz!App"), Some("網易雲音樂"));
        assert_eq!(identify("notcloudmusic.exe"), None);
        assert_eq!(identify("chrome.exe"), None);
    }
    #[test]
    #[ignore = "requires interactive Windows session"]
    fn windows_probe() {
        let found = with_manager(|m| snapshot(m).is_some()).expect("Windows media session manager");
        println!("Supported playback present: {found}");
    }
}
