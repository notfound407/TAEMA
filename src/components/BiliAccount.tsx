import { Action } from './ui/Options'
import { invoke } from '@tauri-apps/api/core'
import { QrCode, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import type { Film } from '../lib/youtube'
import { desktop } from '../lib/desktop'

export function BiliAccount({ film }: { film?: Film | null }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  if (!desktop) return null
  async function open(page: 'login' | 'account') {
    setBusy(true)
    setError(false)
    try {
      await invoke('open_bilibili', { page })
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  return <div className="bili-access">
    <div>
      <Action disabled={busy} onClick={() => open('login')}><QrCode />Bilibili 掃碼登入</Action>
      <Action disabled={busy} onClick={() => open('account')}>帳號與登出<ExternalLink /></Action>
    </div>
    <small>掃碼與登入都在 B 站官方頁面完成；本程式不讀取密碼、掃碼內容或 Cookie。登入狀態會保留在這台電腦的 WebView2 資料中，直到到期或登出，登出請至官網頭像選單。</small>
    {film?.platform === 'Bilibili' && <small className="bili-quality-note">
      預設使用原站播放器。登入後可按底欄重新載入，再從影片的畫質選單選擇清晰度。按「原站」可切換至站外播放器。
    </small>}
    {error && <small role="alert">無法開啟 Bilibili，請關閉先前的 B 站視窗後再試。</small>}
  </div>
}
