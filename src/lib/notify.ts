import { sendNotification } from '@tauri-apps/plugin-notification'
import { desktop } from './desktop'
import { MODE_LABEL, type Completion } from './timerReducer'

export type PermissionState = NotificationPermission | 'unsupported'

export function currentPermission(): PermissionState {
  if (typeof window === 'undefined' || !window.isSecureContext || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

export function showNotification(event: Completion) {
  if (currentPermission() !== 'granted') return
  try {
    if (desktop) {
      sendNotification({
        title: MODE_LABEL[event.mode] + '已結束',
        body: '接下來 · ' + MODE_LABEL[event.nextMode],
        silent: true,
      })
      return
    }
    const n = new Notification(`${MODE_LABEL[event.mode]}已結束`, {
      body: `接下來 · ${MODE_LABEL[event.nextMode]}`,
      tag: `still-focus-${event.endedAt}`,
      icon: '/icons/icon-192.png',
      silent: true,
    })
    n.onclick = () => {
      window.focus()
      n.close()
    }
  } catch {
    // The browser may reject a notification even after permission was granted.
  }
}
