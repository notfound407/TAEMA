<p align="center"><b>简体中文</b>　/　<a href="README.en.md">English</a></p>

<h1 align="center">TAEMA｜絶え間</h1>

<p align="center"><sub>間隙　·　Clarity Between Moments</sub></p>

<p align="center">
  <strong>於時間的間隙，尋得片刻澄明。</strong><br>
  一款融合日本古典和歌美学与现代数字设计的沉浸式桌面专注软件
</p>

<p align="center">
  <a href="https://github.com/notfound407/STILL-FOCUS/releases"><b>下载 Windows x64 版</b></a>　·　<a href="https://github.com/notfound407/STILL-FOCUS/releases">版本记录</a>　·　<a href="https://github.com/notfound407/STILL-FOCUS/issues">反馈问题</a>　·　<a href="LICENSE">MIT</a>
</p>

<p align="center">
  <img src="docs/taema.gif" width="720" alt="TAEMA 樱花启动画面：蓝紫色樱花飘落，中央是 TAEMA 字标，下方是「于時間的間隙，尋得片刻澄明」">
</p>

<p align="center"><sub>櫻花 · 月夜启动画面　 /　 Windows 1.1.0 alpha　 /　 繁体中文界面</sub></p>

## 秋風に　たなびく雲の　絶え間より

> 秋風に　たなびく雲の　絶え間より<br>
> もれ出づる月の　影のさやけさ<br>
> <sub>《新古今和歌集》· 藤原显辅</sub>

秋风吹拂，浮云舒卷。云层的间隙之间，清澈明亮的月光悄然洒落。

「絶え間（たえま）」意为间隙、间断，是直接取自和歌原文的古典词语。TAEMA 以「絶え間」为核心设计理念，将专注与休息视为时间自然流动中的两种状态——正如月光穿过云层的间隙，专注并非与世界隔绝，而是在纷繁的信息与日常节奏之间，为自己留下一段清澈、宁静的时间。

- **間｜间隙**　尊重专注与休息的自然交替。
- **静｜宁静**　减少视觉干扰，营造沉浸式专注空间。
- **光｜光影**　以云隙月光为灵感，构建通透、柔和的 Liquid Glass 视觉语言。

TAEMA 不仅是一款番茄钟，更是一处属于自己的数字静谧空间。

<p align="center"><sub>1.1.0 alpha 是预发布版本，品牌与体验仍在持续打磨。稳定的 1.0.8 安装包仍可在版本记录中找到。</sub></p>

## 留一段时间，给自己。

选一种喜欢的声景，定好 25 分钟，按下空格。专注与休息之间，屏幕上留着一行和歌。想让桌面更安静，按下 **H**，就能把控件藏起来，让倒计时在后台继续。

![TAEMA｜絶え間 首页，顶部是品牌字标与快捷工具，中央是 25 分钟倒计时和《万叶集》和歌，右下是可展开的背景音](docs/home.jpg)

### 01　按自己的节奏专注

写一页笔记，选 25 分钟。读一章书，留 45 分钟。还有 50、60 和 90 分钟可选。展开「自訂時長」，可以分别安排专注、短休息和长休息，设定隔几轮长休息一次，也可以让下一阶段自动开始。

<p align="center">
  <img src="docs/digits.gif" width="49%" alt="数字滚动，从 25:00 倒数至 24:57">
  <img src="docs/liquid.gif" width="49%" alt="Liquid Glass 高光和选中镜片跟随时长选择移动">
</p>

<p align="center"><sub>滚动倒计时　 /　 WebGL2 Liquid Glass 时长选择</sub></p>

<details>
<summary>查看计时、外观与 Liquid Glass 设置</summary>

<p align="center">
  <img src="docs/settings.jpg" width="49%" alt="TAEMA 1.1.0 alpha 计时设置，包含专注时长预设、自订时长与版本日志入口">
  <img src="docs/settings-appearance.jpg" width="49%" alt="TAEMA 外观设置，包含背景颜色、亮度、玻璃强度、计时器大小与玻璃材质">
</p>

</details>

### 02　给风景留白

点击右上角的「縮小計時器」，倒计时就会移到开始键上方，诗句暂时隐去。按 **H**，可以在标准、专注和纯背景之间切换。

![极简计时模式，倒计时移至下方，中央留白](docs/compact.jpg)

