// A native child WebView2 shares the app's persistent profile, but has no app capabilities.
use tauri::{webview::{NewWindowResponse, WebviewBuilder}, Manager, PhysicalPosition, PhysicalSize,
    Rect, Url, Webview, WebviewUrl};

const PLAYER: &str = "bili-player";

fn permitted(url: &Url) -> bool {
    if !super::bili::allowed(url) || url.host_str() != Some("www.bilibili.com") {
        return false;
    }
    let Some(id) = url.path().strip_prefix("/video/") else { return false };
    super::bili::video_url(id.trim_end_matches('/'), 1, 0).is_some()
}

fn geometry(width: u32, height: u32, viewport: PhysicalSize<u32>) -> Option<Rect> {
    // The video always starts at the upper left. Keep a reachable bottom edge.
    if width == 0 || height == 0 || viewport.width == 0 || viewport.height < 2 {
        return None;
    }
    Some(Rect {
        position: PhysicalPosition::new(0, 0).into(),
        size: PhysicalSize::new(width.min(viewport.width), height.min(viewport.height - 1)).into(),
    })
}

fn dimensions(message: &str) -> Option<(u32, u32)> {
    let (w, h) = message.strip_prefix("STILL-SIZE:")?.split_once('x')?;
    let valid = |s: &str| s.parse::<u32>().ok().filter(|v| (1..=16384).contains(v));
    Some((valid(w)?, valid(h)?))
}

fn report(view: Webview, title: String) {
    // Titles are untrusted. Only finite dimensions and the bar shortcut are recognized.
    let payload = if let Some((width, height)) = dimensions(&title) {
        format!("[{width},{height}]")
    } else if title == "STILL-BAR" {
        "null".to_owned()
    } else {
        return;
    };
    if let Some(main) = view.get_webview("main") {
        let _ = main.eval(format!("window.dispatchEvent(new CustomEvent('still-bili',{{detail:{payload}}}))"));
    }
}

#[tauri::command]
pub async fn bili_player(
    webview: Webview, action: String, width: Option<u32>, height: Option<u32>,
    id: Option<String>, part: Option<u32>, start: Option<u32>,
) -> Result<(), &'static str> {
    if webview.label() != "main" || webview.window().label() != "main" {
        return Err("Denied");
    }
    let failure = "Player unavailable";
    let window = webview.window();
    let existing = webview.get_webview(PLAYER);
    if action == "close" {
        if let Some(child) = existing {
            child.close().map_err(|_| failure)?;
        }
        return Ok(());
    }
    let area = geometry(width.ok_or(failure)?, height.ok_or(failure)?,
        window.inner_size().map_err(|_| failure)?).ok_or(failure)?;
    if action == "resize" {
        if let Some(child) = existing {
            child.set_bounds(area).map_err(|_| failure)?;
        }
        return Ok(());
    }
    if action != "open" { return Err("Denied"); }
    let url = super::bili::video_url(id.as_deref().unwrap_or_default(), part.unwrap_or(1),
        start.unwrap_or(0)).ok_or("Invalid video")?;
    if let Some(child) = existing {
        child.close().map_err(|_| failure)?;
    }
    let builder = WebviewBuilder::new(PLAYER, WebviewUrl::External(url))
        .use_https_scheme(true)
        .incognito(false)
        .focused(false)
        .on_navigation(permitted)
        .on_download(|_, _| false)
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .on_document_title_changed(report)
        .initialization_script(include_str!("bili_page.js"));
    window.add_child(builder, area.position, area.size).map_err(|_| failure)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn restrict_video_navigation() {
        for path in ["https://www.bilibili.com/video/BV1abcDEF123/?p=1", "https://www.bilibili.com/video/av12"] {
            assert!(permitted(&Url::parse(path).unwrap()));
        }
        for path in ["https://www.bilibili.com/", "https://www.bilibili.com/video/av12/comments",
            "https://passport.bilibili.com/video/av12", "https://example.org/video/av12",
            "http://www.bilibili.com/video/av12"] {
            assert!(!permitted(&Url::parse(path).unwrap()));
        }
    }

    #[test]
    fn child_stays_inside_parent() {
        let viewport = PhysicalSize::new(900, 600);
        let bounds = geometry(1100, 800, viewport).unwrap();
        assert_eq!(bounds.size, tauri::Size::Physical(PhysicalSize::new(900, 599)));
        assert!(geometry(0, 500, viewport).is_none());
    }

    #[test]
    fn display_only_numeric_dimensions() {
        assert_eq!(dimensions("STILL-SIZE:1920x1080"), Some((1920, 1080)));
        for raw in ["STILL-SIZE:0x12", "STILL-SIZE:123x456;other", "1920x1080", "STILL-SIZE:65000x800"] {
            assert_eq!(dimensions(raw), None);
        }
    }
}
