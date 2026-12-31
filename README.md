# STILL FOCUS

一款繁體中文的 Windows 番茄鐘。選好專注時長，按空白鍵開始。想把畫面留給背景時，可以縮小倒數或隱藏控制列。

[下載 Windows x64 安裝包](https://github.com/notfound407/STILL-FOCUS/releases/latest) · [版本日誌](src/data/releases.ts) · [MIT 授權](LICENSE)

![主畫面，25 分鐘專注計時器與和歌](docs/home.png)

## 開始使用

從 Releases 的 Assets 下載以 `-setup.exe` 結尾的安裝包。安裝程式適用於目前的 Windows 使用者，桌面介面需要 Microsoft Edge WebView2。發行頁同時提供 SHA-256 校驗檔。

- **計時**　可選 25、45、50、60 或 90 分鐘，也能自訂專注、長短休息時長與間隔。
- **畫面**　支援純色、動態漸層、本機影片、YouTube 與 Bilibili。線上影片與計時列分開顯示。
- **環境音**　可離線播放壁爐、海浪、梅雨與白噪音，並獨立調整音量。
- **個人化**　可管理首頁和歌與自訂詞條，在高斯模糊和 WebGL2 Liquid Glass 之間切換，或開啟減少動態效果。

| 快捷鍵 | 主畫面操作 |
| --- | --- |
| 空白鍵 | 開始、暫停或繼續 |
| F11 | 進入或退出全螢幕 |
| H | 切換沉浸程度，線上影片頁則切換計時列 |
| M | 切換本機影片靜音 |
| Esc | 離開沉浸模式或全螢幕 |

## 音樂資訊與隱私

「設定 → 播放與通知 → 首頁顯示正在播放」預設開啟。關閉後停止讀取媒體資訊。歌曲由原播放器播放，STILL FOCUS 不下載音樂。

- 桌面版從 Windows 系統媒體工作階段取得 Apple Music 和網易雲音樂的資訊。封面、進度與播放控制取決於播放器提供的功能。
- 網易雲音樂未提供系統媒體資訊時，程式會讀取其桌面視窗標題，並唯讀查詢 `%LOCALAPPDATA%\Netease\CloudMusic\Library\webdb.dat` 的最新曲目。歌名與歌手符合時，顯示歌曲總時長並向網易雲圖片伺服器請求封面。這個模式不估算播放進度。資料不符時只顯示文字。
- 設定、收藏與自訂詞條保存在本機。線上影片會連線到相應平台。Bilibili 登入由官方網頁處理，登入狀態可在本機 WebView2 中保留。

## 在 Windows 建置

使用 Node.js 24、npm、Rust 1.92 或更新版本，以及 [Tauri Windows 開發環境](https://v2.tauri.app/start/prerequisites/)。從專案根目錄執行以下命令。

```powershell
npm ci
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
npm run desktop:build
```

開發時可用 `npm run desktop:dev` 啟動桌面版。只需要瀏覽器介面時使用 `npm run dev`。原生媒體讀取、系統匣與 Bilibili 原站視窗需要桌面版。

## 來源與授權

本專案以 Sedat Çoban 的 [foqunty/Pomodoro-app](https://github.com/foqunty/Pomodoro-app) 為基礎，保留原始 [MIT 授權與著作權聲明](LICENSE)。介面使用 [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs/introduction)。其他元件及字型的授權見 [public/licenses](public/licenses/)。
