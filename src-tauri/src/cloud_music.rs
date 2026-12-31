use windows::{
    core::{w, Interface, PCWSTR, PWSTR},
    Win32::{
        Foundation::CloseHandle,
        Media::Audio::{
            eRender, AudioSessionStateActive, IAudioSessionControl2, IAudioSessionManager2,
            IMMDeviceEnumerator, MMDeviceEnumerator, DEVICE_STATE_ACTIVE,
        },
        System::{
            Com::{CoCreateInstance, CLSCTX_ALL},
            Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION},
        },
        UI::WindowsAndMessaging::{FindWindowExW, GetWindowTextW, GetWindowThreadProcessId},
    },
};

// Only the client's own top-level window is eligible. Never inspect browser
// tabs, account data, the media cache or titles of unrelated applications.
fn is_cloud_music(pid: u32) -> bool {
    unsafe {
        let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) else { return false };
        let mut path = [0u16; 1024];
        let mut len = path.len() as u32;
        let result = QueryFullProcessImageNameW(handle, PROCESS_NAME_WIN32, PWSTR(path.as_mut_ptr()), &mut len);
        let _ = CloseHandle(handle);
        result.is_ok() && String::from_utf16_lossy(&path[..len as usize])
            .rsplit('\\').next().is_some_and(|file| file.eq_ignore_ascii_case("cloudmusic.exe"))
    }
}

fn parse_title(caption: &str) -> Option<(String, String)> {
    let caption = caption.trim();
    let caption = caption.strip_suffix(" - 网易云音乐").unwrap_or(caption);
    let (song, artist) = caption.rsplit_once(" - ")?;
    let (song, artist) = (song.trim(), artist.trim());
    if song.is_empty() || artist.is_empty() || matches!(song, "网易云音乐" | "網易雲音樂") {
        return None;
    }
    Some((song.to_owned(), artist.to_owned()))
}

pub fn current() -> Option<(String, String)> {
    let mut previous = None;
    for _ in 0..16 {
        unsafe {
            let hwnd = FindWindowExW(None, previous, w!("OrpheusBrowserHost"), PCWSTR::null()).ok()?;
            previous = Some(hwnd);
            let mut pid = 0;
            GetWindowThreadProcessId(hwnd, Some(&mut pid));
            if pid == 0 || !is_cloud_music(pid) { continue }
            let mut buffer = [0u16; 1024];
            let n = GetWindowTextW(hwnd, &mut buffer) as usize;
            if n == 0 || n >= buffer.len() - 1 { continue }
            if let Some(track) = parse_title(&String::from_utf16_lossy(&buffer[..n])) {
                return Some(track);
            }
        }
    }
    None
}

// Only used to break a tie with another paused player. Read session state,
// never audio samples, and do not change the output device or its volume.
pub fn has_active_output() -> bool {
    unsafe {
        let Ok(devices): Result<IMMDeviceEnumerator, _> =
            CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL) else { return false };
        let Ok(outputs) = devices.EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE) else { return false };
        for i in 0..outputs.GetCount().unwrap_or(0) {
            let Ok(output) = outputs.Item(i) else { continue };
            let Ok(manager): Result<IAudioSessionManager2, _> = output.Activate(CLSCTX_ALL, None) else { continue };
            let Ok(sessions) = manager.GetSessionEnumerator() else { continue };
            for j in 0..sessions.GetCount().unwrap_or(0) {
                let Ok(s) = sessions.GetSession(j) else { continue };
                if s.GetState().ok() != Some(AudioSessionStateActive) { continue }
                if let Ok(pid) = s.cast::<IAudioSessionControl2>().and_then(|s| s.GetProcessId()) {
                    if pid != 0 && is_cloud_music(pid) { return true }
                }
            }
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn song_and_artist_from_caption() {
        assert_eq!(parse_title("春日 - 現場版 - 試聽歌手"), Some(("春日 - 現場版".into(), "試聽歌手".into())));
        assert_eq!(parse_title("Song - Singer - 网易云音乐"), Some(("Song".into(), "Singer".into())));
        for title in ["", "网易云音乐", "网易云音乐 - 首頁", "首頁 - 网易云音乐", "Song - "] {
            assert_eq!(parse_title(title), None);
        }
    }
}
