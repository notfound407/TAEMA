<p align="center"><a href="README.md">简体中文</a>　/　<b>English</b></p>

<h1 align="center">TAEMA｜絶え間</h1>

<p align="center"><sub>THE GAP　·　Clarity Between Moments</sub></p>

<p align="center">
  <strong>Clarity Between Moments.</strong><br>
  An immersive desktop focus space shaped by classical Japanese poetry and contemporary digital design
</p>

<p align="center">
  <a href="https://github.com/notfound407/STILL-FOCUS/releases"><b>Download for Windows x64</b></a>　·　<a href="https://github.com/notfound407/STILL-FOCUS/releases">Releases</a>　·　<a href="https://github.com/notfound407/STILL-FOCUS/issues">Report an issue</a>　·　<a href="LICENSE">MIT</a>
</p>

<p align="center">
  <img src="docs/taema.gif" width="720" alt="TAEMA sakura startup: blue-violet blossoms drift across a dark sky, with TAEMA above 「于時間的間隙，尋得片刻澄明」">
</p>

<p align="center"><sub>Sakura · Night palette　 /　 Windows 1.1.0 alpha　 /　 Traditional Chinese interface</sub></p>

## 秋風に　たなびく雲の　絶え間より

> 秋風に　たなびく雲の　絶え間より<br>
> もれ出づる月の　影のさやけさ<br>
> <sub>Shin Kokin Wakashū · Fujiwara no Akisuke</sub>

The autumn wind blows; drifting clouds unfurl. Through a gap in the clouds, clear moonlight quietly falls.

*Taema* (絶え間) means an interval, a pause, a gap—a classical word taken directly from the poem. It is the heart of this app: focus and rest are treated as two natural states in the flow of time. Just as moonlight passes through the gap between clouds, focus does not mean cutting yourself off from the world. It is a clear, quiet stretch of time set aside amid the noise and rhythm of everyday life.

- **間 · Gap**　Honour the natural alternation of focus and rest.
- **静 · Stillness**　Reduce visual noise and make room for immersive concentration.
- **光 · Light**　Draw on moonlight through clouds to shape a clear, gentle Liquid Glass language.

TAEMA is more than a Pomodoro timer. It is a small digital sanctuary of your own.

<p align="center"><sub>1.1.0 alpha is a pre-release. The brand and experience are still being refined. The stable 1.0.8 installer remains available under Releases.</sub></p>

## A moment of your own.

Choose a soundscape, set 25 minutes, and press **Space**. Between focus and rest, a line of Japanese poetry stays on the screen. When you want the desktop to recede, press **H** to hide the controls while the countdown continues in the background.

![TAEMA home: the TAEMA wordmark and quick tools above a 25-minute countdown, a Man’yōshū poem below, and an expandable ambient sound control in the corner](docs/home.jpg)

### 01　Find your rhythm

Try 25 minutes for a page of notes or 45 for a chapter. You can also choose 50, 60, or 90 minutes. Open **自訂時長** to set your own focus and break lengths, decide how often to take a longer break, and turn on automatic transitions in the timer settings.

<p align="center">
  <img src="docs/digits.gif" width="49%" alt="Digits roll from 25:00 to 24:57">
  <img src="docs/liquid.gif" width="49%" alt="The Liquid Glass lens follows the selected focus duration">
</p>

<p align="center"><sub>Rolling countdown　 /　 WebGL2 Liquid Glass duration selector</sub></p>

<details>
<summary>View timer, appearance, and Liquid Glass settings</summary>

<p align="center">
  <img src="docs/settings.jpg" width="49%" alt="TAEMA 1.1.0 alpha timer settings with focus presets, custom durations, and the release log entry">
  <img src="docs/settings-appearance.jpg" width="49%" alt="TAEMA appearance settings with background colour, brightness, glass strength, timer size, and glass material">
</p>

</details>

### 02　Make room for the view

Select **縮小計時器** in the top right to move the countdown just above Start and tuck the poem away. Press **H** to cycle through Standard, Focus, and Background Only.

![Compact mode leaves the center clear and moves the countdown above Start](docs/compact.jpg)

**Choose a video for your session.** Open **背景影片** in the lower left to play a local file or paste a YouTube or Bilibili link. On Windows, Bilibili’s official original page can play directly inside the main window, with the separate timer bar kept below and an external-player fallback when you want it. Online and local videos both work alongside the timer.

![TAEMA desktop capture: Bilibili video playing inside the main window, with a separate 25-minute timer bar and a 1920 × 1080 resolution indicator](docs/bilibili.jpg)

