<p align="center"><b>简体中文</b>　/　<a href="README.en.md">English</a></p>

<h1 align="center">STILL / FOCUS</h1>

<p align="center">
  <strong>万物静默，唯有时间流动。</strong><br>
  为 Windows 设计的沉浸式番茄钟
</p>

<p align="center">
  <a href="https://github.com/notfound407/STILL-FOCUS/releases/latest"><b>下载 Windows x64 版</b></a>　·　<a href="https://github.com/notfound407/STILL-FOCUS/releases">版本记录</a>　·　<a href="https://github.com/notfound407/STILL-FOCUS/issues">反馈问题</a>　·　<a href="LICENSE">MIT</a>
</p>

<p align="center">
  <img src="docs/sakura.gif" width="576" alt="月夜启动动画，蓝紫色樱花缓缓飘落">
</p>

<p align="center"><sub>月夜 · 樱花启动动画　 /　 Windows 1.0.8　 /　 繁体中文界面</sub></p>

## 留一段时间，给自己。

放一首喜欢的歌，选好 25 分钟，按下空格。读到下一页时，屏幕上还留着一行和歌。想让桌面更安静，按下 **H**，就能把控件藏起来，让倒计时在后台继续。

![专注首页，顶部是正在播放的歌曲与进度，中央是 25 分钟倒计时和《万叶集》和歌](docs/now-playing.jpg)

### 01　按自己的节奏专注

写一页笔记，选 25 分钟。读一章书，留 45 分钟。还有 50、60 和 90 分钟可选。展开「自訂時長」，可以分别安排专注、短休息和长休息，设定隔几轮长休息一次，也可以让下一阶段自动开始。

<p align="center">
  <img src="docs/digits.gif" width="49%" alt="数字滚动，从 25:00 倒数至 24:57">
  <img src="docs/liquid.gif" width="49%" alt="Liquid Glass 高光和选中镜片跟随时长选择移动">
</p>

<p align="center"><sub>滚动倒计时　 /　 WebGL2 Liquid Glass 时长选择</sub></p>

<details>
<summary>查看计时与画面设置截图</summary>

<p align="center">
  <img src="docs/timer.jpg" width="49%" alt="计时设置，预设时长与自动开始">
  <img src="docs/glass.jpg" width="49%" alt="画面设置，背景颜色和玻璃强度">
</p>

</details>

### 02　给风景留白

点击右上角的「縮小計時器」，倒计时就会移到开始键上方，诗句暂时隐去。按 **H**，可以在标准、专注和纯背景之间切换。

![极简计时模式，倒计时移至下方，中央留白](docs/compact.jpg)

**选一段视频，陪你专注。** 打开左下角的「背景影片」，选择本地文件，或粘贴 YouTube、Bilibili 链接。在线视频在上方播放，计时栏独立放在下方，按 **H** 就能收起或展开。

![STILL FOCUS 实机截图，Bilibili 原站视频下方是独立的 25 分钟计时栏，显示 1920 × 1080](docs/bilibili.jpg)

<p align="center"><sub>Windows 桌面版实机截图 · 视频来源 · <a href="https://www.bilibili.com/video/BV12uwHePEPk/">Bilibili / BV12uwHePEPk</a></sub></p>

**也可以直接在番茄钟里看网课。** 选一节支持嵌入播放的课程，按课程时长设好专注时间。计时栏不会遮住课件和字幕。把课程收藏起来，改成容易找到的章节名，下次打开就能从收藏中选择。

- **光影**　挑一种纯色，或让渐变缓缓流动。WebGL2 Liquid Glass 让高光跟随鼠标，也可以改用高斯模糊或减少动态效果。
- **和歌**　首页收录《万叶集》和《小仓百人一首》选篇。你也可以添加自己的句子，或在「設定 → 畫面」里预览两种樱花动画、关闭启动动画。

<details>
<summary>对比「月夜」和「春晓」两种启动配色</summary>

<p align="center">
  <img src="docs/moon.jpg" width="49%" alt="月夜，黑色夜幕下的蓝紫樱花">
  <img src="docs/dawn.jpg" width="49%" alt="春晓，米白底色上的粉樱">
</p>

</details>

### 03　听一场雨，或继续听你的歌

右下角的背景音可以离线播放。选一场梅雨、海浪、壁炉里的火声或白噪音，单独调节音量。看视频时也能用。

![背景音面板展开，海浪声已选中，音量为 50%](docs/ambient.jpg)

如果你正在用 Apple Music 或网易云音乐，首页顶部可以显示当前歌曲。封面、进度和播放控制取决于播放器提供的信息。歌曲仍由原来的播放器播放。

## 开始使用

1. 从 [GitHub Releases](https://github.com/notfound407/STILL-FOCUS/releases/latest) 的 **Assets** 下载以 `-setup.exe` 结尾的 Windows x64 安装包。桌面版需要 Microsoft Edge WebView2。
2. v1.0.8 安装包没有 Windows 数字签名，系统可能显示“未知发布者”。安装前请确认下载来源，在下载目录运行 `Get-FileHash .\STILL-FOCUS-1.0.8-windows-x64-setup.exe -Algorithm SHA256`，与同一版本的 `SHA256SUMS.txt` 比对。不一致时请勿运行。
3. 为当前 Windows 用户安装后，在右上角选择时长，按空格开始。**应用界面为繁体中文**，下表适用于主界面。

| 按键 | 操作 |
| --- | --- |
| **空格** | 开始、暂停或继续 |
| **F11** | 进入或退出全屏 |
| **H** | 切换沉浸模式，在线视频页显示或隐藏计时栏 |
| **M** | 切换本地视频静音 |
| **Esc** | 退出沉浸模式或全屏 |

<a name="音樂資訊與隱私"></a>

## 音乐信息与隐私

**「設定 → 播放與通知 → 首頁顯示正在播放」默认开启。** 关闭后，应用会停止读取媒体信息。STILL FOCUS 不下载音乐。

- **本地保存**　设置、视频收藏和自定义词条都保存在本机。在线视频会连接相应平台。Bilibili 登录由官方网页处理，登录状态可保留在本机 WebView2 中。
- **系统媒体**　桌面版通过 Windows 系统媒体会话读取 Apple Music 或网易云音乐提供的播放信息。
- **网易云备用方式**　如果系统媒体信息不可用，应用会读取网易云桌面窗口标题，并以只读方式查询 `%LOCALAPPDATA%\Netease\CloudMusic\Library\webdb.dat` 的最新曲目。歌名与歌手匹配后显示总时长，并向网易云图片服务器请求封面。匹配失败时只显示文字。此模式不估算已播放时间。

<details>
<summary><b>在 Windows 上从源码构建</b></summary>

准备 Node.js 24、npm、Rust 1.92 或更高版本和 [Tauri Windows 开发环境](https://v2.tauri.app/start/prerequisites/)。在项目根目录运行以下命令。

```powershell
npm ci
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
npm run desktop:build
```

运行 `npm run desktop:dev` 启动桌面开发版，或用 `npm run dev` 预览网页界面。系统媒体读取、系统托盘和 Bilibili 原站窗口需要桌面版。

</details>

## 来源与授权

本项目基于 Sedat Çoban 的 [foqunty/Pomodoro-app](https://github.com/foqunty/Pomodoro-app)，保留原始 [MIT 许可证与版权声明](LICENSE)。界面使用 [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs/introduction)。其他组件与字体的许可证见 [public/licenses](public/licenses/)。
