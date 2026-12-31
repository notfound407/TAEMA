use std::{
    ffi::{c_char, c_int, c_void, CString},
    path::PathBuf,
    ptr,
    sync::Mutex,
    time::SystemTime,
};
use serde::Deserialize;

// Windows' built-in SQLite. No writable connection, user-supplied SQL or
// caller-provided paths. Only return the latest track if the caption agrees.
#[link(name = "winsqlite3", kind = "raw-dylib")]
unsafe extern "C" {
    fn sqlite3_open_v2(path: *const c_char, db: *mut *mut c_void, flags: c_int, vfs: *const c_char) -> c_int;
    fn sqlite3_prepare_v2(db: *mut c_void, sql: *const c_char, n: c_int, stmt: *mut *mut c_void, tail: *mut *const c_char) -> c_int;
    fn sqlite3_step(stmt: *mut c_void) -> c_int;
    fn sqlite3_column_text(stmt: *mut c_void, col: c_int) -> *const u8;
    fn sqlite3_column_bytes(stmt: *mut c_void, col: c_int) -> c_int;
    fn sqlite3_finalize(stmt: *mut c_void) -> c_int;
    fn sqlite3_close(db: *mut c_void) -> c_int;
}

struct Db(*mut c_void);
struct Statement(*mut c_void);
impl Drop for Db {
    fn drop(&mut self) { unsafe { sqlite3_close(self.0); } }
}
impl Drop for Statement {
    fn drop(&mut self) { unsafe { sqlite3_finalize(self.0); } }
}

#[derive(Deserialize)]
struct Artist { name: String }
#[derive(Deserialize)]
struct Album {
    #[serde(rename = "picUrl")]
    picture: Option<String>,
    cover: Option<String>,
}
#[derive(Deserialize)]
struct Song {
    name: String,
    artists: Vec<Artist>,
    duration: i64,
    album: Option<Album>,
}

#[derive(Clone)]
pub struct Details {
    pub duration: i64,
    pub artwork: Option<String>,
}

fn artwork_url(input: &str) -> Option<String> {
    let (host, path) = input.strip_prefix("https://")?.split_once('/')?;
    let number = host.strip_prefix('p')?.strip_suffix(".music.126.net")?;
    if number.is_empty() || number.len() > 2 || !number.bytes().all(|b| b.is_ascii_digit()) { return None }
    let path = path.split('?').next()?;
    if path.len() > 240 || !path.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_=/.".contains(&b))
        || path.split('/').any(|part| matches!(part, "" | "." | ".."))
        || ![".jpg", ".jpeg", ".png", ".webp"].iter().any(|ext| path.ends_with(ext)) { return None }
    Some(format!("https://{host}/{path}?param=128y128"))
}

fn matched(song: Song, title: &str, artist: &str) -> Option<Details> {
    if !(1..=86_400_000).contains(&song.duration) || song.name.trim() != title { return None }
    let names: Vec<_> = song.artists.iter().map(|a| a.name.trim()).collect();
    if names.is_empty() || !["/", " / ", ", ", "、", " & ", " &", "&"].iter()
        .any(|sep| names.join(sep).eq_ignore_ascii_case(artist)) { return None }
    let artwork = song.album.and_then(|album| {
        [album.picture, album.cover].into_iter().flatten().find_map(|v| artwork_url(&v))
    });
    Some(Details { duration: song.duration, artwork })
}

fn latest(file: &std::path::Path) -> Option<Song> {
    let path = CString::new(file.to_str()?).ok()?;
    let sql = c"SELECT jsonStr FROM historyTracks WHERE playtime=(SELECT max(playtime) FROM historyTracks) LIMIT 1";
    const READONLY: i32 = 1;
    const ROW: i32 = 100;
    // The statement drops before the database. Deserialize while SQLite still
    // owns the column buffer. Busy/missing/changed databases fail immediately.
    unsafe {
        let mut db = Db(ptr::null_mut());
        if sqlite3_open_v2(path.as_ptr(), &mut db.0, READONLY, ptr::null()) != 0 { return None }
        let mut stmt = Statement(ptr::null_mut());
        if sqlite3_prepare_v2(db.0, sql.as_ptr(), -1, &mut stmt.0, ptr::null_mut()) != 0
            || sqlite3_step(stmt.0) != ROW { return None }
        let data = sqlite3_column_text(stmt.0, 0);
        let size = sqlite3_column_bytes(stmt.0, 0);
        if data.is_null() || !(1..=262144).contains(&size) { return None }
        serde_json::from_slice(std::slice::from_raw_parts(data, size as usize)).ok()
    }
}

pub fn current(title: &str, artist: &str) -> Option<Details> {
    // One entry, in memory only. Avoid querying the database on each poll.
    static CACHE: Mutex<Option<(SystemTime, String, String, Details)>> = Mutex::new(None);
    let file = PathBuf::from(std::env::var_os("LOCALAPPDATA")?)
        .join("Netease/CloudMusic/Library/webdb.dat");
    let modified = file.metadata().ok()?.modified().ok()?;
    let mut cache = CACHE.lock().ok()?;
    if let Some((time, name, singer, data)) = cache.as_ref() {
        if *time == modified && name == title && singer == artist { return Some(data.clone()) }
    }
    *cache = None;
    let data = matched(latest(&file)?, title, artist)?;
    *cache = Some((modified, title.into(), artist.into(), data.clone()));
    Some(data)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn example() -> Song {
        serde_json::from_str(r#"{"name":"試聽","artists":[{"name":"A"},{"name":"B"}],"duration":307173,"album":{"picUrl":"https://p3.music.126.net/Ab==/123.jpg"}}"#).unwrap()
    }
    #[test]
    fn require_both_caption_fields() {
        let data = matched(example(), "試聽", "A / B").unwrap();
        assert_eq!(data.duration, 307173);
        assert!(data.artwork.unwrap().ends_with("123.jpg?param=128y128"));
        assert!(matched(example(), "試聽", "C").is_none());
        assert!(matched(example(), "另一首", "A/B").is_none());
    }
    #[test]
    fn reject_non_artwork_and_external_hosts() {
        for url in ["https://p3.music.126.net@bad.test/123.jpg", "http://p3.music.126.net/1.jpg",
            "https://p3.music.126.net/a.mp3", "https://p3.music.126.net/../a.jpg"] {
            assert!(artwork_url(url).is_none());
        }
    }
}