**选一段视频，陪你专注。** 打开左下角的「背景影片」，选择本地文件，或粘贴 YouTube、Bilibili 链接。Windows 桌面版可在主窗口内直接播放 Bilibili 官方原站画面，保留独立计时底栏，并在需要时切换至站外播放器。在线视频与本地视频都可配合专注计时使用。

![TAEMA 实机截图，Bilibili 原站视频在主窗口内播放，下方是独立的 25 分钟计时栏，显示 1920 × 1080](docs/bilibili.jpg)

<p align="center"><sub>Windows 桌面版实机截图 · 视频来源 · <a href="https://www.bilibili.com/video/BV12uwHePEPk/">Bilibili / BV12uwHePEPk</a></sub></p>

**也可以直接在番茄钟里看网课。** 选一节支持嵌入播放的课程，按课程时长设好专注时间。计时栏不会遮住课件和字幕。把课程收藏起来，改成容易找到的章节名，下次打开就能从收藏中选择。

- **光影**　挑一种纯色，或让渐变缓缓流动。WebGL2 Liquid Glass 让高光跟随鼠标，也可以改用高斯模糊或减少动态效果。
- **和歌**　首页收录《万叶集》和《小仓百人一首》选篇。你也可以添加自己的句子。
- **启动画面**　1.1.0 alpha 恢复原来的樱花动画；主字标由 Still Focus 改为 TAEMA，并在下方加入「于時間的間隙，尋得片刻澄明」。「設定 → 畫面」可以预览深色月夜与浅色春晓两种樱花配色、关闭启动动画；启用减少动态效果时以静态画面呈现。

<details>
<summary>对比「月夜」与「春晓」两种樱花配色</summary>

<p align="center">
  <img src="docs/sakura-night.jpg" width="49%" alt="月夜樱花：蓝紫色樱花飘落在深色天幕，中央是 TAEMA 与「于時間的間隙，尋得片刻澄明」">
  <img src="docs/sakura-dawn.jpg" width="49%" alt="春晓樱花：米白底色与粉色樱花，中央是 TAEMA 与「于時間的間隙，尋得片刻澄明」">
</p>

</details>

### 03　听一场雨，或继续听你的歌

右下角的背景音可以离线播放。篝火壁炉、海浪、梅雨与白噪音四种声景，可单独调节音量，看视频时也能使用。

![TAEMA 背景音面板展开，显示篝火壁炉、海浪、梅雨、白噪音与音量滑杆](docs/ambient.jpg)

如果你正在用 Apple Music 或网易云音乐，首页顶部可以显示当前歌曲。封面、进度和播放控制取决于播放器提供的信息。歌曲仍由原来的播放器播放。

## 开始使用

1. 从 [GitHub Releases](https://github.com/notfound407/STILL-FOCUS/releases) 下载 **1.1.0 alpha** 的 Windows x64 预发布安装包 `TAEMA-1.1.0-alpha-windows-x64-setup.exe`。需要 Microsoft Edge WebView2。
2. 预发布安装包没有 Windows 数字签名，系统可能显示“未知发布者”。安装前请确认下载来源，在下载目录运行 `Get-FileHash .\TAEMA-1.1.0-alpha-windows-x64-setup.exe -Algorithm SHA256`，与同一版本的 `SHA256SUMS.txt` 比对。不一致时请勿运行。
3. 为当前 Windows 用户安装后，在右上角选择时长，按空格开始。**应用界面为繁体中文**，下表适用于主界面。

| 按键 | 操作 |
| --- | --- |
| **空格** | 开始、暂停或继续 |
| **F11** | 进入或退出全屏 |
| **H** | 切换沉浸模式；在线视频页显示或隐藏计时栏 |
| **M** | 切换本地视频静音 |
| **Esc** | 退出沉浸模式或全屏 |

<a name="音樂資訊與隱私"></a>

## 音乐信息与隐私

**「設定 → 播放與通知 → 首頁顯示正在播放」默认开启。** 关闭后，应用会停止读取媒体信息。TAEMA 不下载音乐。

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

运行 `npm run desktop:dev` 启动桌面开发版，或用 `npm run dev` 预览网页界面。系统媒体读取、系统托盘和 Bilibili 原站播放需要桌面版。

</details>

## 来源与授权

TAEMA｜絶え間 是一个个人专注软件项目，基于 Sedat Çoban 的 [foqunty/Pomodoro-app](https://github.com/foqunty/Pomodoro-app)，保留原始 [MIT 许可证与版权声明](LICENSE)。界面使用 [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs/introduction)。其他组件与字体的许可证见 [public/licenses](public/licenses/)。
