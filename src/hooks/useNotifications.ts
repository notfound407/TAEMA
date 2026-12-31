import { useEffect, useState } from 'react'
import { currentPermission } from '../lib/notify'

/** Permission requests only originate from an explicit toggle in Settings. */
export function useNotifications(enabled: boolean, change: (enabled: boolean) => void) {
  const [permission, setPermission] = useState(currentPermission)
  const [pending, setPending] = useState(false)
  useEffect(() => {
    const sync = () => setPermission(currentPermission())
    window.addEventListener('focus', sync)
    return () => window.removeEventListener('focus', sync)
  }, [])

  const on = enabled && permission === 'granted'
  async function toggle() {
    if (pending) return
    if (on) return change(false)
    if (currentPermission() === 'default') {
      setPending(true)
      try {
        await Notification.requestPermission()
      } catch {
        // A dismissed or blocked prompt leaves the switch off.
      } finally {
        setPending(false)
      }
    }
    const result = currentPermission()
    setPermission(result)
    change(result === 'granted')
  }
  const hint = permission === 'unsupported' ? '此瀏覽器不支援通知'
    : permission === 'denied' ? '瀏覽器已封鎖通知'
    : pending ? '等待通知權限' : '每個階段結束時通知我'
  return { on, toggle, hint, disabled: pending || permission === 'denied' || permission === 'unsupported' }
}