<p align="center"><sub>Windows desktop capture · Video on Bilibili · <a href="https://www.bilibili.com/video/BV12uwHePEPk/">Bilibili / BV12uwHePEPk</a></sub></p>

**Watch a lecture right inside the timer.** Choose a course that allows embedded playback and set a focus interval for the lesson. The timer stays clear of slides and captions. Save the lecture to your favorites and give it a name you’ll recognize next time.

- **Light**　Pick a solid colour or a slowly shifting gradient. WebGL2 Liquid Glass adds highlights that follow the pointer. Gaussian blur and reduced motion are available too.
- **Poetry**　Read selections from the *Man’yōshū* and *Ogura Hyakunin Isshu*, or add your own lines.
- **Startup**　1.1.0 alpha restores the original cherry-blossom animation, with the Still Focus wordmark changed to TAEMA and 「于時間的間隙，尋得片刻澄明」 added beneath it. Under **設定 → 畫面**, preview the dark Moonlit Night and light Spring Dawn palettes or turn the animation off. Reduced motion shows a still frame.

<details>
<summary>Compare Moonlit Night and Spring Dawn</summary>

<p align="center">
  <img src="docs/sakura-night.jpg" width="49%" alt="Moonlit Night: blue-violet cherry blossoms against a dark sky, with TAEMA above 「于時間的間隙，尋得片刻澄明」">
  <img src="docs/sakura-dawn.jpg" width="49%" alt="Spring Dawn: pink cherry blossoms on an ivory ground, with TAEMA above 「于時間的間隙，尋得片刻澄明」">
</p>

</details>

### 03　Listen to the rain, or keep your music playing

Open the sound panel in the lower right. A crackling fireplace, waves, plum rain, and white noise all work offline, with a volume control independent of the video.

![The TAEMA ambient sound panel with fireplace, waves, plum rain, white noise, and a volume slider](docs/ambient.jpg)

With Apple Music or NetEase Cloud Music playing, the current track can appear above the timer. Artwork, progress, and controls depend on what the player shares. Your music stays in the original player.

## Getting started

1. Go to [GitHub Releases](https://github.com/notfound407/STILL-FOCUS/releases) and download the **1.1.0 alpha** pre-release for Windows x64: `TAEMA-1.1.0-alpha-windows-x64-setup.exe`. Microsoft Edge WebView2 is required.
2. The pre-release installer is unsigned. Windows may show “Unknown publisher.” Check the download source, then run `Get-FileHash .\TAEMA-1.1.0-alpha-windows-x64-setup.exe -Algorithm SHA256` in PowerShell from the download folder and compare it with `SHA256SUMS.txt` from the same release. If they differ, do not run the installer.
3. Install for your Windows account. Pick a duration in the top right and press **Space**. **The app interface is in Traditional Chinese.** These shortcuts work on the main screen.

| Key | Action |
| --- | --- |
| **Space** | Start, pause, or resume |
| **F11** | Enter or leave full screen |
| **H** | Cycle through immersion modes or toggle the timer bar under online videos |
| **M** | Mute or unmute a local video |
| **Esc** | Leave immersion or full screen |

## Music and privacy

**Now Playing is on by default.** Turn off **設定 → 播放與通知 → 首頁顯示正在播放** to stop reading media information. TAEMA does not download music.

- **Local storage**　Settings, video favorites, and custom quotes stay on your device. Online playback connects to the respective platform. Bilibili handles sign-in on its own site. WebView2 can retain the session locally.
- **System media**　The desktop app reads playback information shared by Apple Music or NetEase Cloud Music through Windows media sessions.
- **NetEase fallback**　If system media information is unavailable, the app reads the NetEase window title and checks the most recent track in `%LOCALAPPDATA%\Netease\CloudMusic\Library\webdb.dat` in read-only mode. When title and artist match, it displays the total duration and requests artwork from NetEase’s image server. Otherwise, it displays text only. This mode never estimates playback progress.

<details>
<summary><b>Build from source on Windows</b></summary>

Install Node.js 24, npm, Rust 1.92 or later, and the [Tauri prerequisites for Windows](https://v2.tauri.app/start/prerequisites/). Run these commands from the project root.

```powershell
npm ci
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
npm run desktop:build
```

Use `npm run desktop:dev` for desktop development or `npm run dev` for the web interface. System media integration, the system tray, and Bilibili’s native site view require the desktop app.

</details>

## Credits and license

TAEMA｜絶え間 is a personal focus project based on [foqunty/Pomodoro-app](https://github.com/foqunty/Pomodoro-app) by Sedat Çoban. The original [MIT license and copyright notice](LICENSE) are preserved. The interface uses [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs/introduction). See [public/licenses](public/licenses/) for other component and font licenses.
