<p align="center"><a href="README.md">简体中文</a>　/　<b>English</b></p>

<h1 align="center">STILL / FOCUS</h1>

<p align="center">
  <strong>All is still. Time flows.</strong><br>
  An immersive Pomodoro timer for Windows
</p>

<p align="center">
  <a href="https://github.com/notfound407/STILL-FOCUS/releases/latest"><b>Download for Windows x64</b></a>　·　<a href="https://github.com/notfound407/STILL-FOCUS/releases">Releases</a>　·　<a href="https://github.com/notfound407/STILL-FOCUS/issues">Report an issue</a>　·　<a href="LICENSE">MIT</a>
</p>

<p align="center">
  <img src="docs/sakura.gif" width="576" alt="Blue cherry blossoms drift across the Moonlit Night startup screen">
</p>

<p align="center"><sub>Moonlit Night · Startup animation　 /　 Windows 1.0.8　 /　 Traditional Chinese interface</sub></p>

## A moment of your own.

Put on a favorite song, choose 25 minutes, and press **Space**. A line of Japanese poetry sits below the countdown. When you want the screen to fade into the background, press **H** to hide the controls. The timer keeps running.

![The home screen with a music player above a 25-minute timer and a poem from the Man’yōshū](docs/now-playing.jpg)

### 01　Find your rhythm

Try 25 minutes for a page of notes or 45 for a chapter. You can also choose 50, 60, or 90 minutes. Open **自訂時長** to set your own focus and break lengths, decide how often to take a longer break, and turn on automatic transitions in the timer settings.

<p align="center">
  <img src="docs/digits.gif" width="49%" alt="Digits roll from 25:00 to 24:57">
  <img src="docs/liquid.gif" width="49%" alt="The Liquid Glass lens follows the selected focus duration">
</p>

<p align="center"><sub>Rolling countdown　 /　 WebGL2 Liquid Glass duration selector</sub></p>

<details>
<summary>View timer and display settings</summary>

<p align="center">
  <img src="docs/timer.jpg" width="49%" alt="Timer presets and automatic transitions">
  <img src="docs/glass.jpg" width="49%" alt="Background colors and glass intensity">
</p>

</details>

### 02　Make room for the view

Select **縮小計時器** in the top right to move the countdown just above Start and tuck the poem away. Press **H** to cycle through Standard, Focus, and Background Only.

![Compact mode leaves the center clear and moves the countdown above Start](docs/compact.jpg)

**Choose a video for your session.** Open **背景影片** in the lower left to play a local file or paste a YouTube or Bilibili link. Online videos play above a separate timer bar. Press **H** to hide or restore it.

![Bilibili playback in STILL FOCUS with a separate 25-minute timer bar and a 1920 × 1080 resolution indicator](docs/bilibili.jpg)

<p align="center"><sub>Windows desktop capture · Video on Bilibili · <a href="https://www.bilibili.com/video/BV12uwHePEPk/">Bilibili / BV12uwHePEPk</a></sub></p>

**Watch a lecture right inside the timer.** Choose a course that allows embedded playback and set a focus interval for the lesson. The timer stays clear of slides and captions. Save the lecture to your favorites and give it a name you’ll recognize next time.

- **Light**　Pick a solid color or a slowly shifting gradient. WebGL2 Liquid Glass adds highlights that follow the pointer. Gaussian blur and reduced motion are available too.
- **Poetry**　Read selections from the *Man’yōshū* and *Ogura Hyakunin Isshu*, or add your own lines. Under **設定 → 畫面**, preview either cherry blossom theme or turn off the startup animation.

<details>
<summary>Compare Moonlit Night and Spring Dawn</summary>

<p align="center">
  <img src="docs/moon.jpg" width="49%" alt="Moonlit Night, blue blossoms against a black sky">
  <img src="docs/dawn.jpg" width="49%" alt="Spring Dawn, pink blossoms against ivory">
</p>

</details>

### 03　Listen to the rain, or keep your music playing

Open the sound panel in the lower right. Choose rain, waves, a crackling fireplace, or white noise. All four work offline, have a volume control separate from the video, and can play alongside it.

![The ambient sound panel with waves selected and the volume set to 50%](docs/ambient.jpg)

With Apple Music or NetEase Cloud Music playing, the current track can appear above the timer. Artwork, progress, and controls depend on what the player shares. Your music stays in the original player.

## Getting started

1. Open [GitHub Releases](https://github.com/notfound407/STILL-FOCUS/releases/latest). Under **Assets**, download the Windows x64 file ending in `-setup.exe`. The app requires Microsoft Edge WebView2.
2. The v1.0.8 installer is unsigned. Windows may show “Unknown publisher.” Check the download source, then run `Get-FileHash .\STILL-FOCUS-1.0.8-windows-x64-setup.exe -Algorithm SHA256` in PowerShell from the download folder. Compare the result with `SHA256SUMS.txt` from the same release. If they differ, do not run the installer.
3. Install for your Windows account. Pick a duration in the top right and press **Space**. **The app interface is in Traditional Chinese.** These shortcuts work on the main screen.

| Key | Action |
| --- | --- |
| **Space** | Start, pause, or resume |
| **F11** | Enter or leave full screen |
| **H** | Cycle through immersion modes or toggle the timer bar under online videos |
| **M** | Mute or unmute a local video |
| **Esc** | Leave immersion or full screen |

## Music and privacy

**Now Playing is on by default.** Turn off **設定 → 播放與通知 → 首頁顯示正在播放** to stop reading media information. STILL FOCUS does not download music.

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

Based on [foqunty/Pomodoro-app](https://github.com/foqunty/Pomodoro-app) by Sedat Çoban. The original [MIT license and copyright notice](LICENSE) are preserved. The interface uses [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs/introduction). See [public/licenses](public/licenses/) for other component and font licenses.
