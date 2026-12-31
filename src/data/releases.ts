type Stage = 'dev' | 'alpha' | 'beta' | 'RC' | 'release'
type Release = {
  version: string
  title: string
  notes: { stage?: Stage; text: string }[]
}

export const currentRelease = { version: '1.0.8', stage: 'release', date: '12/30' } as const

export const releases: Release[] = [
  {
    version: currentRelease.version, title: '正在播放與視窗縮放',
    notes: [
      { stage: currentRelease.stage, text: '網易雲音樂備援顯示歌名與歌手，配對本機曲目後補上封面及總時長。' },
      { stage: 'beta', text: '恢復 WebGL2 模式的滑鼠光暈、邊緣高光與面板跟隨，修正版本標示。' },
      { stage: 'alpha', text: '優化 F11 進出全螢幕。全螢幕音樂列置中，移除封面動態音柱。' },
      { stage: 'dev', text: '首頁顯示 Apple Music 或網易雲音樂的歌曲資訊與播放控制。改善全螢幕切換及視窗縮放。' },
    ],
  },
  {
    version: '1.0.7', title: 'Liquid Glass 與滾動倒數',
    notes: [
      { stage: 'dev', text: '引入 Liquid Glass 控制項，修正 Windows 啟動停滯。' },
      { stage: 'alpha', text: '新增櫻花啟動畫面，提供月夜與春曉兩款配色。' },
      { stage: 'beta', text: '設定分為三類，背景影片獨立管理。新增首頁快捷控制、背景色預設及每十句一頁的詞條列表。' },
      { stage: 'RC', text: '精簡玻璃渲染，加入滾動倒數與材質切換。恢復啟動畫面設定，改善音效選取和選單顯示。' },
      { stage: 'release', text: '本機、YouTube 與 B 站影片可搭配四種背景音，音量獨立調整。版本日誌按版本合併。' },
    ],
  },
  {
    version: '1.0.6', title: '原站播放、首頁詞條與背景音',
    notes: [
      { stage: 'dev', text: '新增 B 站原站高清播放入口，開啟獨立視窗時暫停站外影片。' },
      { stage: 'alpha', text: '原站播放器嵌入主視窗，保留計時底欄、解析度顯示與站外切換。' },
      { stage: 'beta', text: '支援增刪詞條及還原內建作品，增選十首《小倉百人一首》和歌。加強玻璃光影與面板轉場，支援減少動態效果。' },
      { stage: 'RC', text: '加入壁爐、海浪、梅雨與白噪音，支援離線播放、音量調整及本機合成備援。切換至影片時自動停止。首頁詞條依視窗寬度與標點換行，兩行時首行靠左、次行靠右。' },
      { stage: 'release', text: '版本日誌總目錄與各版本可獨立展開，預設收合。' },
    ],
  },
  { version: '1.0.5', title: 'B 站登入', notes: [{ text: '加入 B 站掃碼登入與登入狀態保留。' }] },
  { version: '1.0.4', title: '影片收藏與動態漸層', notes: [{ text: '可收藏、重新命名與移除影片，漸層背景新增動態波動。' }] },
  { version: '1.0.3', title: '影片匯入與自訂背景', notes: [{ text: '支援 YouTube 與 Bilibili 網址匯入、自訂純色與漸層背景。' }] },
]
