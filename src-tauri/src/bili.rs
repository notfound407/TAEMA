use tauri::{webview::NewWindowResponse, Manager, Url, Webview, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

const LOGIN: &str = "https://passport.bilibili.com/login";
const ACCOUNT: &str = "https://www.bilibili.com/";

pub(crate) fn allowed(url: &Url) -> bool {
    url.scheme() == "https"
        && url.port().is_none()
        && url.username().is_empty()
        && url.password().is_none()
        && matches!(url.host_str(), Some("passport.bilibili.com" | "www.bilibili.com" | "account.bilibili.com"))
}

// Only accept a canonical video ID, never a destination supplied by the web page.
pub(crate) fn video_url(id: &str, part: u32, start: u32) -> Option<Url> {
    let bv = id.starts_with("BV") && id.len() == 12 && id.bytes().all(|b| b.is_ascii_alphanumeric());
    let av = id.starts_with("av") && (3..=18).contains(&id.len())
        && !id.starts_with("av0") && id[2..].bytes().all(|b| b.is_ascii_digit());
    if !(av || bv) || !(1..=99999).contains(&part) {
        return None;
    }
    format!("https://www.bilibili.com/video/{id}/?p={part}&t={start}").parse().ok()
}

#[tauri::command]
pub async fn open_bilibili(
    webview: Webview, page: String,
) -> Result<(), &'static str> {
    if webview.label() != "main" {
        return Err("Denied");
    }
    let window = webview.state::<WebviewWindow>();
    let (label, title, url) = match page.as_str() {
        "login" => ("bili-account", "Bilibili · passport.bilibili.com", LOGIN.parse().ok()),
        "account" => ("bili-account", "Bilibili · www.bilibili.com", ACCOUNT.parse().ok()),
        _ => return Err("Denied"),
    };
    let url = url.filter(allowed).ok_or("Invalid page")?;
    let failure = "Cannot open Bilibili";
    if let Some(existing) = window.get_webview_window(label) {
        existing.navigate(url).map_err(|_| failure)?;
        existing.unminimize().map_err(|_| failure)?;
        return existing.set_focus().map_err(|_| failure);
    }

    // Tauri's default persistent WebView2 profile is shared with the local main window.
    // No account scripts, cookie access, downloads, popups or remote IPC permissions.
    let (width, height) = if page == "login" { (940., 650.) } else { (1180., 740.) };
    WebviewWindowBuilder::new(window.app_handle(), label, WebviewUrl::External(url))
        .title(title)
        .inner_size(width, height)
        .center()
        .parent(window.inner()).map_err(|_| failure)?
        .use_https_scheme(true)
        .incognito(false)
        .on_navigation(allowed)
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .on_download(|_, _| false)
        .build().map_err(|_| failure)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_official_https_pages() {
        for page in [LOGIN, ACCOUNT, "https://account.bilibili.com/account/home"] {
            assert!(allowed(&Url::parse(page).unwrap()));
        }
        for page in ["http://passport.bilibili.com/", "https://passport.bilibili.com.example.org/",
            "https://www.bilibili.com:8080/", "https://user@www.bilibili.com/", "https://tauri.localhost/"] {
            assert!(!allowed(&Url::parse(page).unwrap()));
        }
    }

    #[test]
    fn fixed_video_destination() {
        assert_eq!(video_url("BV1abcDEF123", 2, 60).unwrap().as_str(),
            "https://www.bilibili.com/video/BV1abcDEF123/?p=2&t=60");
        assert!(video_url("av123", 1, 0).is_some());
        for id in ["", "av0", "av1?x=y", "BV/../login!", "https://example.com"] {
            assert!(video_url(id, 1, 0).is_none());
        }
        assert!(video_url("av123", 0, 0).is_none());
    }
}
